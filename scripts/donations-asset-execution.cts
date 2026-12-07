/* MPL-2.0 — JeanCarloEM. Execução de uma tentativa de ativo de doação. */
declare const require: (id: string) => any;
declare const __dirname: string;
const fs = require('node:fs');
const path = require('node:path');
const { executeVerifiedProcess } = require('../.ia.rules/local/runtime/verified-process.js') as typeof import('../.ia.rules/local/runtime/verified-process');
const { classifyProcessOutcome } = require('../.ia.rules/local/runtime/process-outcome.js') as typeof import('../.ia.rules/local/runtime/process-outcome');
const { inspectDonationAssetAttempt } = require('./donations-asset-inspection.cjs') as typeof import('./donations-asset-inspection.cjs');

/** O estado JSON registra apenas o aceite; os bytes verificados permanecem fora dele. */
export async function executeDonationAssetProcess(
  root: string,
  prepared: import('./donations-asset-process.cjs').PreparedDonationAssetProcess
) {
  if (typeof root !== 'string' || !path.isAbsolute(root) ||
      path.relative(fs.realpathSync(root), fs.realpathSync(path.join(__dirname, '..'))) !== '') {
    throw new Error('Raiz da tentativa divergente.');
  }
  let inspection: Awaited<ReturnType<typeof inspectDonationAssetAttempt>> | undefined;
  const result = await executeVerifiedProcess(false, async () => {
    const evidence = await prepared.run();
    if (classifyProcessOutcome(evidence) === 'verify') {
      inspection = await inspectDonationAssetAttempt(root, prepared);
    }
    return evidence;
  }, () => inspection?.kind === 'verified', value => value === true);
  const candidate = result.status === 'completed' && inspection?.kind === 'verified' ? inspection.bytes : null;
  return { result, candidate };
}
