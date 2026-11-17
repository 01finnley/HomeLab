import test from 'node:test';
import assert from 'node:assert/strict';
import {livePreferences,liveModel,layout,observedChanges,createLivePoller,validateLiveSnapshot,validateLiveEnergy} from '../public/live-data.mjs';
import {sceneGeometry,multiply,project} from '../public/live-scene.mjs';
const snapshot={timestamp:1000,idrac:{ok:true,data:{power:'on',sensors:[],events:[],warnings:[]}},proxmox:{ok:true,data:{nodeDetails:[],storage:[],nodes:[{node:'pve',status:'online',cpu:.25,maxcpu:4,mem:2,maxmem:8}],guests:[{node:'pve',type:'qemu',vmid:100,name:'Home Assistant',status:'running',cpu:0,mem:0,maxmem:2}]}},history:[{time:1000,power:142,serverPower:'on',temperature:24}]};
test('live room preferences accept only supported scenes and safe finite options',()=>{
 assert.equal(livePreferences(null).scene,'galaxy');
 assert.deepEqual(livePreferences({scene:'neural',palette:'mono',quality:'high',tour:false},'?scene=invalid&palette=aurora'),{scene:'neural',palette:'aurora',quality:'high',speed:'slow',tour:false,hud:true,animate:null});
 assert.equal(livePreferences({},'?scene=neural&tour=0').tour,false);
});
test('live telemetry uses actual readings, preserves zero and never displays off or stale watts as active',()=>{
 const live=liveModel(snapshot,{now:1000});assert.equal(live.mode,'live');assert.equal(live.cpu,.25);assert.equal(live.memory,.25);assert.equal(live.watts,142);assert.equal(live.nodes.at(-1).cpu,0);assert.equal(live.nodes.at(-1).memory,0);
 const off=structuredClone(snapshot);off.idrac.data.power='off';const result=liveModel(off,{now:1000});assert.equal(result.mode,'off');assert.equal(result.watts,null);
 for(const options of [{now:100000},{now:1000,failed:true}]){const m=liveModel(snapshot,options);assert.equal(m.mode,'stale');assert.equal(m.watts,null);assert.equal(m.cpu,null);assert.equal(m.running,null);assert.ok(m.nodes.every(n=>n.status==='unknown'));}
 const partial=structuredClone(snapshot);partial.proxmox={ok:false};assert.equal(liveModel(partial,{now:1000}).running,null);assert.equal(liveModel(null).mode,'waiting');
});
test('topology is stable and bounded with a large Proxmox inventory; changes describe actual statuses',()=>{
 const s=structuredClone(snapshot);s.proxmox.data.guests=Array.from({length:500},(_,i)=>({...snapshot.proxmox.data.guests[0],vmid:100+i,name:'Guest '+i}));
 const a=liveModel(s,{now:1000});assert.equal(a.nodes.length,50);assert.equal(a.total,500);assert.equal(a.clipped,452);
 assert.deepEqual(layout(a.nodes),layout(a.nodes));assert.ok(layout(a.nodes,'neural').every(n=>[n.x,n.y,n.z,n.radius].every(Number.isFinite)));
 const off={...a,power:'off'};assert.match(observedChanges(a,off)[0],/ausgeschaltet/);assert.deepEqual(observedChanges(a,a),[]);
});
test('both cosmic scenes generate finite geometry and valid hierarchy lines for missing and large inventories',()=>{
 const nodes=liveModel(snapshot,{now:1000}).nodes;
 for(const scene of ['galaxy','neural'])for(const palette of ['aurora','ember','mono']){const g=sceneGeometry(nodes,{scene,palette,count:1200});assert.equal(g.points.length%12,0);assert.equal(g.lines.length%16,0);assert.ok([...g.points,...g.lines].every(Number.isFinite));assert.ok(g.points.length>10000);assert.equal(g.entities.length,nodes.length);if(palette==='mono')for(let i=0;i<g.points.length;i+=12){assert.equal(g.points[i+6],g.points[i+7]);assert.equal(g.points[i+7],g.points[i+8]);}}
 assert.ok(sceneGeometry([],{count:1200}).points.length>0);
 const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);assert.deepEqual(multiply(identity,identity),identity);assert.deepEqual(project({x:0,y:0,z:0},identity,100,80),{x:50,y:40,visible:true,depth:1});
});
test('live polling coalesces requests, backs off on failure and ignores responses after a hidden-page stop',async()=>{
 let resolve,reject,calls=0,seen=0,errors=0;const scheduled=[];const load=()=>{calls++;return new Promise((a,b)=>{resolve=a;reject=b;});};
 const poll=createLivePoller(load,{success:()=>seen++,failure:()=>errors++,interval:()=>1000,schedule:(fn,ms)=>{scheduled.push({fn,ms});return scheduled.length;},cancel:()=>{}});
 poll.start();poll.refresh();assert.equal(calls,1);poll.stop();resolve({});await new Promise(r=>setImmediate(r));assert.equal(seen,0);assert.equal(scheduled.length,0);
 poll.start();reject(new Error('offline'));await new Promise(r=>setImmediate(r));assert.equal(errors,1);assert.equal(scheduled.at(-1).ms,2000);scheduled.at(-1).fn();resolve({});await new Promise(r=>setImmediate(r));assert.equal(seen,1);assert.equal(scheduled.at(-1).ms,1000);poll.stop();
});

test('malformed live snapshots and energy payloads are rejected before they replace a successful view',()=>{
 assert.equal(validateLiveSnapshot(snapshot),snapshot);
 const bad=structuredClone(snapshot);bad.proxmox.data.guests.push(null);assert.throws(()=>validateLiveSnapshot(bad),/unvollständig/);
 const r={summary:{kwh:0,cost:0,costedSeconds:0},tariff:{price:null},range:{to:'2026-10-19'},timeZone:'Europe/Berlin',generatedAt:1};assert.equal(validateLiveEnergy(r),r);
 assert.throws(()=>validateLiveEnergy({...r,timeZone:'invalid/zone'}),/Zeitzone/);assert.throws(()=>validateLiveEnergy({...r,summary:{}}),/unvollständig/);
});

test('large orbit labels use their actual boxes, avoid collisions and remain inside the atlas',async()=>{
 const {placeNodeLabel}=await import('../public/live-data.mjs'),bounds={left:275,right:1645,top:300,bottom:850},anchor={x:960,y:540,visible:true},size={width:340,height:48};
 const first=placeNodeLabel(anchor,size,bounds);assert.ok(first);const second=placeNodeLabel(anchor,size,bounds,[first]);assert.ok(second);assert.ok(second.x+second.width<=first.x||first.x+first.width<=second.x||second.y+second.height<=first.y||first.y+first.height<=second.y);
 const edge=placeNodeLabel({x:1620,y:550,visible:true},size,bounds);assert.ok(edge);assert.ok(edge.x+edge.width<1620,'large names flip to the left instead of clipping');
 assert.equal(placeNodeLabel({...anchor,visible:false},size,bounds),null);assert.equal(placeNodeLabel(anchor,{width:2000,height:40},bounds),null);
});
test('phone orbit labels keep their readable size and fit the viewport',async()=>{
 const {placeNodeLabel}=await import('../public/live-data.mjs');for(const width of [320,390,700]){const p=placeNodeLabel({x:width*.5,y:430,visible:true},{width:220,height:40},{left:16,right:width-16,top:250,bottom:600});assert.ok(p);assert.equal(p.width,220);assert.ok(p.x>=16&&p.x+220<=width-16);}
});
