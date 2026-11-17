import test from 'node:test';
import http from 'node:http';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {roomTourPose,ROOM_TOUR_SECONDS,roomPresenceModel} from '../public/room-tour.mjs';
import {RoomPresenceFog} from '../public/room-fog.mjs';
import {detectionBoxes,estimatedRoomPositions} from '../server/presence-position.mjs';
import {makeConfig} from '../server/config.mjs';
import {createApp} from '../server/app.mjs';
import {createPresence} from '../server/presence.mjs';
import {demoProviders} from '../server/providers.mjs';

test('room camera path remains finite and visits all four light installations on landscape and portrait screens',()=>{
 for(const [width,height] of [[1440,900],[2000,1200],[390,560],[768,800],[844,250]]){const focus=new Set();for(let t=0;t<=ROOM_TOUR_SECONDS;t+=.13){const p=roomTourPose(t,{width,height});for(const v of [...p.eye,...p.target])assert.ok(Number.isFinite(v));assert.ok(p.eye[1]>=65);assert.ok(Math.hypot(...p.eye.map((v,i)=>v-p.target[i]))>100);focus.add(p.focus);}assert.deepEqual([...focus].sort(),['hue','lsc','tapo','wiz']);}
});
test('room tour has continuous positions and velocities at every shot boundary, including the loop',()=>{
 const dt=.001,subtract=(a,b)=>a.map((v,i)=>(v-b[i])/dt);
 for(let i=0;i<=8;i++){const t=i*ROOM_TOUR_SECONDS/8,a=roomTourPose(t-dt),b=roomTourPose(t),c=roomTourPose(t+dt);for(const key of ['eye','target']){const before=subtract(b[key],a[key]),after=subtract(c[key],b[key]);assert.ok(Math.hypot(...before.map((v,i)=>v-after[i]))<.1);}}
 assert.deepEqual(roomTourPose(0),roomTourPose(ROOM_TOUR_SECONDS));
});
test('room presence presentation rejects stale/disabled/uncertain data and cannot retain a previous fog location',()=>{
 const now=100000,p={enabled:true,checkedAt:now,occupancy:'present',intervalMS:1000,positions:[{x:10,z:20,confidence:.9},{x:10000,z:0,confidence:.8}]};assert.equal(roomPresenceModel(p,{now}).positions.length,1);
 for(const value of [{...p,checkedAt:now-9000},{...p,enabled:false},{...p,occupancy:'unknown'},null]){const m=roomPresenceModel(value,{now});assert.equal(m.state,'unknown');assert.deepEqual(m.positions,[]);}
 assert.deepEqual(roomPresenceModel({...p,occupancy:'empty'},{now}).positions,[]);assert.equal(roomPresenceModel({...p,occupancy:'checking'},{now}).state,'checking');
});
test('camera boxes are bounded anonymous data; left/right and apparent size determine only an estimated room zone',()=>{
 const c=makeConfig(),box={x:.4,y:.2,width:.2,height:.4,confidence:.9,identity:'NEVER_RETURN'};
 assert.equal(detectionBoxes([box])[0].identity,undefined);assert.equal(detectionBoxes([{...box,x:2}]).length,0);assert.equal(detectionBoxes([{...box,height:-1}]).length,0);
 const left=estimatedRoomPositions([{...box,x:.1}],c)[0],right=estimatedRoomPositions([{...box,x:.7}],c)[0];assert.ok(left.x<right.x);assert.equal(left.estimated,true);
 const mirrored=estimatedRoomPositions([{...box,x:.1}],{...c,presenceCameraMirrored:true})[0];assert.equal(mirrored.x,right.x);
 const near=estimatedRoomPositions([box],c)[0],far=estimatedRoomPositions([{...box,height:.12}],c)[0];assert.ok(far.z<near.z);for(const p of [near,far,left,right]){assert.ok(Math.abs(p.x)<=155);assert.ok(Math.abs(p.z)<=175);}
 assert.deepEqual(estimatedRoomPositions([{...box,confidence:.2}],c),[]);
});
test('camera updates default to one second with bounded configurable cadence; no overlap while a sample is pending',async()=>{
 assert.equal(makeConfig().presenceIntervalMS,1000);assert.throws(()=>makeConfig({PRESENCE_INTERVAL_MS:'50'}));assert.throws(()=>makeConfig({PRESENCE_INTERVAL_MS:'9000'}));
 let resolve,calls=0;const service=createPresence({...makeConfig(),presenceEnabled:true},{},{frame:async()=>{calls++;await new Promise(r=>resolve=r);return {jpeg:Buffer.from('jpeg'),hash:'1'};},detect:async()=>({confidence:0,persons:0,brightness:.4,contrast:.2,boxes:[]})});
 const first=service.tick();await service.tick();assert.equal(calls,1);resolve();await first;service.close();
});
test('person position is only exposed while a current person is confirmed; empty/outage clears it',async()=>{
 let now=100000,image=0,confidence=.9;const c={...makeConfig(),presenceEnabled:true,presenceActions:false},service=createPresence(c,{},{now:()=>now,frame:async()=>({jpeg:Buffer.from('jpeg'),hash:String(image++)}),detect:async()=>({confidence,persons:confidence?1:0,brightness:.4,contrast:.2,boxes:[{x:.4,y:.2,width:.2,height:.4,confidence}]})});
 await service.tick();now+=1000;await service.tick();assert.equal(service.snapshot().positions.length,1);now+=7000;assert.deepEqual(service.snapshot().positions,[]);confidence=0;await service.tick();assert.deepEqual(service.snapshot().positions,[]);service.close();
});
test('fog rendering preserves the shared depth/blend state and releases its resources',()=>{
 const calls=[],gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>0,createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),SRC_ALPHA:1,ONE:2,DEPTH_TEST:3},{get(t,k){return k in t?t[k]:(...a)=>calls.push([k,...a]);}});
 const fog=new RoomPresenceFog(gl);fog.setData([{x:10,z:20,confidence:.9}]);fog.draw(new Float32Array(16),5,[600,500,600],[0,0,0]);assert.deepEqual(calls.filter(c=>c[0]==='depthMask').at(-1),['depthMask',true]);assert.deepEqual(calls.filter(c=>c[0]==='blendFunc').at(-1),['blendFunc',gl.SRC_ALPHA,gl.ONE]);assert.ok(calls.some(c=>c[0]==='disable'&&c[1]===gl.DEPTH_TEST));fog.dispose();assert.equal(calls.filter(c=>c[0]==='deleteBuffer').length,1);assert.equal(calls.filter(c=>c[0]==='deleteProgram').length,1);
});
test('room display and its modules use the existing LAN/Host/CSP rules and do not expose camera settings',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'room-http-'));await fs.cp(new URL('../public/',import.meta.url),path.join(root,'public'),{recursive:true});const c=makeConfig({},root,true),server=createApp(c,demoProviders(),{automatic:false});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;c.hosts.push('127.0.0.1:'+server.address().port);t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});});
 for(const route of ['/room','/room/','/room-display.js','/room-display.css','/room-tour.mjs','/room-fog.mjs']){const r=await fetch(base+route);assert.equal(r.status,200,route);assert.ok(r.headers.get('content-security-policy').includes("connect-src 'self'"));assert.equal(r.headers.get('cache-control'),'no-store');const text=await r.text();assert.ok(!text.includes('10.0.10.33'));}
 const denied=await new Promise((resolve,reject)=>{const request=http.get(base+'/room',{headers:{Host:'untrusted:3100'}},response=>{response.resume();response.on('end',()=>resolve(response.statusCode));});request.on('error',reject);});assert.equal(denied,403);assert.equal((await fetch(base+'/server/presence-position.mjs')).status,404);
 const html=await(await fetch(base+'/room')).text();assert.ok(!html.includes('device-controls'));assert.ok(!html.includes('network-spectrum'));assert.ok(html.includes('room-time'));assert.ok(html.includes('room-occupancy'));
});
