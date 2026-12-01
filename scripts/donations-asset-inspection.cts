/* MPL-2.0 — JeanCarloEM. Integridade do manifesto de doações. */
declare const require: (id: string) => any;
const { createHash } = require('node:crypto');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs') as typeof import('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs') as typeof import('./donations-assets-settings.cjs');

export function assertDonationManifestUnchanged(root: string, expectedSha256: string): void {
  const bytes = readBoundedDonationAssetFile(root, '_data/donations.json', settings.maxManifestBytes);
  const manifestSha256: string = createHash('sha256').update(bytes).digest('hex');
  if (manifestSha256 !== expectedSha256) throw new Error('O manifesto de doações mudou durante a tentativa.');
}

export function parseDonationAttemptReport(bytes: Uint8Array): unknown {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength > settings.maxReportBytes) {
    throw new RangeError('Relatório de doação fora do limite de bytes.');
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}
