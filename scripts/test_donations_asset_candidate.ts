// JeanCarloEM — MPL-2.0. Integração offline; Node24+, Node22.21 --experimental-strip-types.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),previousFetch=globalThis.fetch;
let network=0,passed=0;
globalThis.fetch=()=>{network++;throw Error('NETWORK_FORBIDDEN');};
const watchdog=setTimeout(()=>{console.error('CANDIDATE_TEST_HUNG');process.exit(1);},10000);
try{
 const {fetchVerifiedDonationAsset:fetchCandidate}=await import(pathToFileURL(path.join(root,'assets/jcem/js/donations-asset-candidate.js')));
 const catalog=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets;
 const snapshot=JSON.stringify(catalog),options=Object.freeze({maxBytes:1048576,timeoutMs:300});
 for(const extension of ['.png','.svg']){
  const asset=catalog.find(item=>item.path.endsWith(extension));assert.ok(asset);
  const bytes=new Uint8Array(fs.readFileSync(path.join(root,asset.path.slice(1)))),mime=extension==='.png'?'image/png':'image/svg+xml';
  const result=await fetchCandidate(Object.freeze({...asset}),'primary',options,async()=>new Response(bytes,{headers:{'content-type':mime}}));
  assert.equal(result.ok,true);assert.equal(result.sha256,asset.sha256);assert.equal(result.contentType,mime);assert.equal(result.byteLength,bytes.length);assert.deepEqual(result.body,bytes);assert.notEqual(result.body,bytes);passed++;
 }
 const asset=catalog.find(item=>item.path.endsWith('.png')),bytes=new Uint8Array(fs.readFileSync(path.join(root,asset.path.slice(1))));
 const request=fetcher=>fetchCandidate(asset,'primary',options,fetcher);
 assert.deepEqual(await request(async()=>{throw Error('offline');}),{ok:false,stage:'fetch',reason:'network'});passed++;
 assert.deepEqual(await fetchCandidate(asset,'primary',{...options,maxBytes:0},()=>{throw Error('UNEXPECTED_FETCH');}),{ok:false,stage:'fetch',reason:'invalid_options'});passed++;
 assert.deepEqual(await request(async()=>new Response(null,{status:404})),{ok:false,stage:'verify',reason:'http_status'});passed++;
 const altered=Uint8Array.from(bytes);altered[altered.length-1]^=1;
 assert.deepEqual(await request(async()=>new Response(altered,{headers:{'content-type':'image/png'}})),{ok:false,stage:'verify',reason:'hash'});passed++;
 await assert.rejects(()=>fetchCandidate({...asset,sha256:'invalid'},'primary',options,()=>{throw Error('UNEXPECTED_FETCH');}));passed++;
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');assert.ok(descriptor?.configurable);
 try{
  Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest:async()=>{throw Error('CANDIDATE_DIGEST_FAILURE');}}}});
  await assert.rejects(()=>request(async()=>new Response(bytes,{headers:{'content-type':'image/png'}})),/CANDIDATE_DIGEST_FAILURE/);passed++;
 }finally{Object.defineProperty(globalThis,'crypto',descriptor);}
 assert.equal(JSON.stringify(catalog),snapshot);assert.equal(network,0);assert.equal(passed,8);
 console.log('DONATION_ASSET_CANDIDATE_INTEGRATION_OK cases='+passed+' network=0');
}finally{clearTimeout(watchdog);globalThis.fetch=previousFetch;}
