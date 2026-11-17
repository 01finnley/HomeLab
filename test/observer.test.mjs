import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {EventEmitter} from 'node:events';
import {rrdSeries,currentRate,networkReport,validateFlows,createObserver} from '../server/observer.mjs';
import {scanFiles,validateManifest,readJSON} from '../server/observer-files.mjs';
import {zeekReport} from '../server/observer-zeek.mjs';
import {makeConfig} from '../server/config.mjs';
import {realProviders,demoProviders} from '../server/providers.mjs';
import {createApp} from '../server/app.mjs';
import {observerState,fileStats,fileNodes,atlasLayout,signalNodes,chartPath,validateObserver} from '../public/observer-data.mjs';
import {sceneGeometry} from '../public/live-scene.mjs';
const now=1792408800000,sec=now/1000;
const rawRows=[{time:sec-180,netin:10,netout:20},{time:sec-120,netin:0,netout:0},{time:sec-60,netin:30,netout:60}];
test('RRD uses bytes/second, preserves real zero and rejects future, negative, missing and stale samples',()=>{
 const rows=rrdSeries([...rawRows,{time:sec-60,netin:30,netout:60},{time:sec+120,netin:100,netout:100},{time:sec-86400,netin:100,netout:100},{time:sec,netin:-1,netout:null}],now);
 assert.equal(rows.length,4);assert.equal(rows[1].rx,0);assert.equal(rows.at(-1).rx,null);assert.equal(currentRate(rows,now).rx,30);assert.equal(currentRate(rows,now+360000),null);
 const r=networkReport({resources:[{id:'node:pve',kind:'node',status:'online',rows:rawRows},{id:'guest:pve/qemu/100',kind:'qemu',status:'running',rows:rawRows}]},now);
 assert.equal(r.current.rx,30);assert.equal(r.summary.rxBytes,1200);assert.equal(r.summary.txBytes,2400);assert.equal(r.summary.coveredSeconds,120);assert.equal(r.resources.length,2);assert.equal(r.summary.peak,90);
});
test('aggregate only includes matching node intervals; missing or failed nodes never become zero traffic',()=>{
 const r=networkReport({resources:[{id:'node:a',kind:'node',status:'online',rows:rawRows},{id:'node:b',kind:'node',status:'online',rows:rawRows.slice(1).map(v=>({...v,netin:v.netin*2,netout:v.netout*2}))}]},now);
 assert.equal(r.rows[0].rx,null);assert.equal(r.current.rx,90);assert.equal(r.summary.coveredSeconds,60);assert.equal(r.summary.rxBytes,2700);
 const partial=networkReport({resources:[{kind:'node',status:'online',rows:rawRows},{kind:'node',status:'online',rows:[],error:'Not allowed'}]},now);assert.equal(partial.current,null);assert.equal(partial.summary.coveredSeconds,0);assert.ok(partial.rows.every(r=>r.rx===null));
 const gap=networkReport({resources:[{kind:'node',status:'online',rows:[rawRows[0],rawRows[2]]}]},now);assert.equal(gap.summary.coveredSeconds,0);assert.equal((chartPath(gap.rows,'rx').match(/M/g)||[]).length,2);
 const off=networkReport({resources:[{kind:'node',status:'offline',rows:rawRows}]},now);assert.equal(off.current,null);
});
test('metadata scanner never reads file contents, skips hidden/secret files and symlinks and caps traversal',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'observer-atlas-'));try{
  await fs.mkdir(path.join(root,'Archive'));await fs.writeFile(path.join(root,'Archive','report.csv'),'metadata-only-fixture');await fs.writeFile(path.join(root,'.env'),'SECRET_TEST_VALUE');await fs.writeFile(path.join(root,'password.txt'),'SECRET_TEST_VALUE');await fs.writeFile(path.join(root,'private.key'),'SECRET_TEST_VALUE');await fs.mkdir(path.join(root,'node_modules'));await fs.writeFile(path.join(root,'node_modules','code.js'),'ignored');await fs.symlink(path.join(root,'Archive'),path.join(root,'linked'));
  const result=await scanFiles(await fs.realpath(root),{now,label:'Local archive'});assert.deepEqual(result.entries.map(e=>e.path).sort(),['Archive','Archive/report.csv','node_modules','node_modules/code.js']);assert.equal(result.entries.find(e=>e.path==='Archive/report.csv').size,21);assert.doesNotMatch(JSON.stringify(result),/SECRET_TEST_VALUE|metadata-only-fixture|\/private\/tmp/);assert.equal(result.skipped,4);
  const capped=await scanFiles(await fs.realpath(root),{limit:1});assert.equal(capped.entries.length,1);assert.equal(capped.truncated,true);await assert.rejects(scanFiles(os.homedir()));await assert.rejects(scanFiles('/'));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('imported manifests reject traversal, duplicate paths, secret names, orphan children and oversize JSON',async()=>{
 const m={version:1,label:'VM 101',generatedAt:now,entries:[{path:'Archive',kind:'directory',size:0,modifiedAt:now},{path:'Archive/data.bin',kind:'file',size:25,modifiedAt:now}]};assert.equal(validateManifest(m).entries.length,2);
 for(const invalid of ['../secret','.env','Archive/.env','Archive/private.key','/etc/passwd','bad\\name','credentials.json'])assert.throws(()=>validateManifest({...m,entries:[{...m.entries[1],path:invalid}]}));
 assert.throws(()=>validateManifest({...m,entries:[m.entries[1]]}));assert.throws(()=>validateManifest({...m,entries:[...m.entries,m.entries[1]]}));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'observer-json-'));try{const file=path.join(dir,'big.json');await fs.writeFile(file,JSON.stringify(m));await assert.rejects(readJSON(file,20));assert.equal((await readJSON(file)).label,'VM 101');}finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('Zeek import uses logged endpoints/services and orig/resp bytes, deduplicates and expires connections',()=>{
 const log={ts:sec-20,uid:'fixture-1','id.orig_h':'10.0.10.101','id.resp_h':'10.0.10.112','id.resp_p':53,proto:'udp',service:'dns',orig_bytes:62,resp_bytes:141};
 const r=zeekReport([JSON.stringify(log),JSON.stringify(log),'malformed',JSON.stringify({...log,uid:'old',ts:sec-301}),JSON.stringify({...log,uid:'invalid',orig_bytes:undefined})],{now,scope:'Test sensor'});
 assert.equal(r.protocols.length,1);assert.equal(r.protocols[0].connections,1);assert.equal(r.protocols[0].bytes,203);assert.equal(r.flows[0].protocol,'DNS');assert.equal(r.flows[0].origBytes,62);assert.equal(r.malformed,1);assert.equal(validateFlows(r,now).stale,false);assert.equal(validateFlows(r,now+700000).stale,true);
 assert.throws(()=>validateFlows({...r,generatedAt:now+60000},now));assert.throws(()=>validateFlows({...r,protocols:[{bytes:-1}]},now));
 assert.equal(zeekReport(['null','[]'],{now}).malformed,2);
 const empty=zeekReport([JSON.stringify({...log,ts:sec-1000})],{now});assert.equal(empty.flows.length,0);assert.equal(empty.protocols.length,0);
});
test('observer cache coalesces concurrent requests; integrations fail separately and raw errors stay private',async()=>{
 let calls=0,time=now;const c={demo:false,observerFilesManifest:'/not-present/files.json'},p={observerNetwork:async()=>{calls++;await new Promise(r=>setImmediate(r));throw new Error('SYNTHETIC_SECRET_TEST_VALUE');}};
 const observer=createObserver(c,p,{now:()=>time});const [a,b]=await Promise.all([observer.snapshot(),observer.snapshot()]);assert.equal(calls,1);assert.equal(a,b);assert.equal(a.network.ok,false);assert.equal(a.files.ok,false);assert.equal(a.flows.disabled,true);assert.doesNotMatch(JSON.stringify(a),/SYNTHETIC_SECRET|not-present/);await observer.snapshot();assert.equal(calls,1);time+=60001;await observer.snapshot();assert.equal(calls,2);
 const demo=createObserver({demo:true},demoProviders(),{now:()=>now});const report=await demo.snapshot();assert.equal(report.demo,true);assert.equal(report.files.data.entries.length,31);assert.equal(report.flows.data.protocols.length,5);assert.equal(report.network.ok,true);assert.equal(validateObserver(report),report);
});
test('atlas hierarchy and layouts are deterministic, bounded and use real metadata sizes',()=>{
 const m={label:'VM data',entries:[{path:'Archive',kind:'directory',size:0},{path:'Archive/disk.qcow2',kind:'file',size:1234},{path:'empty.txt',kind:'file',size:0}]};
 const root=fileNodes(m);assert.equal(root.length,3);assert.equal(root[0].size,1234);assert.equal(root[1].size,1234);assert.equal(fileNodes(m,'Archive')[1].label,'disk.qcow2');assert.equal(fileStats(m.entries).bytes,1234);assert.equal(fileStats(m.entries).count,2);
 const many={label:'many',entries:Array.from({length:1200},(_,i)=>({path:'File-'+i,kind:'file',size:i}))};assert.equal(fileNodes(many).length,61);assert.deepEqual(atlasLayout(root),atlasLayout(root));
 for(const view of ['files','traffic']){const geometry=sceneGeometry(root,{view,count:1200});assert.ok([...geometry.points,...geometry.lines].every(Number.isFinite));}
 const report={generatedAt:now,network:{ok:true,data:{current:{time:now,rx:0,tx:0}}},files:{ok:true,data:{...m,generatedAt:now}},flows:{ok:false}};
 assert.equal(observerState(report,{now,power:'on'}).rate.rx,0);assert.equal(observerState(report,{now,power:'off'}).rate,null);assert.equal(observerState(report,{now,failed:true}).rate,null);assert.equal(observerState(report,{now:now+180001}).filesStale,true);
 const nodes=signalNodes({nodes:[{id:'server'}]},report.network.data,null);assert.equal(nodes[0].network.current.rx,0);
});
test('real observer provider performs only fixed GET requests, limits concurrency and handles missing audit rights',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'observer-api-'));try{
  const c=makeConfig({PVE_TOKEN_ID:'fixture@pve!observer',PVE_TOKEN_SECRET:'SYNTHETIC_TEST_VALUE'},root);let active=0,max=0;const paths=[];
  const request=(url,options,callback)=>{paths.push(url.pathname+url.search);assert.equal(options.method,'GET');assert.equal(options.rejectUnauthorized,true);const req=new EventEmitter();req.destroy=e=>req.emit('error',e);req.end=()=>{active++;max=Math.max(max,active);const res=new EventEmitter();res.setEncoding=()=>{};res.statusCode=url.pathname.includes('/qemu/102/')?403:200;callback(res);setTimeout(()=>{const data=url.pathname.endsWith('/cluster/resources')?[{type:'node',node:'pve',status:'online'},...Array.from({length:25},(_,i)=>({type:'qemu',node:'pve',vmid:100+i,status:'running',name:'VM '+(100+i)})),{type:'node',node:'../../etc',status:'online'}]:rawRows;res.emit('data',JSON.stringify({data}));active--;res.emit('end');req.emit('close');},2);};return req;};
  const report=await realProviders(c,{request}).observerNetwork();assert.ok(max<=3);assert.equal(report.resources.length,21);assert.equal(report.clipped,5);assert.ok(paths.every(p=>!p.includes('../')&&!p.includes('/status/')));assert.equal(report.resources.find(r=>r.vmid===102).rows.length,0);assert.match(report.resources.find(r=>r.vmid===102).error,/Rechte/);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('observer endpoint remains read-only, enforces LAN/Host/origin guards and does not expose optional paths',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'observer-http-')),c=makeConfig({},root,true),server=createApp(c,demoProviders(),{automatic:false});
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const host='127.0.0.1:'+server.address().port;c.hosts.push(host);const base='http://'+host;
 const res=await fetch(base+'/api/observer'),r=await res.json();assert.equal(res.status,200);assert.equal(r.files.ok,true);assert.equal(r.demo,true);assert.equal(res.headers.get('cache-control'),'no-store');assert.doesNotMatch(JSON.stringify(r),/csrf|TOKEN_SECRET|observerFilesRoot/);
 assert.equal((await fetch(base+'/api/observer',{headers:{Origin:'https://evil.test'}})).status,403);assert.equal((await fetch(base+'/api/observer',{method:'POST'})).status,404);assert.equal((await fetch(base+'/observer-files.mjs')).status,404);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});}
});

