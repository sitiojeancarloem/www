// SPDX-License-Identifier: MPL-2.0
// JeanCarloEM

import type { DonationAsset } from './donations-assets.js';
import { fetchDonationAssetResponse } from './donations-asset-fetch.js';
import { verifyDonationAssetResponse } from './donations-asset-response.js';

export type DonationAssetCandidateResult =
  | { ok: true; body: Uint8Array; sha256: string; contentType: string; byteLength: number }
  | { ok: false; stage: 'fetch' | 'verify'; reason: string };

export async function fetchVerifiedDonationAsset(
  asset: Readonly<DonationAsset>,
  sourceId: 'primary' | 'jsdelivr',
  options: Readonly<{ maxBytes: number; timeoutMs: number }>,
  fetcher: typeof fetch = globalThis.fetch
): Promise<DonationAssetCandidateResult> {
  const fetchResult = await fetchDonationAssetResponse(asset, sourceId, options, fetcher);

  if (!fetchResult.ok) {
    return { ok: false, stage: 'fetch', reason: fetchResult.reason };
  }

  const verifyResult = await verifyDonationAssetResponse(asset, fetchResult.response, options.maxBytes);

  if (!verifyResult.ok) {
    return { ok: false, stage: 'verify', reason: verifyResult.reason };
  }

  return {
    ok: true,
    body: fetchResult.response.body,
    sha256: verifyResult.sha256,
    contentType: verifyResult.contentType,
    byteLength: verifyResult.byteLength
  };
}
