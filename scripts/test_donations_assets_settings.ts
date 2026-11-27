// JeanCarloEM — MPL-2.0. Configuração compartilhada; fixtures negativas isoladas no cache.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url);
const {resolveRepositoryBoundary,assertRepositoryTarget}=require(path.join(root,'.ia.rules/core/runtime/scripts/repository-boundary.js'));
const boundary=resolveRepositoryBoundary(root),safe=p=>assertRepositoryTarget(boundary,p),artifact=path.join(root,'scripts/donations-assets-settings.cjs');
const canonical=JSON.parse(fs.readFileSync(path.join(root,'.ia.rules/config/donations-assets.json'),'utf8'));
const {donationAssetMaintenanceSettings:settings}=require(artifact);let cases=0;
assert.deepEqual(settings,canonical);assert.ok(Object.isFrozen(settings));assert.throws(()=>{settings.maxBytes=1;},TypeError);assert.equal(settings.maxBytes,canonical.maxBytes);cases++;
function fixture(text){const directory=path.join(root,'.ia.rules/cache/FT-110/U6B/settings-fixtures',randomBytes(16).toString('hex')),scripts=path.join(directory,'scripts'),config=path.join(directory,'.ia.rules/config');fs.mkdirSync(safe(scripts),{recursive:true});fs.mkdirSync(safe(config),{recursive:true});const modulePath=path.join(scripts,'donations-assets-settings.cjs');fs.copyFileSync(artifact,safe(modulePath),fs.constants.COPYFILE_EXCL);fs.writeFileSync(safe(path.join(config,'donations-assets.json')),text,{flag:'wx'});return()=>require(modulePath).donationAssetMaintenanceSettings;}
assert.deepEqual(fixture(JSON.stringify(canonical))(),canonical);cases++;
const variants=[{...canonical,schema:'wrong'},{...canonical,maxBytes:0},{...canonical,maxBytes:0.5},{...canonical,maxBytes:Number.MAX_SAFE_INTEGER},{...canonical,maxReportBytes:canonical.maxManifestBytes},{...canonical,maxManifestBytes:canonical.maxBytes+1},{...canonical,timeoutMs:Infinity},{...canonical,processTimeoutMs:canonical.timeoutMs},{...canonical,maxReportBytes:undefined},[]];
for(const invalid of variants){assert.throws(fixture(JSON.stringify(invalid)));cases++;}
assert.throws(fixture('{'));cases++;
assert.equal(cases,13);console.log('DONATION_ASSET_SETTINGS_VALIDATION_AND_IMMUTABILITY_OK cases='+cases+' network=0');
