/* MPL-2.0 — JeanCarloEM. Contrato do processo de atualização dos ativos de doação. */
import type { DonationAsset } from '../assets/jcem/ts/donations-assets.js' with { 'resolution-mode': 'import' };
import type { DonationAssetQuarantine } from './donations-asset-quarantine.cjs';

type SourceId = 'primary' | 'jsdelivr';

export interface PreparedDonationAssetProcess {
  readonly asset: Readonly<DonationAsset>;
  readonly sourceId: SourceId;
  readonly attemptId: string;
  readonly manifestSha256: string;
  readonly quarantine: Readonly<DonationAssetQuarantine>;
  readonly run: () => Promise<unknown>;
}
