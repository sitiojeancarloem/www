/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
import { getDonationAssetSources } from './donations-asset-sources.js';
function isSafeIntegerPositive(value) {
    return Number.isSafeInteger(value) && value > 0;
}
function validateOptions(options) {
    if (!isSafeIntegerPositive(options.maxBytes) || options.maxBytes > 2147483647) {
        throw new Error('maxBytes inválido');
    }
    if (!isSafeIntegerPositive(options.timeoutMs) || options.timeoutMs > 2147483647) {
        throw new Error('timeoutMs inválido');
    }
}
export async function fetchDonationAssetResponse(asset, sourceId, options, fetcher = globalThis.fetch) {
    try {
        validateOptions(options);
    }
    catch {
        return { ok: false, reason: 'invalid_options' };
    }
    const { maxBytes, timeoutMs } = options;
    const source = getDonationAssetSources(asset).find(s => s.id === sourceId);
    if (!source)
        return { ok: false, reason: 'source' };
    const url = source.url;
    let timedOut = false;
    const controller = new AbortController();
    let response;
    let reader;
    const cleanup = () => {
        try {
            if (reader) {
                reader.cancel().catch(() => { });
                try {
                    reader.releaseLock();
                }
                catch { }
            }
        }
        catch { }
        try {
            if (response === null || response === void 0 ? void 0 : response.body) {
                response.body.cancel().catch(() => { });
            }
        }
        catch { }
        try {
            controller === null || controller === void 0 ? void 0 : controller.abort();
        }
        catch { }
    };
    let timerId;
    const timerPromise = new Promise(resolve => {
        timerId = setTimeout(() => {
            timedOut = true;
            controller.abort();
            resolve({ ok: false, reason: 'timeout' });
        }, timeoutMs);
    });
    const operation = (async () => {
        const signal = controller.signal;
        try {
            response = await fetcher(url, {
                method: 'GET',
                redirect: 'error',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                signal
            });
        }
        catch (e) {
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
        const chunks = [];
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
        }
        catch (e) {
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
    }
    catch {
        return { ok: false, reason: timedOut ? 'timeout' : 'network' };
    }
    finally {
        clearTimeout(timerId);
        cleanup();
    }
}
