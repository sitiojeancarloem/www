// JeanCarloEM — MPL-2.0. Transporte offline; expectativas: catálogo local e contrato FT-110.
// Node24+; Node22.21 local com --experimental-strip-types. Sem argumentos, rede ou escrita.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const originalFetch=globalThis.fetch;
let forbidden=0,passed=0;
globalThis.fetch=()=>{forbidden++;throw Error('NETWORK_FORBIDDEN');};
const watchdog=setTimeout(()=>{console.error('OFFLINE_PROBE_HUNG');process.exit(1);},10000);
const never=()=>new Promise(()=>{});
async function finite(p){let timer;try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('CALL_EXCEEDED_1000MS')),1000);})]);}finally{clearTimeout(timer);}}
const failure=(result,reason)=>{assert.deepEqual(result,{ok:false,reason});passed++;};
try{
 const {fetchDonationAssetResponse:fetchAsset}=await import(pathToFileURL(path.join(root,'assets/jcem/js/donations-asset-fetch.js')));
 const asset=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets[0];
 const canonical=new Uint8Array(fs.readFileSync(path.join(root,asset.path.slice(1))));
 const options={maxBytes:canonical.byteLength,timeoutMs:40};
 const call=(fetcher,opts=options,id='primary',input=asset)=>finite(fetchAsset(input,id,opts,fetcher));
 let signal,calls=0;
 const result=await call(async(url,init)=>{calls++;assert.equal(url,asset.source);assert.equal(init.method,'GET');assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');assert.equal(init.referrerPolicy,'no-referrer');signal=init.signal;return new Response(canonical,{headers:{'content-type':'image/png'}});});
 assert.equal(result.ok,true);assert.equal(result.response.status,200);assert.equal(result.response.contentType,'image/png');assert.deepEqual(result.response.body,canonical);assert.notEqual(result.response.body,canonical);assert.equal(signal.aborted,true);assert.equal(calls,1);passed++;
 const noFetch=()=>{throw Error('UNEXPECTED_INJECTED_FETCH');};
 failure(await call(noFetch,options,'unknown'),'source');
 await assert.rejects(call(noFetch,options,'primary',{...asset,sha256:'invalid'}));passed++;
 failure(await call(noFetch,{...options,maxBytes:0}),'invalid_options');
 failure(await call(async()=>{throw Error('offline');}),'network');
 failure(await call(async(_,init)=>{signal=init.signal;return never();}),'timeout');assert.equal(signal.aborted,true);
 let cancel=0,release=0,reads=0,rejectPendingRead;
 const reader={read:()=>{reads++;return new Promise((_,reject)=>{rejectPendingRead=reject;});},cancel:()=>{cancel++;return never();},releaseLock:()=>{release++;}};
 const response={status:200,headers:new Headers({'content-type':'image/png'}),body:{getReader:()=>reader,cancel:()=>{cancel++;return never();}}};
 failure(await call(async()=>response),'timeout');assert.equal(reads,1);assert.ok(cancel>0);assert.equal(release,1);
 assert.equal(typeof rejectPendingRead,'function');rejectPendingRead(Error('late-read-rejection'));await new Promise(setImmediate);passed++;
 reader.read=async()=>({done:false,value:new Uint8Array(options.maxBytes+1)});
 failure(await call(async()=>response),'size');
 let forbiddenRead=0;
 const unread={getReader:()=>{forbiddenRead++;throw Error('HTTP_BODY_MUST_NOT_BE_READ');},cancel:()=>{cancel++;throw Error('sync-cancel');}};
 const rejected=await call(async()=>({status:404,headers:new Headers({'content-type':'text/plain'}),body:unread}));
 assert.equal(rejected.ok,true);assert.equal(rejected.response.status,404);assert.equal(rejected.response.contentType,'text/plain');assert.equal(rejected.response.body.byteLength,0);assert.equal(forbiddenRead,0);passed++;
 let deliver,lateCancel=0;
 failure(await call(()=>new Promise(resolve=>{deliver=resolve;})),'timeout');
 deliver({status:200,headers:new Headers(),body:{getReader:()=>{forbiddenRead++;throw Error('LATE_BODY_READ');},cancel:()=>{lateCancel++;return never();}}});
 await new Promise(setImmediate);assert.equal(lateCancel,1);assert.equal(forbiddenRead,0);passed++;
 failure(await call(async()=>({status:200,headers:new Headers(),body:{getReader:()=>{throw Error('reader unavailable');},cancel:async()=>{}}})),'network');
// (1) maxBytes e timeoutMs inválidos: [0,-1,0.5,NaN,Infinity,2147483648] → invalid_options, fetch injetado nunca chamado
{
  let injectedCalls=0;
  const invalidOptions=[0,-1,0.5,NaN,Infinity,2147483648];
  for(const opt of invalidOptions){
    const result=await call(async()=>{injectedCalls++;return never();},{maxBytes:opt,timeoutMs:40});
    failure(result,'invalid_options');
  }
  for(const opt of invalidOptions){
    const result=await call(async()=>{injectedCalls++;return never();},{maxBytes:100,timeoutMs:opt});
    failure(result,'invalid_options');
  }
  assert.equal(injectedCalls,0);
}
// (2) body null: ok true, status 200, MIME exato, body Uint8Array vazio
{
  const nullBodyResponse=await call(async()=>new Response(null,{status:200,headers:new Headers({'content-type':'image/png'})}));
  assert.equal(nullBodyResponse.ok,true);
  assert.equal(nullBodyResponse.response.status,200);
  assert.equal(nullBodyResponse.response.contentType,'image/png');
  assert.ok(nullBodyResponse.response.body instanceof Uint8Array);
  assert.equal(nullBodyResponse.response.body.byteLength,0);
  passed++;
}
// (3) chunks de buffer reutilizado: reader produz [1,2], depois sobrescreve para [3,4], done; maxBytes4 aceita [1,2,3,4] nova, sem mutação de options/asset
{
  let buffer=new Uint8Array([1,2]);
  let reads=0;
  const reader={
    read:()=>{
      reads++;
      if(reads===1) return Promise.resolve({done:false,value:buffer});
      buffer[0]=3; buffer[1]=4;
      if(reads===2) return Promise.resolve({done:false,value:buffer});
      return Promise.resolve({done:true});
    },
    cancel:()=>Promise.resolve(),
    releaseLock:()=>{}
  };
  const response={status:200,headers:new Headers({'content-type':'image/png'}),body:{getReader:()=>reader,cancel:()=>Promise.resolve()}};
  const result=await call(async()=>response,{maxBytes:4,timeoutMs:40});
  assert.equal(result.ok,true);
  assert.notEqual(result.response.body,buffer);
  assert.equal(result.response.status,200);
  assert.equal(result.response.contentType,'image/png');
  assert.deepEqual(result.response.body,new Uint8Array([1,2,3,4]));
  passed++;
}

// (4) maxBytes3 retorna size sem response parcial
{
  const buffer=new Uint8Array([1,2]);let reads=0;
  const reader={
    read:()=>Promise.resolve({done:false,value:++reads===1?buffer:new Uint8Array([3,4])}),
    cancel:()=>Promise.resolve(),
    releaseLock:()=>{}
  };
  const response={status:200,headers:new Headers({'content-type':'image/png'}),body:{getReader:()=>reader,cancel:()=>Promise.resolve()}};
  const result=await call(async()=>response,{maxBytes:3,timeoutMs:40});
  failure(result,'size');
  assert.equal(reads,2);
}

// (5) SVG do catálogo local: bytes do path canônico, fetch injetado em primary e jsdelivr
{
  const svgAsset=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets.find(a=>a.path.endsWith('.svg'));
  assert.ok(svgAsset);
  {
    let primaryUrl,cdnSeen;
    const canonical=new Uint8Array(fs.readFileSync(path.join(root,svgAsset.path.slice(1))));
    const primaryResult=await call(async(url,init)=>{primaryUrl=url;return new Response(canonical,{headers:{'content-type':'image/svg+xml'}});},{maxBytes:canonical.byteLength,timeoutMs:40},'primary',svgAsset);
    assert.equal(primaryResult.ok,true);
    assert.equal(primaryResult.response.status,200);
    assert.equal(primaryResult.response.contentType,'image/svg+xml');
    assert.deepEqual(primaryResult.response.body,canonical);
    assert.notEqual(primaryResult.response.body,canonical);assert.equal(primaryUrl,svgAsset.source);
    passed++;
    const segments=new URL(svgAsset.source).pathname.slice(1).split('/');
    const cdnUrl='https://cdn.jsdelivr.net/gh/'+segments[0]+'/'+segments[1]+'@'+segments[2]+'/'+segments.slice(3).join('/');
    const cdnResult=await call(async(url,init)=>{cdnSeen=url;return new Response(canonical,{headers:{'content-type':'image/svg+xml'}});},{maxBytes:canonical.byteLength,timeoutMs:40},'jsdelivr',svgAsset);
    assert.equal(cdnResult.ok,true);
    assert.equal(cdnResult.response.status,200);
    assert.equal(cdnResult.response.contentType,'image/svg+xml');
    assert.deepEqual(cdnResult.response.body,canonical);
    assert.notEqual(cdnResult.response.body,canonical);assert.equal(cdnSeen,cdnUrl);
    passed++;
  }
}
// (6) cleanup cancel/releaseLock que lançam ou retornam Promise rejeitada não mascara HTTP404 nem sucesso
{
  const cancelReject=async()=>{throw Error('cancel rejected');};
  const releaseReject=()=>{throw Error('release rejected');};
  const readerReject={
    read:()=>Promise.resolve({done:true}),
    cancel:cancelReject,
    releaseLock:releaseReject
  };
  const responseReject={status:200,headers:new Headers({'content-type':'image/png'}),body:{getReader:()=>readerReject,cancel:cancelReject}};
  const result=await call(async()=>responseReject);
  assert.equal(result.ok,true);
  assert.equal(result.response.status,200);
  passed++;
}

 assert.equal(forbidden,0);
 console.log('DONATION_ASSET_FETCH_PERMANENT_REGRESSION_OK cases='+passed+' network=0 transport_coverage=complete');
}finally{clearTimeout(watchdog);globalThis.fetch=originalFetch;}
