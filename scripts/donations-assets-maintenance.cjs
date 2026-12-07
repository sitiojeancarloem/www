/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.maintainDonationAssets = maintainDonationAssets;
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs');
const { executeDonationAssetSources } = require('./donations-asset-fallback.cjs');
const { publishDonationAsset } = require('./donations-asset-publication.cjs');
const { assertDonationManifestUnchanged } = require('./donations-asset-inspection.cjs');
async function maintainDonationAssets(root) {
    if (typeof root !== 'string' || !path.isAbsolute(root) ||
        path.relative(fs.realpathSync(root), fs.realpathSync(path.join(__dirname, '..'))) !== '') {
        throw new Error('Raiz de manutenção divergente.');
    }
    const manifest = readBoundedDonationAssetFile(root, '_data/donations.json', settings.maxManifestBytes);
    const manifestSha256 = createHash('sha256').update(manifest).digest('hex');
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifest));
    if (data === null || typeof data !== 'object' || Array.isArray(data) || !('assets' in data)) {
        throw new Error('Catálogo de manutenção inválido.');
    }
    const modulePath = '../assets/jcem/js/donations-assets.js';
    const assetsModule = await import(modulePath);
    assetsModule.validateDonationAssets(data.assets);
    const results = [];
    for (const asset of data.assets) {
        assertDonationManifestUnchanged(root, manifestSha256);
        const row = { assetId: asset.id, status: 'blocked', publication: null, attempts: [], errorCode: null };
        try {
            const outcome = await executeDonationAssetSources(root, asset.id);
            row.status = outcome.status;
            row.attempts = outcome.attempts;
            if (outcome.status === 'completed') {
                if (outcome.candidate === null)
                    throw new Error('Candidato aceito ausente.');
                assertDonationManifestUnchanged(root, manifestSha256);
                const published = await publishDonationAsset(root, asset.id, outcome.candidate, manifestSha256);
                row.publication = published.status;
            }
        }
        catch {
            assertDonationManifestUnchanged(root, manifestSha256);
            row.status = 'blocked';
            row.errorCode = 'ASSET_MAINTENANCE_FAILED';
        }
        results.push(row);
    }
    assertDonationManifestUnchanged(root, manifestSha256);
    const status = results.some(row => row.status === 'blocked') ? 'blocked' :
        results.some(row => row.status === 'exhausted') ? 'exhausted' : 'completed';
    return { schema: 'donation-assets-maintenance/v1', manifestSha256, status, assets: results };
}
