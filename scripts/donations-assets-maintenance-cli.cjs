/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runDonationAssetsMaintenanceCli = runDonationAssetsMaintenanceCli;
const path = require('node:path');
const process = require('node:process');
const { maintainDonationAssets } = require('./donations-assets-maintenance.cjs');
async function runDonationAssetsMaintenanceCli(argv) {
    if (Array.isArray(argv) && argv.length === 1 && argv[0] === '--help') {
        process.stdout.write('uso: node scripts/donations-assets-maintenance-cli.cjs <raiz-absoluta>\nSaída JSON. Códigos: 0 concluído; 1 incompleto/bloqueado; 2 argumentos inválidos.\n');
        return 0;
    }
    if (!Array.isArray(argv) || argv.length !== 1 || typeof argv[0] !== 'string' || !path.isAbsolute(argv[0])) {
        process.stderr.write('DONATION_ASSETS_CLI_ARGUMENTS_INVALID\n');
        return 2;
    }
    try {
        const result = await maintainDonationAssets(argv[0]);
        process.stdout.write(JSON.stringify(result) + '\n');
        return result.status === 'completed' ? 0 : 1;
    }
    catch {
        process.stdout.write(JSON.stringify({
            schema: 'donation-assets-maintenance/v1',
            status: 'blocked',
            errorCode: 'DONATION_ASSETS_MAINTENANCE_FAILED'
        }) + '\n');
        return 1;
    }
}
if (require.main === module) {
    runDonationAssetsMaintenanceCli(process.argv.slice(2)).then(code => {
        process.exitCode = code;
    }).catch(() => {
        process.stderr.write('DONATION_ASSETS_CLI_FAILED\n');
        process.exitCode = 1;
    });
}
