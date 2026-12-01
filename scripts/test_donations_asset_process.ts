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

const offlineFetchFixture = [
 "const fs=require('node:fs'),path=require('node:path');",
 "globalThis.fetch=async(url)=>{const mode=process.env.DONATIONS_CLI_TEST_MODE;",
 "if(mode==='network')throw Error('fixture-network');if(mode==='http')return new Response(null,{status:404});if(mode!=='ok')throw Error('NETWORK_FORBIDDEN');",
 "const root=process.env.DONATIONS_CLI_TEST_ROOT,asset=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets.find(a=>a.id===process.env.DONATIONS_CLI_TEST_ASSET);if(!asset)throw Error('UNKNOWN_FIXTURE_ASSET');",
 "const parts=new URL(asset.source).pathname.slice(1).split('/'),cdn='https://cdn.jsdelivr.net/gh/'+parts[0]+'/'+parts[1]+'@'+parts[2]+'/'+parts.slice(3).join('/');if(String(url)!==(process.env.DONATIONS_CLI_TEST_SOURCE==='jsdelivr'?cdn:asset.source))throw Error('UNEXPECTED_URL');",
 "return new Response(fs.readFileSync(path.join(root,asset.path.slice(1))),{headers:{'content-type':asset.path.endsWith('.png')?'image/png':'image/svg+xml'}});};"
].join('\n');

const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');

