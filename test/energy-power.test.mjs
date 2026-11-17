import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EnergyStore} from '../server/energy.mjs';
import {sampleSnapshot} from '../server/telemetry.mjs';
import {makeConfig} from '../server/config.mjs';
import {realProviders,demoProviders} from '../server/providers.mjs';
import {createApp} from '../server/app.mjs';
import {energyHTML} from '../public/energy-ui.mjs';
const sensors=[{name:'Pwr Consumption',value:142,unit:'Watts',status:'ok'}];
const noPve={ok:false};
const telemetry=power=>sampleSnapshot(1,{ok:true,data:{power,sensors}},noPve);

test('power telemetry never trusts stale watt readings from an off or unconfirmed chassis',()=>{
 assert.equal(telemetry('on').power,142);
 for(const power of ['off','unknown',undefined]){const s=telemetry(power);assert.equal(s.power,null);assert.equal(s.powerSensor,null);assert.ok(s.powerNotice);}
 assert.equal(telemetry('off').serverPower,'off');
 assert.equal(sampleSnapshot(1,{ok:true,data:{power:'off',measurementPower:'on',sensors}},noPve).power,null);
 const transition=sampleSnapshot(1,{ok:true,data:{power:'on',measurementPower:'unknown',sensors}},noPve);assert.equal(transition.power,null);assert.equal(transition.serverPower,'unknown');
 assert.equal(sampleSnapshot(1,{ok:false},noPve).power,null);
});

test('kWh and costs stop at shutdown, ignore stale watts and resume only after two confirmed on readings',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'idrac-power-'));let at=Date.parse('2026-10-16T10:00:00Z');
 const store=new EnergyStore({directory,poll:30,now:()=>at});
 const record=(power,watts=120)=>{store.record({at,power,watts,guests:1});at+=30000;};
 try{
  store.setTariff(.4);record('on');record('on');const before=store.report().summary;assert.equal(before.kwh,.001);assert.equal(before.cost,.0004);
  record('off',999);record('off',999);record('unknown',999);record(undefined,999);
  assert.equal(store.report().summary.kwh,before.kwh);assert.equal(store.report().summary.cost,before.cost);assert.equal(store.report().summary.seconds,before.seconds);
  assert.ok(store.report().recent.slice(0,4).every(r=>r.watts===null&&r.kwh===0&&r.seconds===0));
  record('on');assert.equal(store.report().summary.kwh,before.kwh);record('on');assert.equal(store.report().summary.kwh,.002);assert.equal(store.report().summary.cost,.0008);
  record('off');const report={...store.report(),automatic:true,interval:30};const html=energyHTML(report,{icon:()=>''});assert.match(html,/Server aus · Zählung pausiert/);assert.match(html,/SERVERSTATUS/);assert.match(html,/Aus · Zählung pausiert/);
 }finally{store.close();fs.rmSync(directory,{recursive:true,force:true});}
});

test('IPMI checks chassis before and after sensor read and rejects power transitions and failed rechecks',async()=>{
 for(const [before,after,expected] of [['on','on','on'],['on','off','off'],['off','off','off'],['off','on','unknown'],['unknown','on','unknown'],['on','unknown','unknown'],['on','failure','unknown']]){
  let n=0;const commands=[];
  const c=makeConfig({IDRAC_PASSWORD:'synthetic_test_value'},os.tmpdir());
  const p=realProviders(c,{runFile:(file,args,options,callback)=>{
   const command=args.slice(7).join(' ');commands.push(command);
   if(command==='chassis power status'){const value=n++===0?before:after;if(value==='failure')callback(new Error('sensitive implementation details'));else callback(null,'Chassis Power is '+value);}
   else callback(null,command==='sensor list'?'Pwr Consumption | 142 | Watts | ok':'OK');
  }});
  const data=await p.idrac();assert.deepEqual(commands,['chassis power status','sensor list','chassis power status','sel elist last 20','mc info']);assert.equal(n,2);assert.equal(data.measurementPower,expected);
  const sample=sampleSnapshot(1,{ok:true,data},noPve);assert.equal(sample.power,expected==='on'?142:null);
  if(after==='failure'){assert.equal(data.power,'unknown');assert.ok(data.warnings.length);assert.equal(JSON.stringify(data).includes('sensitive implementation details'),false);}
 }
});

test('background intervals bypass a long UI cache and stop costs while off, unknown or unreachable without a browser',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'idrac-power-collector-'));
 const c=makeConfig({POLL_SECONDS:'120'},root);c.energyPoll=.5;
 fs.mkdirSync(c.energyDirectory,{recursive:true});fs.writeFileSync(path.join(c.energyDirectory,'tariffs.json'),JSON.stringify({version:1,tariffs:[{from:0,price:.4}]}));
 let phase='on',calls=0,holdResume=false,resumeReads=0,releaseResume=null;const p=demoProviders(),original=p.idrac;
 p.idrac=async()=>{if(holdResume&&resumeReads++>0)await new Promise(resolve=>releaseResume=resolve);calls++;if(phase==='failure')throw new Error('offline');return {...await original(),power:phase};};
 const server=createApp(c,p);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;c.hosts.push(new URL(base).host);
 const report=async()=>await(await fetch(base+'/api/energy?range=today')).json();
 const until=async(predicate)=>{const deadline=Date.now()+4000;while(!predicate()&&Date.now()<deadline)await new Promise(r=>setTimeout(r,20));assert.ok(predicate(),'automatic collector should obtain a fresh chassis reading');};
 try{
  await until(()=>calls>=2);const active=await report();assert.ok(active.summary.kwh>0);assert.ok(active.summary.cost>0);
  phase='off';let next=calls+2;await until(()=>calls>=next);let r=await report();assert.equal(r.latest.power,'off');assert.equal(r.latest.watts,null);assert.equal(r.summary.kwh,active.summary.kwh);assert.equal(r.summary.cost,active.summary.cost);
  // Status reads must see the fresh off result despite POLL_SECONDS=120.
  const status=await(await fetch(base+'/api/status')).json();assert.equal(status.idrac.data.power,'off');assert.equal(status.history.at(-1).power,null);
  for(const state of ['unknown','failure']){phase=state;next=calls+1;await until(()=>calls>=next);r=await report();assert.equal(r.latest.power,'unknown');assert.equal(r.summary.cost,active.summary.cost);}
  // Hold the second resumed reading until the first has been inspected. A slow HTTP
  // response must not accidentally include another valid interval under test load.
  holdResume=true;phase='on';next=calls+1;await until(()=>calls>=next);assert.equal((await report()).summary.cost,active.summary.cost);
  next=calls+1;holdResume=false;releaseResume?.();await until(()=>calls>=next);assert.ok((await report()).summary.cost>active.summary.cost);
 }finally{holdResume=false;releaseResume?.();await new Promise(resolve=>server.close(resolve));await server.finalize();fs.rmSync(root,{recursive:true,force:true});}
});
