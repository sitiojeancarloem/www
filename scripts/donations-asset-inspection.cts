/* MPL-2.0 — JeanCarloEM. Integridade do manifesto de doações. */
declare const require: (id: string) => any;
declare const __dirname: string;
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

export function readDonationAttemptReport(root: string, attemptId: string): unknown {
  if (typeof attemptId !== 'string' || attemptId.length !== 32 || /[^0-9a-f]/.test(attemptId)) {
    throw new Error('Identificador da tentativa inválido.');
  }

  const fs = require('node:fs');
  const path = require('node:path');
  const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');
  const boundary = resolveRepositoryBoundary(root);
  if (!path.isAbsolute(root) || path.relative(boundary.root, fs.realpathSync(path.join(__dirname, '..'))) !== '') {
    throw new Error('Raiz da tentativa divergente.');
  }
  const relative = path.join('.ia.rules', 'cache', 'donations-assets', attemptId, 'result.json');
  const report = assertRepositoryTarget(boundary, relative);
  if (path.relative(report, fs.realpathSync(report)) !== '') throw new Error('Relatório redirecionado.');
  const before = fs.lstatSync(report, { bigint: true });
  if (!before.isFile() || before.nlink !== 1n) throw new Error('Relatório não é um arquivo regular exclusivo.');

  const bytes = readBoundedDonationAssetFile(boundary.root, relative, settings.maxReportBytes);
  const after = fs.lstatSync(report, { bigint: true });
  if (path.relative(report, fs.realpathSync(report)) !== '' || !after.isFile() || after.nlink !== 1n ||
      before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
      before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
    throw new Error('Relatório mudou durante a leitura.');
  }
  return parseDonationAttemptReport(bytes);
}
