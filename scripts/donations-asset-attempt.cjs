/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
/*
 * MPL-2.0 — JeanCarloEM
 * Donations Asset Attempt — stageDonationAssetAttempt
 * FT110/U6A — unidade de proposta de script de tentativa de ativo de doação
 * Node24+; local Node22.21 verificado, TypeScript strict, ES2022+, module: NodeNext, no @types/node
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.readBoundedDonationAssetFile = readBoundedDonationAssetFile;
exports.stageDonationAssetAttempt = stageDonationAssetAttempt;
const fs = require('node:fs');
const path = require('node:path');
const buffer = require('node:buffer');
const { Buffer } = buffer;
const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');
const { writeDonationAssetQuarantine } = require('./donations-asset-quarantine.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs');
function readBoundedDonationAssetFile(root, filename, maxBytes) {
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 || maxBytes > settings.maxBytes)
        throw new RangeError('limite de leitura inválido');
    if (typeof filename !== 'string' || !filename || filename.length > 4096)
        throw new TypeError('arquivo inválido');
    const boundary = resolveRepositoryBoundary(root);
    const manifestPath = assertRepositoryTarget(boundary, filename);
    const fd = fs.openSync(manifestPath, 'r');
    try {
        const stat = fs.fstatSync(fd);
        if (!stat.isFile())
            throw new Error('arquivo não é arquivo regular');
        if (stat.size > maxBytes)
            throw new Error('arquivo excede limite de tamanho');
        const buf = Buffer.alloc(maxBytes + 1);
        let offset = 0;
        while (true) {
            const toRead = maxBytes + 1 - offset;
            if (toRead <= 0)
                throw new Error('tamanho do arquivo excede Buffer alocado');
            const readBytes = fs.readSync(fd, buf, offset, toRead, offset);
            if (readBytes === 0)
                break;
            offset += readBytes;
            if (offset > maxBytes)
                throw new Error('arquivo excede limite');
        }
        if (offset > maxBytes)
            throw new Error('tamanho do arquivo excede limite');
        return buf.subarray(0, offset);
    }
    finally {
        fs.closeSync(fd);
    }
}
function readDonationAssetManifest(boundary) {
    const bytes = readBoundedDonationAssetFile(boundary.root, path.join('_data', 'donations.json'), settings.maxManifestBytes);
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}
async function stageDonationAssetAttempt(root, assetId, sourceId, attemptId, fetcher = globalThis.fetch) {
    if (sourceId !== 'primary' && sourceId !== 'jsdelivr') {
        throw new Error('sourceId inválido');
    }
    if (typeof assetId !== 'string' || !/^[a-z0-9-]+$/.test(assetId)) {
        throw new Error('assetId inválido');
    }
    if (typeof attemptId !== 'string' || !/^[a-f0-9]{32}$/.test(attemptId)) {
        throw new Error('attemptId inválido');
    }
    const boundary = resolveRepositoryBoundary(root);
    const data = readDonationAssetManifest(boundary);
    if (typeof data !== 'object' || data === null || Array.isArray(data) || !('assets' in data)) {
        throw new Error('manifesto de doações inválido');
    }
    const resolveDonationAssetModule = '../assets/jcem/js/donations-assets.js';
    const { resolveDonationAsset } = await import(resolveDonationAssetModule);
    const asset = resolveDonationAsset(data.assets, assetId);
    if (asset === null) {
        throw new Error('ativo não encontrado no catálogo');
    }
    const fetchVerifiedDonationAssetModule = '../assets/jcem/js/donations-asset-candidate.js';
    const { fetchVerifiedDonationAsset } = await import(fetchVerifiedDonationAssetModule);
    const candidate = await fetchVerifiedDonationAsset(asset, sourceId, { maxBytes: settings.maxBytes, timeoutMs: settings.timeoutMs }, fetcher);
    if (!candidate.ok && candidate.stage === 'fetch' && candidate.reason === 'invalid_options')
        throw new Error('configuração de transporte inválida');
    if (!candidate.ok) {
        const report = {
            schema: 'donation-asset-attempt/v1',
            attemptId,
            assetId,
            sourceId,
            outcome: 'rejected',
            reason: candidate.stage + ':' + candidate.reason,
            sha256: null,
            contentType: null,
            byteLength: 0
        };
        writeDonationAssetQuarantine(boundary.root, attemptId, null, report);
        return { exitCode: 1, report };
    }
    const report = {
        schema: 'donation-asset-attempt/v1',
        attemptId,
        assetId,
        sourceId,
        outcome: 'verified',
        reason: null,
        sha256: candidate.sha256,
        contentType: candidate.contentType,
        byteLength: candidate.byteLength
    };
    writeDonationAssetQuarantine(boundary.root, attemptId, candidate.body, report);
    return { exitCode: 0, report };
}
