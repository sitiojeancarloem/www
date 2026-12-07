/* MPL-2.0 — JeanCarloEM. Pré-validação da publicação de um asset de doação. */
declare const require: (id: string) => any;
declare const __dirname: string;
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs') as typeof import('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs') as typeof import('./donations-assets-settings.cjs');
const { assertDonationManifestUnchanged } = require('./donations-asset-inspection.cjs') as typeof import('./donations-asset-inspection.cjs');

export async function prepareDonationAssetPublication(root: string, assetId: string, candidate: Uint8Array, expectedManifestSha256: string) {
  if (typeof root !== 'string' || !path.isAbsolute(root) ||
      path.relative(fs.realpathSync(root), fs.realpathSync(path.join(__dirname, '..'))) !== '') {
    throw new Error('Raiz de publicação divergente.');
  }
  if (!(candidate instanceof Uint8Array) || candidate.byteLength === 0 || candidate.byteLength > settings.maxBytes) {
    throw new Error('Candidato fora do limite.');
  }
  const bytes = Uint8Array.from(candidate);
  const boundary = resolveRepositoryBoundary(root);
  const manifest = readBoundedDonationAssetFile(boundary.root, '_data/donations.json', settings.maxManifestBytes);
  const manifestSha256: string = createHash('sha256').update(manifest).digest('hex');
  if (manifestSha256 !== expectedManifestSha256) throw new Error('Manifesto de publicação divergente.');
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifest));
  if (data === null || typeof data !== 'object' || Array.isArray(data) || !('assets' in data)) {
    throw new Error('Manifesto de publicação inválido.');
  }
  const modulePath: string = '../assets/jcem/js/donations-assets.js';
  const { resolveDonationAsset } = await import(modulePath) as typeof import('../assets/jcem/ts/donations-assets.js', { with: { 'resolution-mode': 'import' } });
  const resolved = resolveDonationAsset(data.assets, assetId);
  if (resolved === null) throw new Error('Asset de publicação ausente.');
  const asset = Object.freeze({ ...resolved });
  if (createHash('sha256').update(bytes).digest('hex') !== asset.sha256) throw new Error('Hash do candidato divergente.');
  const relative = asset.path.slice(1);
  const targetPath: string = assertRepositoryTarget(boundary, relative);
  const directory: string = path.dirname(targetPath);
  if (!fs.lstatSync(directory).isDirectory() || path.relative(directory, fs.realpathSync(directory)) !== '') {
    throw new Error('Diretório de publicação inválido.');
  }
  const before = fs.lstatSync(targetPath, { bigint: true, throwIfNoEntry: false });
  let existing: Uint8Array | null = null;
  if (before !== undefined) {
    if (!before.isFile() || before.nlink !== 1n || path.relative(targetPath, fs.realpathSync(targetPath)) !== '') {
      throw new Error('Destino de publicação inválido.');
    }
    existing = readBoundedDonationAssetFile(boundary.root, relative, settings.maxBytes);
    const after = fs.lstatSync(targetPath, { bigint: true });
    if (path.relative(targetPath, fs.realpathSync(targetPath)) !== '' || !after.isFile() || after.nlink !== 1n ||
        before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
      throw new Error('Destino mudou durante a pré-validação.');
    }
  }
  assertDonationManifestUnchanged(boundary.root, manifestSha256);
  const unchanged = existing !== null && existing.length === bytes.length && existing.every((value, index) => value === bytes[index]);
  const existingSha256: string | null = existing === null ? null : createHash('sha256').update(existing).digest('hex');
  return Object.freeze({ asset, targetPath, bytes, manifestSha256, existingSha256, unchanged });
}

export async function publishDonationAsset(root: string, assetId: string, candidate: Uint8Array, expectedManifestSha256: string) {
  const first = await prepareDonationAssetPublication(root, assetId, candidate, expectedManifestSha256);
  const receipt = (status: 'unchanged' | 'published') => ({ status, path: first.asset.path, sha256: first.asset.sha256 });
  if (first.unchanged) return receipt('unchanged');
  const boundary = resolveRepositoryBoundary(root);
  const directory = path.dirname(first.targetPath);
  const guard = (name: string): string => {
    const checked: string = assertRepositoryTarget(boundary, name);
    if (path.dirname(checked) !== directory || path.relative(directory, fs.realpathSync(directory)) !== '') {
      throw new Error('Diretório de publicação mudou.');
    }
    return checked;
  };
  const lock = guard(first.targetPath + '.donations.lock');
  const lockFd: number = fs.openSync(lock, 'wx', 0o600);
  let temporary: string | undefined;
  let temporaryOwner: { dev: bigint; ino: bigint } | undefined;
  try {
    const current = await prepareDonationAssetPublication(root, assetId, first.bytes, expectedManifestSha256);
    if (current.targetPath !== first.targetPath) throw new Error('Destino de publicação mudou.');
    if (current.unchanged) return receipt('unchanged');
    if (current.existingSha256 !== first.existingSha256) throw new Error('Conteúdo do destino mudou.');
    const nonce: string = require('node:crypto').randomBytes(16).toString('hex');
    const staging = guard(first.targetPath + '.' + nonce + '.tmp');
    const fd: number = fs.openSync(staging, 'wx', 0o644);
    temporary = staging;
    try {
      temporaryOwner = fs.fstatSync(fd, { bigint: true });
      fs.writeFileSync(fd, current.bytes);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    const staged = readBoundedDonationAssetFile(boundary.root, guard(staging), settings.maxBytes);
    if (createHash('sha256').update(staged).digest('hex') !== current.asset.sha256) throw new Error('Temporário de publicação inválido.');
    const previous = fs.lstatSync(guard(first.targetPath), { bigint: true, throwIfNoEntry: false });
    if (previous === undefined) {
      if (current.existingSha256 !== null) throw new Error('Destino de publicação desapareceu.');
    } else {
      if (!previous.isFile() || previous.nlink !== 1n || path.relative(first.targetPath, fs.realpathSync(first.targetPath)) !== '') {
        throw new Error('Destino de publicação inválido.');
      }
      const existing = readBoundedDonationAssetFile(boundary.root, current.asset.path.slice(1), settings.maxBytes);
      if (createHash('sha256').update(existing).digest('hex') !== current.existingSha256) throw new Error('Conteúdo do destino mudou.');
    }
    assertDonationManifestUnchanged(boundary.root, current.manifestSha256);
    fs.renameSync(guard(staging), guard(first.targetPath));
    temporary = undefined;
    return receipt('published');
  } finally {
    try {
      if (temporary !== undefined) {
        const stat = fs.lstatSync(guard(temporary), { bigint: true, throwIfNoEntry: false });
        if (stat !== undefined) {
          if (!temporaryOwner || !stat.isFile() || stat.dev !== temporaryOwner.dev || stat.ino !== temporaryOwner.ino) {
            throw new Error('Temporário mudou antes da limpeza.');
          }
          fs.unlinkSync(temporary);
        }
      }
    } finally {
      const owner = fs.fstatSync(lockFd, { bigint: true });
      fs.closeSync(lockFd);
      const stat = fs.lstatSync(guard(lock), { bigint: true });
      if (!stat.isFile() || stat.dev !== owner.dev || stat.ino !== owner.ino) throw new Error('Lock de publicação mudou.');
      fs.unlinkSync(lock);
    }
  }
}
