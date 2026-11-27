// JeanCarloEM — MPL-2.0. Expectativas do protocolo/producer real e catálogo, sem rede ou acesso à implementação do verificador.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),originalFetch=globalThis.fetch;let network=0,cases=0;
globalThis.fetch=()=>{network++;throw Error('NETWORK_FORBIDDEN');};
const watchdog=setTimeout(()=>{console.error('REPORT_VERIFICATION_TEST_HUNG');process.exit(1);},20000);
try{
 const {verifyDonationAssetAttempt:assess}=await import(pathToFileURL(path.join(root,'assets/jcem/js/donations-asset-attempt-verification.js')));
 const {stageDonationAssetAttempt:stage}=require(path.join(root,'scripts/donations-asset-attempt.cjs')),{reserveDonationAssetQuarantine:reserve}=require(path.join(root,'scripts/donations-asset-quarantine.cjs'));
 const assets=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets,fixtures=[];
 for(const ext of ['.png','.svg']){const asset=assets.find(a=>a.path.endsWith(ext));assert.ok(asset);const id=randomBytes(16).toString('hex'),q=reserve(root,id),bytes=fs.readFileSync(path.join(root,asset.path.slice(1))),mime=ext==='.png'?'image/png':'image/svg+xml';const produced=await stage(root,asset.id,'primary',id,async()=>new Response(bytes,{headers:{'content-type':mime}}));assert.equal(produced.exitCode,0);const report=JSON.parse(fs.readFileSync(q.reportPath,'utf8')),body=new Uint8Array(fs.readFileSync(q.bytesPath));assert.equal(Object.keys(report).length,9);assert.equal(report.schema,'donation-asset-attempt/v1');assert.equal(report.sha256,asset.sha256);fixtures.push({asset,id,report,body});}
 const base=fixtures[0];
 async function check(report,body,kind,reason,source='primary',id=base.id,max=base.body.length,asset=base.asset){const before=JSON.stringify(report),beforeBytes=body instanceof Uint8Array?Buffer.from(body):null,result=await assess(asset,source,id,report,body,max);assert.equal(result.kind,kind);if(reason!==undefined)assert.equal(result.reason,reason);if(kind==='invalid')assert.ok(['limit','shape','identity','rejection','content'].includes(result.reason));assert.equal(JSON.stringify(report),before);if(beforeBytes)assert.deepEqual(Buffer.from(body),beforeBytes);cases++;}
 for(const f of fixtures)await check(f.report,f.body,'verified',undefined,'primary',f.id,f.body.length,f.asset);
 for(const max of [0,-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'10000'])await check(base.report,base.body,'invalid','limit','primary',base.id,max);
 for(const report of [undefined,null,[],{}, {...base.report,body:null}])await check(report,base.body,'invalid','shape');
 for(const field of Object.keys(base.report)){const report={...base.report};delete report[field];await check(report,base.body,'invalid','shape');}
 const rest={...base.report};delete rest.assetId;await check(Object.assign(Object.create({assetId:base.asset.id}),rest,{extra:true}),base.body,'invalid','shape');
 const hidden={...rest,extra:true};Object.defineProperty(hidden,'assetId',{value:base.asset.id,enumerable:false});await check(hidden,base.body,'invalid','shape');
 const badId=(base.id[0]==='0'?'1':'0')+base.id.slice(1),badSha=(base.report.sha256[0]==='0'?'1':'0')+base.report.sha256.slice(1);
 for(const patch of [{schema:'donation-asset-attempt/v2'},{assetId:base.asset.id+'-other'},{sourceId:'jsdelivr'},{attemptId:badId}])await check({...base.report,...patch},base.body,'invalid','identity');
 await check({...base.report,sourceId:'other'},base.body,'invalid','identity','other');await check({...base.report,attemptId:'A'.repeat(32)},base.body,'invalid','identity','primary','A'.repeat(32));
 await check({...base.report,outcome:'COMPLETED'},base.body,'invalid','shape');const oldWire={...base.report,status:'verified'};delete oldWire.outcome;await check(oldWire,base.body,'invalid','shape');
 const rejected={...base.report,outcome:'rejected',sha256:null,contentType:null,byteLength:0,reason:'fetch:network'};
 for(const reason of ['fetch:network','fetch:timeout','fetch:size','verify:http_status','verify:size','verify:mime','verify:signature','verify:hash'])await check({...rejected,reason},null,'rejected');
 for(const reason of ['fetch:source','fetch:invalid_options','verify:invalid_limit','verify:invalid_body','verify:unsupported_extension','other'])await check({...rejected,reason},null,'invalid','rejection');
 await check(rejected,new Uint8Array(),'invalid','rejection');for(const patch of [{sha256:base.report.sha256},{contentType:'image/png'},{byteLength:'0'},{reason:null}])await check({...rejected,...patch},null,'invalid','rejection');
 for(const patch of [{reason:'unexpected'},{sha256:null},{contentType:null},{byteLength:String(base.body.length)},{byteLength:base.body.length+1},{sha256:badSha},{contentType:' IMAGE/PNG ; charset=utf-8'},{contentType:'text/html'}])await check({...base.report,...patch},base.body,'invalid');
 await check(base.report,null,'invalid');await check(base.report,new Uint8Array(),'invalid');const altered=Uint8Array.from(base.body);altered[altered.length-1]^=1;await check(base.report,altered,'invalid','content');await check(base.report,base.body,'invalid','content','primary',base.id,base.body.length-1);
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');assert.ok(descriptor?.configurable);const realCrypto=globalThis.crypto,mutable={...base.report};
 try{Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest:async(...args)=>{const result=await realCrypto.subtle.digest(...args);mutable.sha256=badSha;mutable.byteLength=0;return result;}}}});assert.deepEqual(await assess(base.asset,'primary',base.id,mutable,base.body,base.body.length),{kind:'verified'});assert.equal(mutable.sha256,badSha);cases++;}finally{Object.defineProperty(globalThis,'crypto',descriptor);}
 try{Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest:async()=>{throw Error('REPORT_DIGEST_FAILURE');}}}});await assert.rejects(()=>assess(base.asset,'primary',base.id,base.report,base.body,base.body.length),/REPORT_DIGEST_FAILURE/);cases++;}finally{Object.defineProperty(globalThis,'crypto',descriptor);}
 assert.equal(network,0);console.log('DONATION_ASSET_ATTEMPT_VERIFICATION_CANONICAL_WIRE_AND_NEGATIVES_OK cases='+cases+' network=0');
}finally{clearTimeout(watchdog);globalThis.fetch=originalFetch;}
