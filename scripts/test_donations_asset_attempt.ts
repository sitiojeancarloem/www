// JeanCarloEM — MPL-2.0. Tentativas offline e leituras adversariais isoladas por fd; catálogo real intocado.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),manifest=path.join(root,'_data/donations.json');
const {stageDonationAssetAttempt:stage,readBoundedDonationAssetFile:readBounded}=require(path.join(root,'scripts/donations-asset-attempt.cjs'));
const {reserveDonationAssetQuarantine:reserve}=require(path.join(root,'scripts/donations-asset-quarantine.cjs'));
const {donationAssetMaintenanceSettings:settings}=require(path.join(root,'scripts/donations-assets-settings.cjs'));
const assets=JSON.parse(fs.readFileSync(manifest,'utf8')).assets,png=assets.find(a=>a.path.endsWith('.png')),svg=assets.find(a=>a.path.endsWith('.svg'));
assert.ok(png&&svg);const previousFetch=globalThis.fetch;let network=0,unexpected=0,cases=0;
globalThis.fetch=()=>{network++;throw Error('NETWORK_FORBIDDEN');};
const watchdog=setTimeout(()=>{console.error('ATTEMPT_TEST_HUNG');process.exit(1);},20000);
const next=()=>{const id=randomBytes(16).toString('hex');return{id,q:reserve(root,id)};};
const noFetch=()=>{unexpected++;throw Error('UNEXPECTED_FETCH');};
const fixture=a=>new Response(fs.readFileSync(path.join(root,a.path.slice(1))),{headers:{'content-type':a.path.endsWith('.png')?'image/png':'image/svg+xml'}});
async function success(asset,source='primary'){const{id,q}=next(),result=await stage(root,asset.id,source,id,async()=>fixture(asset));assert.equal(result.exitCode,0);assert.equal(result.report.outcome,'verified');assert.equal(result.report.assetId,asset.id);assert.equal(result.report.sourceId,source);assert.equal(result.report.sha256,asset.sha256);assert.equal('body' in result.report,false);assert.deepEqual(fs.readFileSync(q.bytesPath),fs.readFileSync(path.join(root,asset.path.slice(1))));assert.deepEqual(JSON.parse(fs.readFileSync(q.reportPath,'utf8')),result.report);}
async function rejected(fetcher,reason){const{id,q}=next(),result=await stage(root,png.id,'primary',id,fetcher);assert.equal(result.exitCode,1);assert.equal(result.report.outcome,'rejected');assert.equal(result.report.reason,reason);assert.equal(fs.existsSync(q.bytesPath),false);assert.deepEqual(JSON.parse(fs.readFileSync(q.reportPath,'utf8')),result.report);}
async function manifestMock(mode,fn){const original={openSync:fs.openSync,closeSync:fs.closeSync,fstatSync:fs.fstatSync,readSync:fs.readSync},tracked=new Set();let closed=0;const synthetic=mode==='utf8'?Buffer.from([255]):mode==='json'?Buffer.from('{'):Buffer.from(JSON.stringify({assets:[{...png,sha256:'invalid'}]}));
 fs.openSync=(file,...args)=>{const fd=original.openSync(file,...args);if(path.resolve(String(file))===manifest)tracked.add(fd);return fd;};
 fs.closeSync=fd=>{if(tracked.delete(fd))closed++;return original.closeSync(fd);};
 fs.fstatSync=fd=>{const stat=original.fstatSync(fd);if(tracked.has(fd))stat.size=mode==='stale'||mode==='growth'?2:synthetic.length;return stat;};
 fs.readSync=(fd,buffer,offset,length,position)=>{if(!tracked.has(fd)||mode==='stale')return original.readSync(fd,buffer,offset,length,position);assert.equal(buffer.length,settings.maxManifestBytes+1);assert.ok(length<=settings.maxManifestBytes+1-offset);if(mode==='growth'){buffer.fill(32,offset,offset+length);return length;}const count=Math.max(0,Math.min(length,synthetic.length-position));synthetic.copy(buffer,offset,position,position+count);return count;};
 try{await fn();}finally{const leaked=tracked.size;for(const fd of tracked)original.closeSync(fd);Object.assign(fs,original);assert.equal(leaked,0,'manifest fd leaked');assert.equal(closed,1);}
}
try{
 await success(png);cases++;await success(svg,'jsdelivr');cases++;
 await rejected(async()=>{throw Error('offline');},'fetch:network');cases++;await rejected(async()=>new Response(null,{status:404}),'verify:http_status');cases++;
 for(const kind of ['missing','source','asset-type','attempt-type','root']){const{id,q}=next();await assert.rejects(()=>stage(kind==='root'?path.join(root,'scripts'):root,kind==='missing'?'missing-fixture':kind==='asset-type'?123:png.id,kind==='source'?'unknown':'primary',kind==='attempt-type'?'A'.repeat(32):id,noFetch));assert.equal(unexpected,0);assert.deepEqual(fs.readdirSync(q.directory),[]);cases++;}
 await manifestMock('stale',()=>success(png));cases++;
 for(const mode of ['growth','utf8','json','catalog']){const{id,q}=next();await manifestMock(mode,async()=>{await assert.rejects(()=>stage(root,png.id,'primary',id,noFetch),mode==='growth'?/excede|limite/:undefined);});assert.equal(unexpected,0);assert.deepEqual(fs.readdirSync(q.directory),[]);cases++;}
 const {resolveRepositoryBoundary,assertRepositoryTarget}=require(path.join(root,'.ia.rules/core/runtime/scripts/repository-boundary.js')),readerBoundary=resolveRepositoryBoundary(root);
 const fixtureDir=assertRepositoryTarget(readerBoundary,path.join(root,'.ia.rules/cache/FT-110/U9A/reader-fixtures',randomBytes(16).toString('hex')));fs.mkdirSync(fixtureDir,{recursive:true});
 const fixturePath=assertRepositoryTarget(readerBoundary,path.join(fixtureDir,'sample.bin')),expected=new Uint8Array([1,2,3,4]);fs.writeFileSync(fixturePath,expected,{flag:'wx'});
 const first=readBounded(root,fixturePath,4);assert.deepEqual(new Uint8Array(first),expected);first[0]^=255;assert.deepEqual(new Uint8Array(fs.readFileSync(fixturePath)),expected);cases++;
 const second=readBounded(root,path.relative(root,fixturePath),4);assert.deepEqual(new Uint8Array(second),expected);assert.notEqual(first,second);assert.equal(first[0],254);second[0]=222;assert.equal(first[0],254);cases++;
 assert.throws(()=>readBounded(root,fixturePath,3));cases++;
 for(const limit of [0,-1,0.5,NaN,Infinity,settings.maxBytes+1]){assert.throws(()=>readBounded(root,fixturePath,limit));cases++;}
 assert.throws(()=>readBounded(root,path.join(root,'..','outside-reader-fixture'),4));cases++;
 assert.throws(()=>readBounded(root,fixtureDir,4));cases++;
 assert.throws(()=>readBounded(root,'',4));cases++;

 assert.equal(network,0);assert.equal(cases,26);console.log('DONATION_ASSET_ATTEMPT_HANDSHAKE_AND_BOUNDED_READER_OK cases='+cases+' network=0');
}finally{clearTimeout(watchdog);globalThis.fetch=previousFetch;}
