// JeanCarloEM — MPL-2.0. Quarentena offline com fixtures sintéticas; nenhum asset publicado é alterado.
// Node24+; Node22.21 com --experimental-strip-types. Reservas de teste permanecem no cache ignorado.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes,createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url);
const {reserveDonationAssetQuarantine:reserve,writeDonationAssetQuarantine:write}=require(path.join(root,'scripts/donations-asset-quarantine.cjs'));
const nextId=()=>randomBytes(16).toString('hex'),body=new Uint8Array([1,2,3]),sha=createHash('sha256').update(body).digest('hex');let cases=0;
const id=nextId(),reserved=reserve(root,id);
assert.equal(reserved.directory,path.join(root,'.ia.rules/cache/donations-assets',id));assert.equal(reserved.bytesPath,path.join(reserved.directory,'candidate.bin'));assert.equal(reserved.reportPath,path.join(reserved.directory,'result.json'));assert.deepEqual(fs.readdirSync(reserved.directory),[]);cases++;
assert.throws(()=>reserve(root,id));assert.deepEqual(fs.readdirSync(reserved.directory),[]);cases++;
for(const invalid of ['../escape','A'.repeat(32),'a','']){assert.throws(()=>reserve(root,invalid));cases++;}
const valid={schema:'donation-asset-attempt/v1',attemptId:id,assetId:'fixture',sourceId:'primary',outcome:'verified',sha256:sha,contentType:'application/octet-stream',byteLength:3,reason:null};
const snapshot=JSON.stringify(valid);write(root,id,body,valid);assert.deepEqual(new Uint8Array(fs.readFileSync(reserved.bytesPath)),body);assert.deepEqual(JSON.parse(fs.readFileSync(reserved.reportPath,'utf8')),valid);assert.equal(JSON.stringify(valid),snapshot);cases++;
const beforeBytes=fs.readFileSync(reserved.bytesPath),beforeReport=fs.readFileSync(reserved.reportPath);
assert.throws(()=>write(root,id,body,valid));assert.deepEqual(fs.readFileSync(reserved.bytesPath),beforeBytes);assert.deepEqual(fs.readFileSync(reserved.reportPath),beforeReport);cases++;
const rejectedId=nextId(),rejectedDir=reserve(root,rejectedId),rejected={...valid,attemptId:rejectedId,outcome:'rejected',sha256:null,contentType:null,byteLength:0,reason:'network'};
write(root,rejectedId,null,rejected);assert.equal(fs.existsSync(rejectedDir.bytesPath),false);assert.deepEqual(JSON.parse(fs.readFileSync(rejectedDir.reportPath,'utf8')),rejected);cases++;
const invalidCases=[['abc',{}],[null,{}],[body,{sha256:'0'.repeat(64)}],[body,{assetId:123}],[body,{byteLength:2}],[body,{contentType:'x'.repeat(17000)}],[body,{sourceId:'unknown'}],[null,{outcome:'rejected',sha256:null,contentType:null,byteLength:0,reason:null}]];
for(const[invalidBody,patch]of invalidCases){const invalidId=nextId(),q=reserve(root,invalidId),report={...valid,attemptId:invalidId,...patch};assert.throws(()=>write(root,invalidId,invalidBody,report));assert.deepEqual(fs.readdirSync(q.directory),[],'invalid data caused filesystem effects');cases++;}
assert.throws(()=>reserve(path.join(root,'scripts'),nextId()));cases++;
assert.equal(cases,18);console.log('DONATION_ASSET_QUARANTINE_EXCLUSIVE_IO_AND_REJECTION_OK cases='+cases+' network=0');
