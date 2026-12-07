/* MPL-2.0 — JeanCarloEM. Alternativas finitas para ativos de doação. */
declare const require: (id: string) => any;
const { prepareDonationAssetProcess } = require('./donations-asset-process.cjs') as typeof import('./donations-asset-process.cjs');
const { executeDonationAssetProcess } = require('./donations-asset-execution.cjs') as typeof import('./donations-asset-execution.cjs');
const { assertDonationManifestUnchanged } = require('./donations-asset-inspection.cjs') as typeof import('./donations-asset-inspection.cjs');

export async function executeDonationAssetSources(root: string, assetId: string) {
  const first = await prepareDonationAssetProcess(root, assetId, 'primary');
  const sourcesModule: string = '../assets/jcem/js/donations-asset-sources.js';
  const { getDonationAssetSources } = await import(sourcesModule) as typeof import('../assets/jcem/ts/donations-asset-sources.js', { with: { 'resolution-mode': 'import' } });
  const sources = getDonationAssetSources(first.asset);
  const attempts: {
    sourceId: 'primary' | 'jsdelivr';
    attemptId: string;
    order: number;
    startedAt: string;
    finishedAt: string;
    result: Awaited<ReturnType<typeof executeDonationAssetProcess>>['result'];
  }[] = [];

  for (const source of sources) {
    assertDonationManifestUnchanged(root, first.manifestSha256);
    const prepared = source.id === first.sourceId ? first : await prepareDonationAssetProcess(root, assetId, source.id);
    if (prepared.manifestSha256 !== first.manifestSha256) throw new Error('Manifesto alterado entre fontes de doação.');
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
  return { status: 'exhausted' as const, candidate: null, attempts };
}
