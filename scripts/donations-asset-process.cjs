/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prepareDonationAssetProcess = prepareDonationAssetProcess;
const { createHash } = require('node:crypto');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs');
const { reserveDonationAssetQuarantine } = require('./donations-asset-quarantine.cjs');
const fs = require('node:fs');
const process = require('node:process');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { runLongProcess } = require('../.ia.rules/core/runtime/scripts/long-running.js');
const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');
function resolveProcessBoundary(root) {
    if (typeof root !== 'string' || !path.isAbsolute(root))
        throw new Error('raiz absoluta obrigatória');
    const moduleRoot = fs.realpathSync(path.join(__dirname, '..'));
    if (path.relative(moduleRoot, fs.realpathSync(root)) !== '')
        throw new Error('raiz divergente do módulo');
    return resolveRepositoryBoundary(moduleRoot);
}
function checkProgramPaths(boundary) {
    const cli = assertRepositoryTarget(boundary, 'scripts/donations-asset-attempt-cli.cjs');
    if (!fs.lstatSync(cli).isFile() || path.relative(cli, fs.realpathSync(cli)) !== '') {
        throw new Error('CLI inválido ou redirecionado');
    }
    const node = fs.realpathSync(process.execPath);
    if (!path.isAbsolute(node) || !fs.statSync(node).isFile())
        throw new Error('executável Node inválido');
    return { cli, node };
}
function unusedStatePath(boundary, directory) {
    const dir = assertRepositoryTarget(boundary, directory);
    if (!fs.lstatSync(dir).isDirectory() || path.relative(dir, fs.realpathSync(dir)) !== '') {
        throw new Error('diretório de quarentena inválido');
    }
    const statePath = assertRepositoryTarget(boundary, path.join(dir, 'process.json'));
    try {
        fs.lstatSync(statePath);
    }
    catch (error) {
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT')
            return statePath;
        throw error;
    }
    throw new Error('estado de processo já existe');
}
async function prepareDonationAssetProcess(root, assetId, sourceId) {
    if (typeof assetId !== 'string' || assetId.length === 0 || assetId.length > 4096 || !/^[a-z0-9-]+$/.test(assetId)) {
        throw new Error('assetId inválido');
    }
    if (sourceId !== 'primary' && sourceId !== 'jsdelivr') {
        throw new Error('sourceId inválido');
    }
    const boundary = resolveProcessBoundary(root);
    const snapshot = await readDonationAssetSnapshot(boundary.root, assetId);
    const preparedPrograms = checkProgramPaths(resolveProcessBoundary(boundary.root));
    const nonce = randomBytes(16).toString('hex');
    const quarantine = reserveDonationAssetQuarantine(boundary.root, nonce);
    const q = Object.freeze({ ...quarantine });
    unusedStatePath(boundary, q.directory);
    const attemptId = nonce;
    const manifestSha256 = snapshot.manifestSha256;
    const asset = snapshot.asset;
    let used = false;
    const run = async () => {
        if (used) {
            throw new Error('run() só pode ser chamado uma vez');
        }
        used = true;
        const current = resolveProcessBoundary(boundary.root);
        const { cli, node } = checkProgramPaths(current);
        if (cli !== preparedPrograms.cli || node !== preparedPrograms.node)
            throw new Error('destino do processo mudou');
        const statePath = unusedStatePath(current, q.directory);
        return runLongProcess(node, [cli, current.root, assetId, sourceId, nonce], {
            cwd: boundary.root,
            timeoutMs: settings.processTimeoutMs,
            statePath,
        });
    };
    return Object.freeze({
        asset,
        sourceId,
        attemptId,
        manifestSha256,
        quarantine: q,
        run,
    });
}
async function readDonationAssetSnapshot(root, assetId) {
    const bytes = readBoundedDonationAssetFile(root, '_data/donations.json', settings.maxManifestBytes);
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (typeof data !== 'object' || data === null || Array.isArray(data) || !('assets' in data)) {
        throw new Error('manifesto de doações inválido');
    }
    const resolveDonationAssetModule = '../assets/jcem/js/donations-assets.js';
    const { resolveDonationAsset } = await import(resolveDonationAssetModule);
    const asset = resolveDonationAsset(data.assets, assetId);
    if (asset === null) {
        throw new Error('ativo não encontrado no catálogo');
    }
    const manifestSha256 = createHash('sha256').update(bytes).digest('hex');
    return Object.freeze({ asset: Object.freeze({ ...asset }), manifestSha256 });
}
