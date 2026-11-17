import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {scanFiles,validateManifest} from '../server/observer-files.mjs';
import {FileCatalog} from '../server/file-catalog.mjs';
import {createObserver} from '../server/observer.mjs';
import {makeConfig} from '../server/config.mjs';
import {createApp} from '../server/app.mjs';
import {demoProviders} from '../server/providers.mjs';
import {fileQuery,pageNodes,createPageLoader,validateFilePage} from '../public/atlas-data.mjs';
import {storyLayout,storyRows,calloutLayout,nextFileCursor} from '../public/story.mjs';
import {sceneGeometry} from '../public/live-scene.mjs';
const now=1792408800000;
const file=(p,size=0)=>({path:p,kind:'file',size,createdAt:null,modifiedAt:now});
const manifest=(entries)=>({version:1,label:'Test archive',source:'local-metadata',generatedAt:now,entries});
function large(){return manifest([{path:'Archive',kind:'directory',size:0,createdAt:null,modifiedAt:now},...Array.from({length:1357},(_,i)=>file('Archive/item-'+String(i).padStart(4,'0')+'.bin',i))]);}

test('recursive scan reaches deep nested files, includes ordinary data folders and records actual birthtime',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'recursive-atlas-'));try{
  const canonical=await fs.realpath(root),parts=['data','logs','vendor','node_modules',...Array.from({length:8},(_,i)=>'level-'+i)];
  const nested=path.join(root,...parts);await fs.mkdir(nested,{recursive:true});await fs.writeFile(path.join(nested,'deep.txt'),'deep');
  for(const name of ['.env','credentials.json','private.key'])await fs.writeFile(path.join(nested,name),'SYNTHETIC_SECRET');
  const m=await scanFiles(canonical);const entry=m.entries.find(e=>e.path.endsWith('/deep.txt'));assert.ok(entry);assert.equal(m.entries.length,parts.length+1);assert.equal(m.truncated,false);assert.equal(m.skipped,3);assert.doesNotMatch(JSON.stringify(m),/SYNTHETIC_SECRET|private\/tmp/);
  const stat=await fs.stat(path.join(nested,'deep.txt'));assert.equal(entry.createdAt,stat.birthtimeMs>0?stat.birthtimeMs:null);assert.equal(entry.modifiedAt,stat.mtimeMs);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('scanner exceeds old 1200-entry ceiling and reports configurable truncation and progress',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'large-atlas-'));try{
  await Promise.all(Array.from({length:1255},(_,i)=>fs.writeFile(path.join(root,'file-'+i+'.txt'),'')));
  const progress=[],full=await scanFiles(await fs.realpath(root),{onProgress:p=>progress.push(p)});assert.equal(full.entries.length,1255);assert.equal(full.truncated,false);assert.ok(progress.length>=5);
  const cap=await scanFiles(await fs.realpath(root),{limit:1201});assert.equal(cap.entries.length,1201);assert.equal(cap.truncated,true);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('catalog exposes every recursive file through stable pages and complete global search',()=>{
 const c=new FileCatalog(large()),seen=[];for(let offset=0;offset<c.files.length;offset+=80){const p=c.page({kind:'file',offset,limit:80,revision:c.revision});seen.push(...p.items.map(e=>e.path));assert.equal(p.total,1357);}
 assert.equal(new Set(seen).size,1357);assert.equal(seen.at(-1),'Archive/item-1356.bin');assert.equal(c.preview().entries.length,1200);assert.equal(c.preview().summary.count,1357);assert.equal(c.preview().previewOnly,true);
 const found=c.page({query:'1356',kind:'file'});assert.equal(found.total,1);assert.equal(found.items[0].path,seen.at(-1));
 const folder=c.page({recursive:'0'});assert.equal(folder.items.length,1);assert.equal(folder.items[0].fileCount,1357);assert.equal(folder.items[0].totalSize,1356*1357/2);
 const located=c.page({path:'Archive',recursive:'0',focus:seen.at(-1),limit:80});assert.equal(located.offset,1280);assert.ok(located.items.some(e=>e.path===seen.at(-1)));
 assert.equal(new FileCatalog({...large(),generatedAt:now+60000}).revision,c.revision);assert.equal(c.page({kind:'file',offset:2000,limit:80}).offset,1280);assert.equal(new FileCatalog(manifest([])).page({offset:2000}).offset,0);
});

test('catalog rejects unsafe queries, old revisions and arbitrary filesystem paths',()=>{
 const c=new FileCatalog(large());for(const params of [{path:'../outside'},{path:'/etc'},{focus:'../outside'},{limit:201},{offset:-1},{recursive:'yes'},{kind:'content'},{query:'x'.repeat(181)},{read:'file'}])assert.throws(()=>c.page(params),e=>e.status===400);
 assert.throws(()=>c.page({path:'not-scanned'}),e=>e.status===404);assert.throws(()=>c.page({revision:'old'}),e=>e.status===409);
});

test('old manifests remain compatible and missing creation time is never replaced by modification time',()=>{
 const m=validateManifest(manifest([file('old.bin'),{...file('created.bin'),createdAt:now-10000},{...file('unknown.bin'),createdAt:0}]));
 assert.equal(m.entries[0].createdAt,null);assert.equal(m.entries[1].createdAt,now-10000);assert.equal(m.entries[2].createdAt,null);
 const rows=storyRows({filePath:'old.bin',size:0,modifiedAt:now,createdAt:null});assert.equal(rows.find(r=>r[0]==='Erstellt')[1],'Von der Quelle nicht gemeldet');assert.equal(rows.find(r=>r[0]==='Geändert')[1],String(now));
});

test('file pages load independently of slow network statistics and concurrent scans coalesce',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'catalog-independent-'));try{
  await fs.writeFile(path.join(root,'one.txt'),'1');let networkCalls=0;const observer=createObserver({observerFilesRoot:await fs.realpath(root),observerFilesLimit:100000},{observerNetwork:()=>{networkCalls++;return new Promise(()=>{});}});
  const [a,b]=await Promise.all([observer.filesPage({kind:'file'}),observer.filesPage({kind:'file'})]);assert.equal(a.items[0].path,'one.txt');assert.equal(a.revision,b.revision);assert.equal(networkCalls,0);assert.equal(observer.fileProgress().scanning,false);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('file loader ignores stale responses, retries changed revisions and cannot update after stop',async()=>{
 const c=new FileCatalog(large()),page=c.page({kind:'file'}),pending=[],seen=[];
 const loader=createPageLoader(p=>new Promise(r=>pending.push(r)),{success:p=>seen.push(p.offset)});
 const a=loader.request({}),b=loader.request({});pending[1]({...page,offset:80});await b;pending[0](page);await a;assert.deepEqual(seen,[80]);
 const stopped=loader.request({});loader.stop();pending[2](page);await stopped;assert.deepEqual(seen,[80]);
 let calls=0;const retry=createPageLoader(async p=>{calls++;if(p.revision)throw Object.assign(new Error('changed'),{status:409});return page;});assert.equal((await retry.request({revision:'old'})).revision,c.revision);assert.equal(calls,2);
 assert.throws(()=>validateFilePage({...page,items:[{...page.items[0],createdAt:-1}]}));
 const q=new URL(fileQuery({view:'all',kind:'all',query:'nested'}),'http://localhost');assert.equal(q.searchParams.getAll('kind').length,1);assert.equal(q.searchParams.get('recursive'),'1');
});

test('galaxy story visits all file pages, wraps both directions and has finite responsive geometry',()=>{
 const c=new FileCatalog(large()),page=c.page({kind:'file',offset:80,limit:80});assert.deepEqual(nextFileCursor(page,79,1),{offset:160,index:0});assert.deepEqual(nextFileCursor(c.page({kind:'file'}),0,-1),{offset:1280,index:76});assert.deepEqual(nextFileCursor(c.page({kind:'file',offset:1280}),76,1),{offset:0,index:0});
 const nodes=pageNodes(page);assert.deepEqual(storyLayout(nodes),storyLayout(nodes));const geo=sceneGeometry(nodes,{presentation:'story',count:1200});assert.ok([...geo.points,...geo.lines].every(Number.isFinite));
 for(const [w,h] of [[320,740],[390,844],[768,1024],[844,390],[1920,1080]]){const l=calloutLayout({x:w*.3,y:h*.4},w,h);assert.ok(l.left>=0&&l.left+l.width<=w);assert.ok(l.top>=0&&l.top+230<h);assert.doesNotMatch(l.path,/NaN|Infinity/);}
 const tall=calloutLayout({x:100,y:260},320,740,290);assert.ok(tall.top+290<=740-96);
});

test('paged file HTTP endpoint is read-only, private and compatible with baseline LAN protections',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'catalog-http-')),c=makeConfig({},root,true),server=createApp(c,demoProviders(),{automatic:false});
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const host='127.0.0.1:'+server.address().port;c.hosts.push(host);const base='http://'+host;
  const res=await fetch(base+'/api/observer/files?kind=file&limit=2');assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');const p=validateFilePage(await res.json());assert.equal(p.items.length,2);assert.equal(p.total,15);assert.equal(p.demo,true);assert.doesNotMatch(JSON.stringify(p),/csrf|observerFilesRoot|\/private\/tmp/);
  assert.equal((await fetch(base+'/api/observer/files?path=..%2Fetc')).status,400);assert.equal((await fetch(base+'/api/observer/files',{headers:{origin:'https://outside.example'}})).status,403);assert.equal((await fetch(base+'/api/observer/files',{method:'POST'})).status,404);assert.equal((await fetch(base+'/server/file-catalog.mjs')).status,404);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});}
});
