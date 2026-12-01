// JeanCarloEM — MPL-2.0
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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

for (const [name, candidateRoot, assetId, expected] of [
  ['raiz relativa', '.', validId, /raiz absoluta obrigatória/],
  ['raiz divergente', path.join(root, 'scripts'), validId, /raiz divergente/],
  ['ativo ausente', root, 'ft-110-fixture-ausente', /ativo não encontrado/],
] as const) {
  test('preparação: ' + name, async () => {
    assert.ok(!manifest.assets.some((asset: { id: string }) => asset.id === 'ft-110-fixture-ausente'));
    const before = reservations();
    await assert.rejects(() => prepareDonationAssetProcess(candidateRoot, assetId, 'primary'), expected);
    assert.deepEqual(reservations(), before);
  });
}

test('preparação: snapshot do manifesto com raiz explícita fora do cwd', async () => {
  const originalCwd = process.cwd();
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  try {
    globalThis.fetch = async () => {
      fetchCalls++;
      throw new Error('Rede proibida durante a preparação');
    };
    process.chdir(path.join(root, 'scripts'));
    const bytes = fs.readFileSync(path.join(root, '_data', 'donations.json'));
    const expected = JSON.parse(bytes.toString('utf8')).assets[0];
    const prepared = await prepareDonationAssetProcess(root, expected.id, 'primary');
    assert.deepEqual(prepared.asset, expected);
    assert.equal(prepared.manifestSha256, createHash('sha256').update(bytes).digest('hex'));
    assert.equal(prepared.sourceId, 'primary');
    assert.match(prepared.attemptId, /^[0-9a-f]{32}$/);
    assert.ok(Object.isFrozen(prepared));
    assert.ok(Object.isFrozen(prepared.asset));
    assert.ok(Object.isFrozen(prepared.quarantine));
    assert.ok(fs.lstatSync(prepared.quarantine.directory).isDirectory());
    assert.deepEqual(fs.readdirSync(prepared.quarantine.directory), []);
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
    process.chdir(originalCwd);
  }
});
