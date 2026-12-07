/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
import { verifyDonationAssetResponse } from './donations-asset-response.js';
const ALLOWED_REASONS = [
    'fetch:network',
    'fetch:timeout',
    'fetch:size',
    'verify:http_status',
    'verify:size',
    'verify:mime',
    'verify:signature',
    'verify:hash',
];
const EXPECTED_FIELDS = [
    'schema',
    'attemptId',
    'assetId',
    'sourceId',
    'outcome',
    'sha256',
    'contentType',
    'byteLength',
    'reason',
];
export async function verifyDonationAssetAttempt(asset, sourceId, attemptId, report, body, maxBytes) {
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
        return { kind: 'invalid', reason: 'limit' };
    }
    if (report === null ||
        typeof report !== 'object' ||
        Array.isArray(report)) {
        return { kind: 'invalid', reason: 'shape' };
    }
    const record = report;
    const reportKeys = Object.keys(record);
    if (reportKeys.length !== EXPECTED_FIELDS.length) {
        return { kind: 'invalid', reason: 'shape' };
    }
    for (const key of EXPECTED_FIELDS) {
        if (!Object.prototype.hasOwnProperty.call(report, key) || !Object.prototype.propertyIsEnumerable.call(report, key)) {
            return { kind: 'invalid', reason: 'shape' };
        }
    }
    const schema = record.schema;
    const reportAttemptId = record.attemptId;
    const reportAssetId = record.assetId;
    const reportSourceId = record.sourceId;
    const reportOutcome = record.outcome;
    const reportSha256 = record.sha256;
    const reportContentType = record.contentType;
    const reportByteLength = record.byteLength;
    const reportReason = record.reason;
    if (schema !== 'donation-asset-attempt/v1') {
        return { kind: 'invalid', reason: 'identity' };
    }
    if (reportAssetId !== asset.id) {
        return { kind: 'invalid', reason: 'identity' };
    }
    if ((sourceId !== 'primary' && sourceId !== 'jsdelivr') || reportSourceId !== sourceId) {
        return { kind: 'invalid', reason: 'identity' };
    }
    if (reportOutcome !== 'verified' && reportOutcome !== 'rejected') {
        return { kind: 'invalid', reason: 'shape' };
    }
    if (typeof attemptId !== 'string' || !/^[0-9a-f]{32}$/.test(attemptId)) {
        return { kind: 'invalid', reason: 'identity' };
    }
    if (reportAttemptId !== attemptId) {
        return { kind: 'invalid', reason: 'identity' };
    }
    if (reportOutcome === 'rejected') {
        if (body !== null) {
            return { kind: 'invalid', reason: 'rejection' };
        }
        if (reportSha256 !== null || reportContentType !== null) {
            return { kind: 'invalid', reason: 'rejection' };
        }
        if (reportByteLength !== 0) {
            return { kind: 'invalid', reason: 'rejection' };
        }
        if (typeof reportReason !== 'string' || !ALLOWED_REASONS.includes(reportReason)) {
            return { kind: 'invalid', reason: 'rejection' };
        }
        return { kind: 'rejected' };
    }
    if (reportReason !== null) {
        return { kind: 'invalid', reason: 'content' };
    }
    if (typeof reportSha256 !== 'string') {
        return { kind: 'invalid', reason: 'content' };
    }
    if (typeof reportContentType !== 'string') {
        return { kind: 'invalid', reason: 'content' };
    }
    if (typeof reportByteLength !== 'number' || !Number.isSafeInteger(reportByteLength) || reportByteLength < 0) {
        return { kind: 'invalid', reason: 'content' };
    }
    if (body === null || !(body instanceof Uint8Array)) {
        return { kind: 'invalid', reason: 'content' };
    }
    const verification = await verifyDonationAssetResponse(asset, { status: 200, contentType: reportContentType, body }, maxBytes);
    if (!verification.ok) {
        return { kind: 'invalid', reason: 'content' };
    }
    if (verification.sha256 !== reportSha256 ||
        verification.contentType !== reportContentType ||
        verification.byteLength !== reportByteLength) {
        return { kind: 'invalid', reason: 'content' };
    }
    return { kind: 'verified' };
}
