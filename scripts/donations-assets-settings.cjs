/*! Fonte: https://github.com/sitiojeancarloem/blog | Autor: Jean Carlo EM — https://www.jeancarloem.com | Licença: MPL-2.0 — https://mozilla.org/MPL/2.0/ — código aberto, sem garantia. */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.donationAssetMaintenanceSettings = void 0;
const settings = require('../.ia.rules/config/donations-assets.json');
function validateSettings(s) {
    if (typeof s !== 'object' || s === null || Array.isArray(s))
        throw new Error('settings inválido');
    if (s.schema !== 'donation-assets-maintenance/v1')
        throw new Error('schema inválido');
    const keys = ['maxBytes', 'maxReportBytes', 'maxManifestBytes', 'timeoutMs', 'processTimeoutMs'];
    for (const k of keys) {
        const v = s[k];
        if (typeof v !== 'number' || !Number.isSafeInteger(v) || v <= 0 || v > 2147483647)
            throw new Error(`limite ${k} inválido`);
    }
    if (!(s.maxReportBytes < s.maxManifestBytes && s.maxManifestBytes <= s.maxBytes))
        throw new Error('ordem de limites inválida');
    if (!(s.processTimeoutMs > s.timeoutMs))
        throw new Error('processTimeoutMs deve ser maior que timeoutMs');
}
validateSettings(settings);
exports.donationAssetMaintenanceSettings = Object.freeze({ ...settings });
