/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeDonationAssetProcess = executeDonationAssetProcess;
const fs = require('node:fs');
const path = require('node:path');
const { executeVerifiedProcess } = require('../.ia.rules/local/runtime/verified-process.js');
const { classifyProcessOutcome } = require('../.ia.rules/local/runtime/process-outcome.js');
const { inspectDonationAssetAttempt } = require('./donations-asset-inspection.cjs');
async function executeDonationAssetProcess(root, prepared) {
    if (typeof root !== 'string' || !path.isAbsolute(root) ||
        path.relative(fs.realpathSync(root), fs.realpathSync(path.join(__dirname, '..'))) !== '') {
        throw new Error('Raiz da tentativa divergente.');
    }
    let inspection;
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
