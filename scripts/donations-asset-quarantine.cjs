/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
/* MPL-2.0 JeanCarloEM */
Object.defineProperty(exports, "__esModule", { value: true });
exports.reserveDonationAssetQuarantine = reserveDonationAssetQuarantine;
exports.writeDonationAssetQuarantine = writeDonationAssetQuarantine;
const fs = require('node:fs');
const path = require('node:path');
const { Buffer } = require('node:buffer');
const { createHash } = require('node:crypto');
const { donationAssetMaintenanceSettings: settings } = require('./donations-assets-settings.cjs');
const { resolveRepositoryBoundary, assertRepositoryTarget } = require('../.ia.rules/core/runtime/scripts/repository-boundary.js');
function guardPath(boundary, candidate) {
    return assertRepositoryTarget(boundary, candidate);
}
function reserveDonationAssetQuarantine(root, attemptId) {
    if (typeof attemptId !== 'string' || !/^[a-f0-9]{32}$/.test(attemptId)) {
        throw new Error('attemptId inválido');
    }
    const boundary = resolveRepositoryBoundary(root);
    const base = path.join(boundary.root, '.ia.rules', 'cache', 'donations-assets');
    const directory = path.join(base, attemptId);
    const bytesPath = path.join(directory, 'candidate.bin');
    const reportPath = path.join(directory, 'result.json');
    const guardedBase = guardPath(boundary, base);
    fs.mkdirSync(guardedBase, { recursive: true, mode: 0o700 });
    const guardedDirectory = guardPath(boundary, directory);
    fs.mkdirSync(guardedDirectory, { mode: 0o700 });
    guardPath(boundary, directory);
    const guardedBytesPath = guardPath(boundary, bytesPath);
    const guardedReportPath = guardPath(boundary, reportPath);
    return {
        directory: guardedDirectory,
        bytesPath: guardedBytesPath,
        reportPath: guardedReportPath
    };
}
function writeDonationAssetQuarantine(root, attemptId, body, report) {
    if (typeof attemptId !== 'string' || !/^[a-f0-9]{32}$/.test(attemptId)) {
        throw new Error('attemptId inválido');
    }
    const boundary = resolveRepositoryBoundary(root);
    const base = path.join(boundary.root, '.ia.rules', 'cache', 'donations-assets');
    const directory = path.join(base, attemptId);
    const bytesPath = path.join(directory, 'candidate.bin');
    const reportPath = path.join(directory, 'result.json');
    const guardedDirectory = guardPath(boundary, directory);
    const guardedBytesPath = guardPath(boundary, bytesPath);
    const guardedReportPath = guardPath(boundary, reportPath);
    const stat = fs.lstatSync(guardedDirectory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
        throw new Error('directory inválido');
    }
    if (fs.existsSync(guardedBytesPath) || fs.existsSync(guardedReportPath)) {
        throw new Error('arquivo já existe');
    }
    if (!report || typeof report !== 'object' || Array.isArray(report))
        throw new Error('report inválido');
    const reportJson = JSON.stringify(report) + '\n';
    const reportBytes = Buffer.byteLength(reportJson, 'utf8');
    if (reportBytes > settings.maxReportBytes) {
        throw new Error('report JSON excede limite de tamanho');
    }
    report = JSON.parse(reportJson);
    if (report.schema !== 'donation-asset-attempt/v1' || report.attemptId !== attemptId || (typeof report.assetId !== 'string' || !/^[a-z0-9-]+$/.test(report.assetId)) || !['primary', 'jsdelivr'].includes(report.sourceId) || !['verified', 'rejected'].includes(report.outcome)) {
        throw new Error('report inválido');
    }
    if (report.outcome === 'verified') {
        if (!(body instanceof Uint8Array) || body.byteLength === 0 || body.byteLength > settings.maxBytes || report.byteLength !== body.byteLength || typeof report.sha256 !== 'string' || report.sha256.length !== 64 || !/^[a-f0-9]{64}$/.test(report.sha256) || createHash('sha256').update(body).digest('hex') !== report.sha256 || typeof report.contentType !== 'string' || report.contentType.length === 0 || report.reason !== null) {
            throw new Error('corpo ou report inválidos para verified');
        }
        const guardedBytes = guardPath(boundary, bytesPath);
        fs.writeFileSync(guardedBytes, body, { mode: 0o600, flag: 'wx' });
    }
    else {
        if (body !== null || report.sha256 !== null || report.contentType !== null || report.byteLength !== 0 || typeof report.reason !== 'string' || report.reason.length === 0) {
            throw new Error('corpo ou report inválidos para rejected');
        }
    }
    const guardedReport = guardPath(boundary, reportPath);
    fs.writeFileSync(guardedReport, reportJson, { mode: 0o600, flag: 'wx' });
}
