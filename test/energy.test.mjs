import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EnergyStore} from '../server/energy.mjs';
import {makeConfig} from '../server/config.mjs';
import {createApp} from '../server/app.mjs';
import {demoProviders} from '../server/providers.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function fixture(options={}){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'idrac-energy-'));let at=Date.parse('2026-10-16T10:00:00Z');
 const now=()=>at,store=new EnergyStore({directory,now,poll:60,...options});
 return {directory,store,now,set:v=>at=v,advance:seconds=>at+=seconds*1000,record:(watts,guests=1,cpu=.2)=>store.record({at,watts,guests,cpu,power:'on'}),cleanup:()=>{store.close();fs.rmSync(directory,{recursive:true,force:true});}};
}
test('persistent energy uses trapezoids, logs real zero, activity totals and explicit tariff coverage',()=>{
 const f=fixture();try{
  f.record(100);f.advance(60);f.record(200);let r=f.store.report({range:'today'});near(r.summary.kwh,150/60/1000);near(r.summary.seconds,60);assert.equal(r.summary.costedSeconds,0);
  f.store.setTariff(.4);f.advance(60);f.record(0,0);r=f.store.report({range:'today'});near(r.summary.kwh,250/60/1000);near(r.summary.cost,100/60/1000*.4);near(r.summary.activeKwh,r.summary.kwh);
  f.advance(60);f.record(0,0);r=f.store.report({range:'today'});near(r.summary.seconds,180);near(r.summary.idleSeconds,60);assert.equal(r.latest.watts,0);assert.equal(r.recent[0].kwh,0);assert.equal(fs.statSync(path.join(f.directory,'tariffs.json')).mode&0o077,0);
 }finally{f.cleanup();}
});
test('missing readings, long gaps and restarted processes are not extrapolated or counted twice',()=>{
 const f=fixture();let restored;
 try{
  f.record(100);f.advance(60);f.record(100);f.advance(60);f.record(null);f.advance(60);f.record(100);f.advance(600);f.record(100);
  near(f.store.report().summary.seconds,60);f.store.close();restored=new EnergyStore({directory:f.directory,now:f.now,poll:60});
  near(restored.report().summary.seconds,60);f.advance(30);restored.record({at:f.now(),watts:100,guests:1,power:'on'});near(restored.report().summary.seconds,60);
  f.advance(30);restored.record({at:f.now(),watts:100,guests:1,power:'on'});near(restored.report().summary.seconds,90);
 }finally{restored?.close();f.cleanup();}
});
test('tariff changes split the crossing interval and do not rewrite historical prices',()=>{
 const f=fixture();try{
  f.store.setTariff(.2);f.record(1000);f.advance(30);f.store.setTariff(.4);f.advance(30);f.record(1000);
  const r=f.store.report();near(r.summary.kwh,1/60);near(r.summary.cost,.3/60);near(r.summary.costedSeconds,60);
  assert.equal(r.tariff.history.length,2);assert.equal(r.tariff.price,.4);assert.throws(()=>f.store.setTariff(-1));assert.throws(()=>f.store.setTariff(''));assert.throws(()=>f.store.setTariff(null));
 }finally{f.cleanup();}
});
test('local midnight splits daily energy; daylight saving days have 23 and 25 hours',()=>{
 const f=fixture();try{
  near((f.store.midnight('2026-03-30')-f.store.midnight('2026-03-29'))/3600000,23);
  near((f.store.midnight('2026-10-26')-f.store.midnight('2026-10-25'))/3600000,25);
  f.set(Date.parse('2026-10-15T21:59:30Z'));f.record(1000);f.advance(60);f.record(1000);
  near(f.store.state.days['2026-10-15'].kwh,1/120);near(f.store.state.days['2026-10-16'].kwh,1/120);
 }finally{f.cleanup();}
});
test('DST repeated hours stay distinct and half-hour zones split midnight correctly',()=>{
 const f=fixture({poll:3600});try{
  f.set(Date.parse('2026-10-25T00:30:00Z'));f.record(100);f.advance(3600);f.record(100);
  const hours=Object.values(f.store.state.hours);assert.equal(hours.some(h=>h.zone==='GMT+2'),true);assert.equal(hours.some(h=>h.zone==='GMT+1'),true);
 }finally{f.cleanup();}
 const g=fixture({timeZone:'Asia/Kolkata'});try{g.set(Date.parse('2026-10-15T18:29:30Z'));g.record(1000);g.advance(60);g.record(1000);near(g.store.state.days['2026-10-15'].kwh,1/120);near(g.store.state.days['2026-10-16'].kwh,1/120);}finally{g.cleanup();}
});
test('journal replays after crash and recovers from incomplete tail and damaged primary snapshot',()=>{
 const f=fixture();let restored;
 try{
  f.record(100);f.advance(60);f.record(200);f.store.checkpoint();f.advance(60);f.record(200);
  const expected=f.store.report().summary.kwh,journal=path.join(f.directory,f.store.state.cursor.file);
  f.store.releaseLock();f.store.closed=true;
  fs.appendFileSync(journal,'{"v":1,"at":');fs.writeFileSync(path.join(f.directory,'totals.json'),'damaged');
  restored=new EnergyStore({directory:f.directory,now:f.now,poll:60});near(restored.report().summary.kwh,expected);assert.ok(restored.notice);assert.equal(fs.readFileSync(journal,'utf8').endsWith('\n'),true);
 }finally{restored?.close();f.cleanup();}
});
test('clock rollback is skipped, locked storage rejects a second writer, private files retain restrictive modes',()=>{
 const f=fixture();try{
  f.record(100);f.advance(60);f.record(100);f.advance(-30);assert.equal(f.record(100),false);near(f.store.report().summary.seconds,60);
  assert.throws(()=>new EnergyStore({directory:f.directory}),/bereits/);
  assert.equal(fs.statSync(f.directory).mode&0o077,0);assert.equal(fs.statSync(path.join(f.directory,f.store.state.cursor.file)).mode&0o077,0);
  assert.throws(()=>f.store.report({range:'custom',from:'2026-02-30',to:'2026-10-16'}));assert.throws(()=>f.store.report({range:'custom',from:'2026-10-17',to:'2026-10-16'}));
 }finally{f.cleanup();}
});
test('write failures are visible and a resumed logger does not bridge the failed interval',()=>{
 const f=fixture();try{
  const journal=path.join(f.directory,'readings-'+new Date(f.now()).toISOString().slice(0,10)+'.jsonl');fs.mkdirSync(journal);
  assert.equal(f.record(100),false);assert.match(f.store.report().error,/nicht gespeichert/);fs.rmdirSync(journal);f.advance(60);assert.equal(f.record(100),true);near(f.store.report().summary.seconds,0);f.advance(60);f.record(100);near(f.store.report().summary.seconds,60);
 }finally{f.cleanup();}
});
test('automatic collector runs with no browser; tariff API is same-origin, CSRF protected and persistent',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'idrac-collector-'));const c=makeConfig({},root);c.energyPoll=.5;c.poll=.001;
 const p=demoProviders(),original=p.idrac;let calls=0;p.idrac=async()=>{calls++;return original();};
 const server=createApp(c,p);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;c.hosts.push(new URL(base).host);
 try{
  const deadline=Date.now()+4000;while(calls<3&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,25));assert.ok(calls>=3,'collector should sample without any HTTP client');
  const boot=await(await fetch(base+'/api/bootstrap')).json();const report=await(await fetch(base+'/api/energy?range=today')).json();assert.ok(report.recent.length>=2);assert.equal(report.automatic,true);assert.ok(report.summary.seconds>0);
  const post=(price,token=boot.csrf)=>fetch(base+'/api/energy/tariff',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify({price})});
  assert.equal((await post(.35,'wrong')).status,403);assert.equal((await post(-1)).status,400);assert.equal((await post(.35)).status,200);
  assert.equal((await(await fetch(base+'/api/energy')).json()).tariff.price,.35);
  assert.equal((await fetch(base+'/data/energy/totals.json')).status,404);
  const backup=await fetch(base+'/api/energy/export');assert.match(backup.headers.get('content-disposition'),/attachment/);assert.equal((await backup.json()).format,'idrac-energy-export-v1');
 }finally{await new Promise(resolve=>server.close(resolve));fs.rmSync(root,{recursive:true,force:true});}
});

test('retiring raw journals preserves daily totals in both recovery checkpoints',()=>{
 const f=fixture({retention:7});let restored;
 try{
  f.record(100);f.advance(60);f.record(100);const expected=f.store.report().summary.kwh,old=f.store.state.cursor.file;
  f.advance(10*86400);f.record(100);assert.equal(fs.existsSync(path.join(f.directory,old)),false);
  f.store.releaseLock();f.store.closed=true;fs.writeFileSync(path.join(f.directory,'totals.json'),'damaged');
  restored=new EnergyStore({directory:f.directory,now:f.now,poll:60,retention:7});near(restored.report({range:'all'}).summary.kwh,expected);
 }finally{restored?.close();f.cleanup();}
});
