/* MPL-2.0 — JeanCarloEM. Contrato do processo de atualização dos ativos de doação. */
import type { DonationAsset } from '../assets/jcem/ts/donations-assets.js' with { 'resolution-mode': 'import' };
import type { DonationAssetQuarantine } from './donations-asset-quarantine.cjs';

declare const require: (id: string) => any;
const { createHash } = require('node:crypto');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs') as typeof import('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs') as typeof import('./donations-assets-settings.cjs');

type SourceId = 'primary' | 'jsdelivr';

export interface PreparedDonationAssetProcess {
  readonly asset: Readonly<DonationAsset>;
  readonly sourceId: SourceId;
  readonly attemptId: string;
  readonly manifestSha256: string;
  readonly quarantine: Readonly<DonationAssetQuarantine>;
  readonly run: () => Promise<unknown>;
}

async function readDonationAssetSnapshot(root: string, assetId: string) {
  const bytes = readBoundedDonationAssetFile(root, '_data/donations.json', settings.maxManifestBytes);
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (typeof data !== 'object' || data === null || Array.isArray(data) || !('assets' in data)) {
    throw new Error('manifesto de doações inválido');
  }

  const resolveDonationAssetModule: string = '../assets/jcem/js/donations-assets.js';
  const { resolveDonationAsset } = await import(resolveDonationAssetModule) as typeof import('../assets/jcem/ts/donations-assets.js', { with: { 'resolution-mode': 'import' } });
  const asset = resolveDonationAsset(data.assets, assetId);
  if (asset === null) {
    throw new Error('ativo não encontrado no catálogo');
  }

  const manifestSha256: string = createHash('sha256').update(bytes).digest('hex');
  return Object.freeze({ asset: Object.freeze({ ...asset }), manifestSha256 });
}
