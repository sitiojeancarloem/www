/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
import { fetchDonationAssetResponse } from './donations-asset-fetch.js';
import { verifyDonationAssetResponse } from './donations-asset-response.js';
export async function fetchVerifiedDonationAsset(asset, sourceId, options, fetcher = globalThis.fetch) {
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
