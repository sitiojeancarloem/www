/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runDonationAssetAttemptCli = runDonationAssetAttemptCli;
const path = require('node:path');
async function runDonationAssetAttemptCli(argv, fetcher = globalThis.fetch) {
    if (Array.isArray(argv) && argv.length === 1 && argv[0] === '--help') {
        process.stdout.write('uso: node scripts/donations-asset-attempt-cli.cjs <raiz-absoluta> <asset-id> <primary|jsdelivr> <attempt-id32hex>\nO processo pai deve reservar a quarentena; nada é publicado.\n');
        return 0;
    }
    if (!Array.isArray(argv) ||
        argv.length !== 4 ||
        typeof argv[0] !== 'string' ||
        typeof argv[1] !== 'string' ||
        typeof argv[2] !== 'string' ||
        typeof argv[3] !== 'string' ||
        argv[0].length === 0 ||
        argv[0].length > 4096 ||
        argv[1].length === 0 ||
        argv[1].length > 4096 ||
        argv[2].length === 0 ||
        argv[2].length > 4096 ||
        argv[3].length === 0 ||
        argv[3].length > 4096 ||
        !path.isAbsolute(argv[0]) ||
        !/^[a-z0-9-]+$/.test(argv[1]) ||
        (argv[2] !== 'primary' && argv[2] !== 'jsdelivr') ||
        !/^[a-f0-9]{32}$/.test(argv[3])) {
        process.stderr.write('uso: node scripts/donations-asset-attempt-cli.cjs <raiz-absoluta> <asset-id> <primary|jsdelivr> <attempt-id32hex>\nO processo pai deve reservar a quarentena; nada é publicado.\n');
        return 2;
    }
    const [root, asset, source, attempt] = argv;
    try {
        const { stageDonationAssetAttempt } = require('./donations-asset-attempt.cjs');
        const result = await stageDonationAssetAttempt(root, asset, source, attempt, fetcher);
        process.stdout.write(JSON.stringify(result.report) + '\n');
        return result.exitCode;
    }
    catch (error) {
        let code;
        if (typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            typeof error.code === 'string' &&
            /^[A-Z][A-Z0-9_]{0,79}$/.test(error.code)) {
            code = error.code;
        }
        else {
            code = 'ATTEMPT_BLOCKED';
        }
        process.stderr.write(JSON.stringify({
            schema: 'donation-asset-cli-error/v1',
            outcome: 'blocked',
            code
        }) + '\n');
        return 3;
    }
}
if (require.main === module) {
    void runDonationAssetAttemptCli(process.argv.slice(2)).then(code => { process.exitCode = code; }, () => {
        process.stderr.write('DONATION_ASSET_CLI_INTERNAL_ERROR\n');
        process.exitCode = 3;
    });
}
