/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertDonationManifestUnchanged = assertDonationManifestUnchanged;
exports.parseDonationAttemptReport = parseDonationAttemptReport;
exports.readDonationAttemptReport = readDonationAttemptReport;
exports.readDonationAttemptCandidate = readDonationAttemptCandidate;
exports.inspectDonationAssetAttempt = inspectDonationAssetAttempt;
const { createHash } = require('node:crypto');
const { readBoundedDonationAssetFile } = require('./donations-asset-attempt.cjs');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs');
function assertDonationManifestUnchanged(root, expectedSha256) {
    const bytes = readBoundedDonationAssetFile(root, '_data/donations.json', settings.maxManifestBytes);
    const manifestSha256 = createHash('sha256').update(bytes).digest('hex');
    if (manifestSha256 !== expectedSha256)
        throw new Error('O manifesto de doações mudou durante a tentativa.');
}
function parseDonationAttemptReport(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength > settings.maxReportBytes) {
        throw new RangeError('Relatório de doação fora do limite de bytes.');
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}
function readAttemptFile(root, attemptId, filename) {
    if (typeof attemptId !== 'string' || attemptId.length !== 32 || /[^0-9a-f]/.test(attemptId)) {
        throw new Error('Identificador da tentativa inválido.');
    }
    const fs = require('node:fs');
    const path = require('node:path');
    const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');
    const boundary = resolveRepositoryBoundary(root);
    if (!path.isAbsolute(root) || path.relative(boundary.root, fs.realpathSync(path.join(__dirname, '..'))) !== '') {
        throw new Error('Raiz da tentativa divergente.');
    }
    const relative = path.join('.ia.rules', 'cache', 'donations-assets', attemptId, filename);
    const target = assertRepositoryTarget(boundary, relative);
    const directory = path.dirname(target);
    if (path.relative(directory, fs.realpathSync(directory)) !== '' || !fs.lstatSync(directory).isDirectory()) {
        throw new Error('Reserva de doação inválida.');
    }
    const before = fs.lstatSync(target, { bigint: true, throwIfNoEntry: false });
    if (before === undefined && filename === 'candidate.bin')
        return null;
    if (!before || !before.isFile() || before.nlink !== 1n || path.relative(target, fs.realpathSync(target)) !== '') {
        throw new Error('Arquivo da reserva ausente, inválido ou redirecionado.');
    }
    const maxBytes = filename === 'result.json' ? settings.maxReportBytes : settings.maxBytes;
    const bytes = readBoundedDonationAssetFile(boundary.root, relative, maxBytes);
    const after = fs.lstatSync(target, { bigint: true });
    if (path.relative(target, fs.realpathSync(target)) !== '' || !after.isFile() || after.nlink !== 1n ||
        before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
        throw new Error('Arquivo da reserva mudou durante a leitura.');
    }
    return bytes;
}
function readDonationAttemptReport(root, attemptId) {
    const bytes = readAttemptFile(root, attemptId, 'result.json');
    if (bytes === null)
        throw new Error('Relatório da tentativa ausente.');
    return parseDonationAttemptReport(bytes);
}
function readDonationAttemptCandidate(root, attemptId) {
    return readAttemptFile(root, attemptId, 'candidate.bin');
}
async function inspectDonationAssetAttempt(root, prepared) {
    const fs = require('node:fs');
    const path = require('node:path');
    if (!path.isAbsolute(root) || path.relative(fs.realpathSync(root), fs.realpathSync(path.join(__dirname, '..'))) !== '') {
        throw new Error('Raiz da tentativa divergente.');
    }
    const { asset, attemptId, sourceId, manifestSha256 } = prepared;
    assertDonationManifestUnchanged(root, manifestSha256);
    const report = readDonationAttemptReport(root, attemptId);
    const bytes = readDonationAttemptCandidate(root, attemptId);
    const verifierPath = '../assets/jcem/js/donations-asset-attempt-verification.js';
    const { verifyDonationAssetAttempt } = await import(verifierPath);
    const assessment = await verifyDonationAssetAttempt(asset, sourceId, attemptId, report, bytes, settings.maxBytes);
    assertDonationManifestUnchanged(root, manifestSha256);
    if (assessment.kind !== 'verified')
        return assessment;
    if (bytes === null)
        throw new Error('Tentativa verificada sem candidato.');
    return { kind: 'verified', bytes };
}
