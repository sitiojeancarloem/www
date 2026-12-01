// JeanCarloEM — MPL-2.0
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const require = createRequire(import.meta.url);
const root = fs.realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const { prepareDonationAssetProcess } = require('./donations-asset-process.cjs');
const quarantineRoot = path.join(root, '.ia.rules', 'cache', 'donations-assets');

function reservations() {
  try {
    return fs.readdirSync(quarantineRoot).sort();
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
    throw error;
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, '_data', 'donations.json'), 'utf8'));
const validId = manifest.assets[0].id;
for (const [name, assetId, sourceId, expected] of [
  ['identificador inválido', '../escape', 'primary', /assetId inválido/],
  ['fonte inválida', validId, 'unknown', /sourceId inválido/],
] as const) {
  test('rejeição antes da reserva: ' + name, async () => {
    const before = reservations();
    await assert.rejects(() => prepareDonationAssetProcess(root, assetId, sourceId), expected);
    assert.deepEqual(reservations(), before);
  });
}
