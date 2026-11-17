import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {FileCatalog} from '../server/file-catalog.mjs';
import {makeConfig} from '../server/config.mjs';
import {createApp} from '../server/app.mjs';
import {createObserver} from '../server/observer.mjs';
import {demoProviders} from '../server/providers.mjs';
import {FileUniverse,validateUniverse,virtualWindow,createUniverseLoader} from '../public/file-universe.mjs';
import {fileGalaxyGeometry,galaxyPosition} from '../public/file-galaxy.mjs';
import {beginFlight,sampleFlight} from '../public/camera-flight.mjs';
const now=1792408800000;
function catalog(count=1357){return new FileCatalog({version:1,label:'Simulated archive',source:'local-metadata',generatedAt:now,entries:[{path:'Archive',kind:'directory',size:0,createdAt:null,modifiedAt:now},...Array.from({length:count},(_,i)=>({path:'Archive/item-'+String(i).padStart(7,'0')+'.bin',kind:'file',size:i,createdAt:null,modifiedAt:now}))]}).full();}

test('complete catalogue includes every entry beyond old page and preview limits in one response',()=>{
 const c=catalog(65001);assert.equal(c.version,2);assert.equal(c.items.length,65002);assert.equal(c.total,65002);assert.equal(c.summary.count,65001);assert.equal(c.nextOffset,null);assert.equal(c.items.at(-1).path,'Archive/item-0065000.bin');assert.equal(validateUniverse(c),c);
});

test('universe search, individual focus and folder scopes retain the entire file population',()=>{
 const u=new FileUniverse(catalog(65001));assert.equal(u.scope('').length,65003);assert.equal(u.scope('Archive').filter(n=>n.kind==='file').length,65001);assert.equal(u.search('0065000')[0].filePath,'Archive/item-0065000.bin');assert.equal(u.fileIndex.get(u.files.at(-1).id),65000);assert.equal(u.at(-1).id,u.files.at(-1).id);assert.equal(u.at(65001).id,u.files[0].id);assert.throws(()=>u.scope('../outside'));
});

test('250000 individual file stars are allocated together and survive decorative quality reduction',()=>{
 const count=250000,nodes=[{id:'atlas:',kind:'atlas',label:'Test',status:'online'},...Array.from({length:count},(_,i)=>({id:'file:Archive/file-'+i,kind:'file',status:'online',size:i}))];
 const start=performance.now(),g=fileGalaxyGeometry(nodes,{count:300,palette:'mono'});assert.equal(g.files.length,count);assert.equal(g.stars.length,count*9);assert.equal(g.fileIDs.size,count);assert.equal(g.fileIDs.get(nodes.at(-1).id),count);assert.equal(g.lines.length,0);
 for(let i=0;i<g.stars.length;i++){assert.ok(Number.isFinite(g.stars[i]));if(i%9===3){assert.equal(g.stars[i],g.stars[i+1]);assert.equal(g.stars[i+1],g.stars[i+2]);}}
 assert.ok(performance.now()-start<20000,'large geometry should remain bounded');
});

test('file star coordinates stay stable across insertion, order, scope and repeated builds',()=>{
 const a={id:'file:Archive/test.bin',kind:'file',status:'online'},root={id:'atlas:',kind:'atlas'};const one=fileGalaxyGeometry([root,a],{count:5}),more=fileGalaxyGeometry([root,{...a,id:'file:new.bin'},a],{count:10});const p=one.byID.get(a.id),q=more.byID.get(a.id);assert.deepEqual([p.x,p.y,p.z],[q.x,q.y,q.z]);assert.deepEqual(galaxyPosition(a.id),galaxyPosition(a.id));assert.ok(Math.hypot(p.x,p.y)<=250);
});

test('continuous list reaches first, middle and final file at one million entries without oversized browser scroll areas',()=>{
 for(const total of [0,1,1357,250000,1000000]){const first=virtualWindow(total,0,400),last=virtualWindow(total,Infinity,400);assert.equal(first.start,0);assert.equal(last.end,total);assert.ok(last.height<=16000000);assert.ok(last.end-last.start<=18);if(total){assert.ok(last.start<total);assert.ok(last.offset<=last.height);}}
 const middle=virtualWindow(1000000,8000000,400);assert.ok(middle.start>499000&&middle.start<501000);assert.ok(middle.scale>1);
});

test('whole-catalogue loader coalesces requests, rejects malformed data and ignores responses after stop',async()=>{
 let resolve,calls=0,seen=0,failures=0;const loader=createUniverseLoader(()=>{calls++;return new Promise(r=>resolve=r);},{success:()=>seen++,failure:()=>failures++});const a=loader.request(),b=loader.request();assert.equal(a,b);assert.equal(calls,1);loader.stop();resolve(catalog());await a;assert.equal(seen,0);
 const c=loader.request();resolve(catalog());await c;assert.equal(seen,1);const bad=loader.request();resolve({...catalog(),total:1});await bad;assert.equal(failures,1);assert.equal(seen,1);
});

test('complete file response is independent of a pending network provider and can update after inventory change',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'universe-independent-'));let time=now;try{await fs.writeFile(path.join(root,'first.txt'),'1');const observer=createObserver({observerFilesRoot:await fs.realpath(root)},{observerNetwork:()=>new Promise(()=>{})},{now:()=>time});const a=await observer.fullCatalog();assert.equal(a.items.length,1);await fs.writeFile(path.join(root,'second.txt'),'2');time+=60001;const b=await observer.fullCatalog();assert.equal(b.items.length,2);assert.notEqual(a.revision,b.revision);}finally{await fs.rm(root,{recursive:true,force:true});}
});

