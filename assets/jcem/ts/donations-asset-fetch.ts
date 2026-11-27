/*
 * MPL-2.0 License Header
 * JeanCarloEM
 */

import type { DonationAsset } from './donations-assets.js';
import { getDonationAssetSources } from './donations-asset-sources.js';
import type { DonationAssetResponse } from './donations-asset-response.js';

export type DonationAssetFetchResult =
  | { ok: true; response: DonationAssetResponse }
  | { ok: false; reason: 'invalid_options' | 'source' | 'network' | 'timeout' | 'size' };

function isSafeIntegerPositive(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function validateOptions(options: Readonly<{ maxBytes: number; timeoutMs: number }>): void {
  if (!isSafeIntegerPositive(options.maxBytes) || options.maxBytes > 2147483647) {
    throw new Error('maxBytes inválido');
  }
  if (!isSafeIntegerPositive(options.timeoutMs) || options.timeoutMs > 2147483647) {
    throw new Error('timeoutMs inválido');
  }
}

export async function fetchDonationAssetResponse(asset: Readonly<DonationAsset>, sourceId: 'primary' | 'jsdelivr', options: Readonly<{maxBytes: number; timeoutMs: number}>, fetcher: typeof fetch = globalThis.fetch): Promise<DonationAssetFetchResult> {
  try {
    validateOptions(options);
  } catch {
    return { ok: false, reason: 'invalid_options' };
  }

  const { maxBytes, timeoutMs } = options;

  const source = getDonationAssetSources(asset).find(s => s.id === sourceId);
  if (!source) return { ok: false, reason: 'source' };
  const url = source.url;

  let timedOut = false;
  const controller = new AbortController();
  let response: Response | undefined;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;

  const cleanup = () => {
    try {
      if (reader) {
        reader.cancel().catch(() => {});
        try { reader.releaseLock(); } catch { /* best effort */ }
      }
    } catch { /* best effort */ }

    try {
      if (response?.body) {
        response.body.cancel().catch(() => {});
      }
    } catch { /* best effort */ }

    try {
      controller?.abort();
    } catch { /* best effort */ }
  };

  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timerPromise = new Promise<DonationAssetFetchResult>(resolve => {
    timerId = setTimeout(() => {
      timedOut = true;
      controller.abort();
      resolve({ ok: false, reason: 'timeout' });
    }, timeoutMs);
  });


  const operation = (async (): Promise<DonationAssetFetchResult> => {
    const signal = controller.signal;

    try {
      response = await fetcher(url, {
        method: 'GET',
        redirect: 'error',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal
      });
    } catch (e) {
      if (timedOut) {
        return { ok: false, reason: 'timeout' };
      }
      return { ok: false, reason: 'network' };
    }

    if (timedOut) {
      cleanup();
      return { ok: false, reason: 'timeout' };
    }

    if (response.status !== 200) {
      return {
        ok: true,
        response: {
          status: response.status,
          contentType: response.headers.get('content-type'),
          body: new Uint8Array(0)
        }
      };
    }

    const body = response.body;
    if (!body) {
      return {
        ok: true,
        response: {
          status: 200,
          contentType: response.headers.get('content-type'),
          body: new Uint8Array(0)
        }
      };
    }

    reader = body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        if (!value) {
          continue;
        }
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          return { ok: false, reason: 'size' };
        }
        chunks.push(new Uint8Array(value));
      }
    } catch (e) {
      if (timedOut) {
        return { ok: false, reason: 'timeout' };
      }
      return { ok: false, reason: 'network' };
    }

    const finalBody = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      finalBody.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return {
      ok: true,
      response: {
        status: 200,
        contentType: response.headers.get('content-type'),
        body: finalBody
      }
    };
  })();


  try {
    return await Promise.race([operation, timerPromise]);
  } catch {
    return { ok: false, reason: timedOut ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timerId);
    cleanup();
  }
}
