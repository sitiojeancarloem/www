// JeanCarloEM — MPL-2.0. CLI verificada em processos Node reais; fetch substituído antes do entrypoint.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url),cli=path.join(root,'scripts/donations-asset-attempt-cli.cjs');
const {resolveRepositoryBoundary,assertRepositoryTarget}=require(path.join(root,'.ia.rules/core/runtime/scripts/repository-boundary.js')),boundary=resolveRepositoryBoundary(root),safe=p=>assertRepositoryTarget(boundary,p);
const {reserveDonationAssetQuarantine:reserve}=require(path.join(root,'scripts/donations-asset-quarantine.cjs'));
const assets=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets,png=assets.find(a=>a.path.endsWith('.png')),svg=assets.find(a=>a.path.endsWith('.svg'));assert.ok(png&&svg);
const nextId=()=>randomBytes(16).toString('hex'),directory=path.join(root,'.ia.rules/cache/FT-110/U7C/cli-fixtures',nextId());fs.mkdirSync(safe(directory),{recursive:true});
const preload=path.join(directory,'offline.cjs'),isolated=path.join(directory,'donations-asset-attempt-cli.cjs'),receiptPath=path.join(directory,'process-receipts.json'),receipts=[];let cases=0;
const preloadCode=[
 "const fs=require('node:fs'),path=require('node:path');",
 "globalThis.fetch=async(url)=>{const mode=process.env.DONATIONS_CLI_TEST_MODE;",
 "if(mode==='network')throw Error('fixture-network');if(mode==='http')return new Response(null,{status:404});if(mode!=='ok')throw Error('NETWORK_FORBIDDEN');",
 "const root=process.env.DONATIONS_CLI_TEST_ROOT,asset=JSON.parse(fs.readFileSync(path.join(root,'_data/donations.json'),'utf8')).assets.find(a=>a.id===process.env.DONATIONS_CLI_TEST_ASSET);if(!asset)throw Error('UNKNOWN_FIXTURE_ASSET');",
 "const parts=new URL(asset.source).pathname.slice(1).split('/'),cdn='https://cdn.jsdelivr.net/gh/'+parts[0]+'/'+parts[1]+'@'+parts[2]+'/'+parts.slice(3).join('/');if(String(url)!==(process.env.DONATIONS_CLI_TEST_SOURCE==='jsdelivr'?cdn:asset.source))throw Error('UNEXPECTED_URL');",
 "return new Response(fs.readFileSync(path.join(root,asset.path.slice(1))),{headers:{'content-type':asset.path.endsWith('.png')?'image/png':'image/svg+xml'}});};"
].join('\n');
fs.writeFileSync(safe(preload),preloadCode,{flag:'wx'});fs.copyFileSync(cli,safe(isolated),fs.constants.COPYFILE_EXCL);fs.writeFileSync(safe(receiptPath),'[]\n',{flag:'wx'});
function node(args,mode='deny',asset=png,source='primary'){const result=spawnSync(process.execPath,['--unhandled-rejections=strict','--require',preload,...args],{cwd:root,encoding:'utf8',timeout:15000,maxBuffer:131072,windowsHide:true,env:{...process.env,DONATIONS_CLI_TEST_ROOT:root,DONATIONS_CLI_TEST_MODE:mode,DONATIONS_CLI_TEST_ASSET:asset.id,DONATIONS_CLI_TEST_SOURCE:source}});assert.equal(result.error,undefined);assert.equal(result.signal,null);assert.ok(Number.isInteger(result.pid)&&result.pid>0);receipts.push({pid:result.pid,status:result.status,stdoutBytes:Buffer.byteLength(result.stdout),stderrBytes:Buffer.byteLength(result.stderr)});fs.writeFileSync(safe(receiptPath),JSON.stringify(receipts)+'\n');return result;}
let result=node([isolated,'--help']);assert.equal(result.status,0);assert.match(result.stdout,/uso:/i);assert.match(result.stdout,/quarentena/);assert.equal(result.stderr,'');cases++;
result=node([isolated]);assert.equal(result.status,2);assert.match(result.stderr,/uso:/i);cases++;
result=node([isolated,root,png.id,'primary',nextId()]);assert.equal(result.status,3);assert.equal(result.stdout,'');assert.deepEqual(JSON.parse(result.stderr),{schema:'donation-asset-cli-error/v1',outcome:'blocked',code:'MODULE_NOT_FOUND'});assert.equal(result.stderr.includes(root),false);cases++;
for(const[asset,source]of [[png,'primary'],[svg,'jsdelivr']]){const id=nextId(),q=reserve(root,id);result=node([cli,root,asset.id,source,id],'ok',asset,source);assert.equal(result.status,0);const report=JSON.parse(result.stdout);assert.equal(report.outcome,'verified');assert.equal(report.assetId,asset.id);assert.equal(report.sourceId,source);assert.equal(report.attemptId,id);assert.equal(report.sha256,asset.sha256);assert.deepEqual(JSON.parse(fs.readFileSync(q.reportPath,'utf8')),report);assert.deepEqual(fs.readFileSync(q.bytesPath),fs.readFileSync(path.join(root,asset.path.slice(1))));cases++;}
for(const[mode,reason]of [['network','fetch:network'],['http','verify:http_status']]){const id=nextId(),q=reserve(root,id);result=node([cli,root,png.id,'primary',id],mode);assert.equal(result.status,1);const report=JSON.parse(result.stdout);assert.equal(report.outcome,'rejected');assert.equal(report.reason,reason);assert.equal(fs.existsSync(q.bytesPath),false);assert.deepEqual(JSON.parse(fs.readFileSync(q.reportPath,'utf8')),report);cases++;}
const id=nextId();for(const args of [['.',png.id,'primary',id],[root,png.id,'unknown',id],[root,'../escape','primary',id],[root,png.id,'primary','A'.repeat(32)],[root,png.id,'primary',id,'extra']]){result=node([cli,...args]);assert.equal(result.status,2);assert.match(result.stderr,/uso:/i);assert.equal(result.stdout,'');cases++;}
result=node(['--eval','const cli=require('+JSON.stringify(cli)+');if(typeof cli.runDonationAssetAttemptCli!=="function")throw Error("NO_EXPORT");process.stdout.write("IMPORTED");']);assert.equal(result.status,0);assert.equal(result.stdout,'IMPORTED');assert.equal(result.stderr,'');cases++;
assert.equal(cases,13);assert.equal(receipts.length,13);console.log('DONATION_ASSET_CLI_REAL_PROCESSES_AND_REPORTS_OK cases='+cases+' network=0 receipts='+path.relative(root,receiptPath));
