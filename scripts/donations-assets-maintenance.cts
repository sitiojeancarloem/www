/* MPL-2.0 — JeanCarloEM. Manutenção finita do catálogo de assets de doação. */
declare const require: (id: string) => any;
declare const __dirname: string;
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs') as typeof import('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs') as typeof import('./donations-assets-settings.cjs');
const { executeDonationAssetSources } = require('./donations-asset-fallback.cjs') as typeof import('./donations-asset-fallback.cjs');
const { publishDonationAsset } = require('./donations-asset-publication.cjs') as typeof import('./donations-asset-publication.cjs');
const { assertDonationManifestUnchanged } = require('./donations-asset-inspection.cjs') as typeof import('./donations-asset-inspection.cjs');

type SourceOutcome = Awaited<ReturnType<typeof executeDonationAssetSources>>;

export async function maintainDonationAssets(root: string) {
  if (typeof root !== 'string' || !path.isAbsolute(root) ||
      path.relative(fs.realpathSync(root), fs.realpathSync(path.join(__dirname, '..'))) !== '') {
    throw new Error('Raiz de manutenção divergente.');
  }
  const manifest = readBoundedDonationAssetFile(root, '_data/donations.json', settings.maxManifestBytes);
  const manifestSha256: string = createHash('sha256').update(manifest).digest('hex');
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifest));
  if (data === null || typeof data !== 'object' || Array.isArray(data) || !('assets' in data)) {
    throw new Error('Catálogo de manutenção inválido.');
  }
  const modulePath: string = '../assets/jcem/js/donations-assets.js';
  const assetsModule: typeof import('../assets/jcem/ts/donations-assets.js', { with: { 'resolution-mode': 'import' } }) = await import(modulePath);
  assetsModule.validateDonationAssets(data.assets);
  const results: {
    assetId: string;
    status: SourceOutcome['status'];
    publication: 'published' | 'unchanged' | null;
    attempts: SourceOutcome['attempts'];
    errorCode: 'ASSET_MAINTENANCE_FAILED' | null;
  }[] = [];
  for (const asset of data.assets) {
    assertDonationManifestUnchanged(root, manifestSha256);
    const row: typeof results[number] = { assetId: asset.id, status: 'blocked', publication: null, attempts: [], errorCode: null };
    try {
      const outcome = await executeDonationAssetSources(root, asset.id);
      row.status = outcome.status;
      row.attempts = outcome.attempts;
      if (outcome.status === 'completed') {
        if (outcome.candidate === null) throw new Error('Candidato aceito ausente.');
        assertDonationManifestUnchanged(root, manifestSha256);
        const published = await publishDonationAsset(root, asset.id, outcome.candidate, manifestSha256);
        row.publication = published.status;
      }
    } catch {
      assertDonationManifestUnchanged(root, manifestSha256);
      row.status = 'blocked';
      row.errorCode = 'ASSET_MAINTENANCE_FAILED';
    }
    results.push(row);
  }
  assertDonationManifestUnchanged(root, manifestSha256);
  const status = results.some(row => row.status === 'blocked') ? 'blocked' as const :
    results.some(row => row.status === 'exhausted') ? 'exhausted' as const : 'completed' as const;
  return { schema: 'donation-assets-maintenance/v1' as const, manifestSha256, status, assets: results };
}
