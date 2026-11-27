/* MPL-2.0 JeanCarloEM */
declare const require: (id: string) => any;

export type DonationAssetMaintenanceSettings = {
  schema: string;
  maxBytes: number;
  maxReportBytes: number;
  maxManifestBytes: number;
  timeoutMs: number;
  processTimeoutMs: number;
};

const settings: DonationAssetMaintenanceSettings = require('../.ia.rules/config/donations-assets.json');

function validateSettings(s: DonationAssetMaintenanceSettings): void {
  if (typeof s !== 'object' || s === null || Array.isArray(s)) throw new Error('settings inválido');
  if (s.schema !== 'donation-assets-maintenance/v1') throw new Error('schema inválido');
  const keys: (keyof DonationAssetMaintenanceSettings)[] = ['maxBytes', 'maxReportBytes', 'maxManifestBytes', 'timeoutMs', 'processTimeoutMs'];
  for (const k of keys) {
    const v = s[k];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v <= 0 || v > 2147483647) throw new Error(`limite ${k} inválido`);
  }
  if (!(s.maxReportBytes < s.maxManifestBytes && s.maxManifestBytes <= s.maxBytes)) throw new Error('ordem de limites inválida');
  if (!(s.processTimeoutMs > s.timeoutMs)) throw new Error('processTimeoutMs deve ser maior que timeoutMs');
}

validateSettings(settings);

export const donationAssetMaintenanceSettings: Readonly<DonationAssetMaintenanceSettings> = Object.freeze({...settings});