test('packaged collectors run from CLI and produce private, valid metadata and Zeek feeds',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'observer-cli-')),run=promisify(execFile),project=fileURLToPath(new URL('..',import.meta.url));try{
 const root=path.join(await fs.realpath(dir),'Archive');await fs.mkdir(root);await fs.writeFile(path.join(root,'report.csv'),'fixture');
 const output=path.join(dir,'inventory.json');await run(process.execPath,['scripts/observer-files.mjs','--root',root,'--output',output,'--label','Test VM'],{cwd:project});const manifest=validateManifest(await readJSON(output));assert.equal(manifest.entries[0].path,'report.csv');assert.equal((await fs.stat(output)).mode&0o077,0);
 const log=path.join(dir,'conn.log'),flow=path.join(dir,'flows.json');await fs.writeFile(log,JSON.stringify({ts:Date.now()/1000-5,duration:2,uid:'cli-fixture','id.orig_h':'10.0.10.110','id.resp_h':'10.0.10.100','id.resp_p':443,proto:'tcp',service:'ssl',orig_bytes:123,resp_bytes:456})+'\n');
 await run(process.execPath,['scripts/observer-zeek.mjs','--input',log,'--output',flow,'--scope','Fixture sensor'],{cwd:project});const report=validateFlows(await readJSON(flow));assert.equal(report.protocols[0].name,'SSL');assert.equal(report.protocols[0].bytes,579);assert.equal((await fs.stat(flow)).mode&0o077,0);
 await fs.writeFile(log,'#fields\tts\tproto\nnot-json\ttcp\n');await assert.rejects(run(process.execPath,['scripts/observer-zeek.mjs','--input',log,'--output',flow],{cwd:project}));assert.equal((await readJSON(flow)).protocols[0].bytes,579);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