for (const [extension, sourceId, mode] of [
  ['.png', 'primary', 'ok'],
  ['.svg', 'jsdelivr', 'ok'],
  ['.png', 'primary', 'network'],
] as const) {
  test(`processo real: ${extension} ${sourceId} ${mode}`, async () => {
    const asset = manifest.assets.find((entry: { path: string }) => entry.path.endsWith(extension));
    assert.ok(asset, 'fixture ausente no manifesto');
    const boundary = resolveRepositoryBoundary(root);
    const guarded = (relative: string) => assertRepositoryTarget(boundary, relative);
    const prepared = await prepareDonationAssetProcess(root, asset.id, sourceId);
    const fixture = guarded(path.join('.ia.rules/cache/FT-110/U10B/fixtures', prepared.attemptId));
    fs.mkdirSync(guarded(path.dirname(fixture)), { recursive: true });
    fs.mkdirSync(fixture);
    const preload = guarded(path.join(fixture, 'offline.cjs'));
    fs.writeFileSync(preload, offlineFetchFixture, { flag: 'wx' });
    const environment = {
      NODE_OPTIONS: '--require ' + JSON.stringify(preload.split(path.sep).join('/')),
      DONATIONS_CLI_TEST_MODE: mode,
      DONATIONS_CLI_TEST_ROOT: root,
      DONATIONS_CLI_TEST_ASSET: asset.id,
      DONATIONS_CLI_TEST_SOURCE: sourceId,
    };
    const original = Object.fromEntries(Object.keys(environment).map(key => [key, process.env[key]]));
    const originalFetch = globalThis.fetch;
    let parentCalls = 0;
    try {
      globalThis.fetch = async () => { parentCalls++; throw new Error('Fetch no processo pai'); };
      Object.assign(process.env, environment);
      let outcome;
      if (mode === 'ok') {
        outcome = await prepared.run();
      } else {
        await assert.rejects(() => prepared.run(), (error: Error & { result?: unknown }) => {
          assert.ok(error instanceof Error && error.result);
          outcome = error.result;
          return true;
        });
      }
      const statePath = guarded(path.join(prepared.quarantine.directory, 'process.json'));
      const stateBytes = fs.readFileSync(statePath);
      const state = JSON.parse(stateBytes.toString('utf8'));
      assert.deepEqual(outcome, state);
      assert.equal(state.schema, 'agents-long-run/v1');
      assert.ok(Number.isInteger(state.pid) && state.pid > 0);
      assert.equal(state.command, fs.realpathSync(process.execPath));
      assert.deepEqual(state.args, [path.join(root, 'scripts/donations-asset-attempt-cli.cjs'), root, asset.id, sourceId, prepared.attemptId]);
      assert.equal(state.exitCode, mode === 'ok' ? 0 : 1);
      assert.equal(state.status, mode === 'ok' ? 'completed' : 'failed');
      const report = JSON.parse(fs.readFileSync(guarded(prepared.quarantine.reportPath), 'utf8'));
      assert.equal(report.attemptId, prepared.attemptId);
      assert.equal(report.assetId, asset.id);
      assert.equal(report.sourceId, sourceId);
      if (mode === 'ok') {
        const expected = fs.readFileSync(guarded(asset.path.slice(1)));
        assert.equal(report.outcome, 'verified');
        assert.equal(report.sha256, createHash('sha256').update(expected).digest('hex'));
        assert.deepEqual(fs.readFileSync(guarded(prepared.quarantine.bytesPath)), expected);
      } else {
        assert.equal(report.outcome, 'rejected');
        assert.equal(report.reason, 'fetch:network');
        assert.equal(fs.existsSync(guarded(prepared.quarantine.bytesPath)), false);
      }
      await assert.rejects(() => prepared.run(), /uma vez/);
      assert.deepEqual(fs.readFileSync(statePath), stateBytes);
      assert.equal(parentCalls, 0);
      console.log('Recibo do processo:', path.relative(root, statePath));
    } finally {
      for (const [key, value] of Object.entries(original)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      globalThis.fetch = originalFetch;
    }
  });
}

for (const entry of ['arquivo', 'link pendente'] as const) {
  test('estado preexistente: ' + entry, async context => {
    const prepared = await prepareDonationAssetProcess(root, validId, 'primary');
    if (entry === 'link pendente' && process.platform === 'win32') {
      const { execFileSync } = require('node:child_process');
      const shell = path.join(process.env.SystemRoot!, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const format = execFileSync(shell, [
        '-NoProfile', '-NonInteractive', '-Command',
        '[IO.DriveInfo]::new([IO.Path]::GetPathRoot([Environment]::CurrentDirectory)).DriveFormat',
      ], { cwd: prepared.quarantine.directory, encoding: 'utf8', windowsHide: true, timeout: 15000 }).trim();
      if (format.toLowerCase() === 'exfat') {
        context.skip('O volume exFAT da quarentena não suporta junções do Windows');
        return;
      }
    }
    const boundary = resolveRepositoryBoundary(root);
    const directory = prepared.quarantine.directory;
    const state = assertRepositoryTarget(boundary, path.join(directory, 'process.json'));
    const missing = assertRepositoryTarget(boundary, path.join(directory, 'destino-ausente'));
    const marker = Buffer.from('estado anterior\n');
    if (entry === 'arquivo') {
      fs.writeFileSync(state, marker, { flag: 'wx' });
    } else {
      fs.mkdirSync(missing);
      fs.symlinkSync(missing, state, process.platform === 'win32' ? 'junction' : 'dir');
      assert.equal(path.relative(fs.realpathSync(missing), fs.realpathSync(state)), '');
      assert.deepEqual(fs.readdirSync(missing), []);
      fs.rmdirSync(missing);
      assert.ok(fs.lstatSync(state).isSymbolicLink());
      assert.equal(fs.existsSync(missing), false);
    }
    const spawn = context.mock.method(require('node:child_process'), 'spawn', () => {
      throw new Error('Tentativa inesperada de iniciar a CLI');
    });
    await assert.rejects(() => prepared.run(), /estado de processo já existe/);
    await assert.rejects(() => prepared.run(), /uma vez/);
    assert.equal(spawn.mock.callCount(), 0);
    if (entry === 'arquivo') {
      assert.deepEqual(fs.readFileSync(state), marker);
    } else {
      assert.ok(fs.lstatSync(state).isSymbolicLink());
      assert.equal(fs.realpathSync(directory), directory);
      assert.equal(path.resolve(fs.readlinkSync(state)).toLowerCase(), path.resolve(missing).toLowerCase());
      assert.equal(fs.existsSync(missing), false);
    }
    assert.deepEqual(fs.readdirSync(directory), ['process.json']);
  });
}

test('estado preexistente: existsSync falso com entrada presente em lstat', async context => {
  const prepared = await prepareDonationAssetProcess(root, validId, 'primary');
  const boundary = resolveRepositoryBoundary(root);
  const state = assertRepositoryTarget(boundary, path.join(prepared.quarantine.directory, 'process.json'));
  const marker = Buffer.from('sentinela da guarda');
  fs.writeFileSync(state, marker, { flag: 'wx' });
  const exists = fs.existsSync;
  context.mock.method(fs, 'existsSync', (file: fs.PathLike) => file === state ? false : exists(file));
  assert.equal(fs.existsSync(state), false);
  assert.ok(fs.lstatSync(state).isFile());
  const spawn = context.mock.method(require('node:child_process'), 'spawn', () => {
    throw new Error('Tentativa inesperada de iniciar a CLI');
  });
  await assert.rejects(() => prepared.run(), /estado de processo já existe/);
  await assert.rejects(() => prepared.run(), /uma vez/);
  assert.equal(spawn.mock.callCount(), 0);
  assert.deepEqual(fs.readFileSync(state), marker);
});