test('explicit Home opt-in works on a synthetic Home while default scanner still blocks it and never reads private Home',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'synthetic-home-'));try{await fs.writeFile(path.join(root,'one.txt'),'fixture');const home=await fs.realpath(root),module=new URL('../server/observer-files.mjs',import.meta.url).href;const source=`import assert from 'node:assert/strict';import {scanFiles} from ${JSON.stringify(module)};await assert.rejects(scanFiles(${JSON.stringify(home)}));const c=await scanFiles(${JSON.stringify(home)},{allowHome:true});assert.equal(c.entries.length,1);`;
 await promisify(execFile)(process.execPath,['--input-type=module','-e',source],{env:{...process.env,HOME:home}});
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('complete catalogue HTTP route has no paging, is read-only, protects paths and remains same-origin',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'universe-http-')),c=makeConfig({},root,true),server=createApp(c,demoProviders(),{automatic:false});try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const host='127.0.0.1:'+server.address().port;c.hosts.push(host);const base='http://'+host;
 const response=await fetch(base+'/api/observer/files/catalog'),data=validateUniverse(await response.json());assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(data.summary.count,15);assert.equal(data.items.length,31);assert.equal(data.demo,true);assert.doesNotMatch(JSON.stringify(data),/csrf|observerFilesRoot|\/private\/tmp/);
 assert.equal((await fetch(base+'/api/observer/files/catalog?offset=1')).status,400);assert.equal((await fetch(base+'/api/observer/files/catalog',{headers:{origin:'https://outside.example'}})).status,403);assert.equal((await fetch(base+'/api/observer/files/catalog',{method:'POST'})).status,404);assert.equal((await fetch(base+'/server/file-catalog.mjs')).status,404);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});}
});


test('cinematic flight approaches a real file, dwells nearby and travels toward the next without teleporting',()=>{
 const node={id:'file:one',x:130,y:-50,z:4},next={id:'file:two',x:-175,y:90,z:-3},eye=[180,200,790],target=[0,0,0],plan=beginFlight({node,next,eye,target,time:10,duration:18});
 const start=sampleFlight(plan,10);assert.deepEqual(start.eye,eye);assert.deepEqual(start.target,target);assert.equal(start.phase,'arrival');const reading=sampleFlight(plan,19);assert.equal(reading.phase,'reading');assert.ok(Math.hypot(...reading.eye.map((v,i)=>v-[node.x,node.y,node.z][i]))<130);assert.equal(sampleFlight(plan,27).phase,'departure');
 const end=sampleFlight(plan,28),following=beginFlight({node:next,next:node,eye:end.eye,target:end.target,time:28});assert.deepEqual(sampleFlight(following,28).eye,end.eye);assert.deepEqual(sampleFlight(following,28).target,end.target);
});

test('flight phase boundaries are continuous and a single-file or mobile path remains finite',()=>{
 const node={id:'file:solo',x:0,y:0,z:0},plan=beginFlight({node,eye:[0,0,800],target:[0,0,0],duration:18});
 for(const phase of [.32,.76]){const a=sampleFlight(plan,18*phase-1e-6),b=sampleFlight(plan,18*phase+1e-6);assert.ok(Math.hypot(...a.eye.map((v,i)=>v-b.eye[i]))<.001);assert.ok(Math.hypot(...a.target.map((v,i)=>v-b.target[i]))<.001);}
 for(const width of [320,390,768,1920])for(const time of [0,3,8,14,18]){const p=sampleFlight(plan,time,width,.5);assert.ok([...p.eye,...p.target].every(Number.isFinite));assert.ok(p.eye[2]>0);}
});

test('automatic transfers preserve position AND nonzero velocity across a file switch',()=>{
 const a={id:'a',x:130,y:-50,z:4},b={id:'b',x:-175,y:90,z:-3},c={id:'c',x:40,y:90,z:6};
 for(const duration of [12,18])for(const width of [320,768,1920])for(const zoom of [.5,1,2.5]){
  const first=beginFlight({node:a,next:b,eye:[180,200,790],target:[0,0,0],time:3,duration}),endAt=3+duration,end=sampleFlight(first,endAt,width,zoom),following=beginFlight({node:b,next:c,eye:end.eye,target:end.target,time:endAt+.12,duration,previous:first});
  assert.equal(following.startedAt,endAt,'late UI frames must not create a new wait');
  assert.equal(following.incoming.id,a.id);
  const start=sampleFlight(following,endAt,width,zoom),before=sampleFlight(first,endAt-.00001,width,zoom),after=sampleFlight(following,endAt+.00001,width,zoom);
  for(const key of ['eye','target']){
   assert.ok(Math.hypot(...end[key].map((v,i)=>v-start[key][i]))<1e-9);
   const incoming=end[key].map((v,i)=>(v-before[key][i])/.00001),outgoing=after[key].map((v,i)=>(v-start[key][i])/.00001);
   assert.ok(Math.hypot(...incoming)>1,'no empty midpoint braking');
   assert.ok(Math.hypot(...incoming.map((v,i)=>v-outgoing[i]))<.005,'velocity remains continuous');
  }
 }
});

test('manual jumps start at the actual camera and never inherit an unrelated transfer',()=>{
 const a={id:'a',x:100,y:0,z:2},b={id:'b',x:-120,y:40,z:1},other={id:'other',x:25,y:70,z:0},eye=[30,25,70],target=[5,2,0],previous=beginFlight({node:a,next:b,eye,target});
 for(const node of [b,other]){const manual=beginFlight({node,eye,target,time:10,previous});assert.equal(manual.incoming,null);assert.deepEqual(sampleFlight(manual,10).eye,eye);}
});
