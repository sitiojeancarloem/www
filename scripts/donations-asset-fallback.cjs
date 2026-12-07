/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeDonationAssetSources = executeDonationAssetSources;
const { prepareDonationAssetProcess } = require('./donations-asset-process.cjs');
const { executeDonationAssetProcess } = require('./donations-asset-execution.cjs');
const { assertDonationManifestUnchanged } = require('./donations-asset-inspection.cjs');
async function executeDonationAssetSources(root, assetId) {
    const first = await prepareDonationAssetProcess(root, assetId, 'primary');
    const sourcesModule = '../assets/jcem/js/donations-asset-sources.js';
    const { getDonationAssetSources } = await import(sourcesModule);
    const sources = getDonationAssetSources(first.asset);
    const attempts = [];
    for (const source of sources) {
        assertDonationManifestUnchanged(root, first.manifestSha256);
        const prepared = source.id === first.sourceId ? first : await prepareDonationAssetProcess(root, assetId, source.id);
        if (prepared.manifestSha256 !== first.manifestSha256)
            throw new Error('Manifesto alterado entre fontes de doação.');
        const startedAt = new Date().toISOString();
        const outcome = await executeDonationAssetProcess(root, prepared);
        attempts.push({
            sourceId: source.id,
            attemptId: prepared.attemptId,
            order: attempts.length + 1,
            startedAt,
            finishedAt: new Date().toISOString(),
            result: outcome.result
        });
        if (outcome.result.status === 'completed' || outcome.result.status === 'blocked') {
            return { status: outcome.result.status, candidate: outcome.candidate, attempts };
        }
    }
    return { status: 'exhausted', candidate: null, attempts };
}
