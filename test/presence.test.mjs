import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {makeConfig} from '../server/config.mjs';
import {createPresence} from '../server/presence.mjs';
import {cameraURL,cameraFrame,detectPerson} from '../server/presence-camera.mjs';
import {createApp} from '../server/app.mjs';
import {demoProviders,ServiceError} from '../server/providers.mjs';
function fixture(extra={}){
 let time=100000,image=0,result={confidence:.96,persons:1,brightness:.4,contrast:.2},fail=null,block=null;
 const c={...makeConfig({PRESENCE_ENABLED:'true',PRESENCE_ACTIONS_ENABLED:'true',DEVICES_ACTIONS_ENABLED:'true'}),...extra},commands=[],audits=[];
 const lights=['wiz','tapo'].map(id=>({id,availability:'online',controllable:true,state:{on:false,brightness:id==='wiz'?68:78}}));
 const devices={async snapshot(){if(block)await block;return {devices:structuredClone(lights)};},async control(cmd,{before,after}){await before(cmd);if(fail)throw fail;commands.push(cmd);Object.assign(lights.find(d=>d.id===cmd.id).state,cmd);await after(cmd,'accepted');}};
 const service=createPresence(c,devices,{now:()=>time,frame:async()=>{if(result instanceof Error)throw result;return {jpeg:Buffer.from('jpeg'),hash:String(image++)};},detect:async()=>result,audit:e=>audits.push(e)});
 return {service,commands,audits,lights,async tick(ms=2000){time+=ms;return service.tick();},set(v){result=v;},empty(){result={confidence:0,persons:0,brightness:.4,contrast:.2};},fail(e){fail=e;},block(v){block=v;},time:()=>time};
}
test('presence config is opt in and camera cannot target public, loopback, credentials, DNS or query URLs',()=>{
 const c=makeConfig();assert.equal(c.presenceEnabled,false);assert.equal(c.presenceActions,false);assert.equal(c.presenceEmptySeconds,10);
 for(const url of ['http://localhost:8000/','http://127.0.0.1/','http://169.254.1.1/','http://8.8.8.8/','file:///etc/passwd','http://user:secret@10.0.10.33/','http://10.0.10.33/?token=secret','http://10.0.10.33/#x'])assert.throws(()=>cameraURL(url));
 assert.equal(cameraURL('http://10.0.10.33:2971/camera/stream').port,'2971');assert.throws(()=>makeConfig({PRESENCE_TARGETS:'hue'}));assert.throws(()=>makeConfig({PRESENCE_EMPTY_SECONDS:'9'}));
});
test('two person observations turn lights on; continuous absence dims, turns off and restores brightness on return',async()=>{
 const f=fixture();await f.tick();assert.equal(f.commands.length,0);await f.tick();assert.equal(f.commands.length,2);assert.ok(f.commands.every(c=>c.on===true));
 f.empty();for(let i=0;i<5;i++)await f.tick();assert.equal(f.commands.length,2);await f.tick();assert.equal(f.commands.length,4);assert.ok(f.commands.slice(-2).every(c=>c.brightness===15));await f.tick();assert.equal(f.commands.length,4);await f.tick();assert.equal(f.commands.length,6);assert.ok(f.commands.slice(-2).every(c=>c.on===false));
 f.set({confidence:.9,persons:1,brightness:.4,contrast:.2});await f.tick();await f.tick();assert.equal(f.commands.length,8);assert.deepEqual(f.commands.slice(-2).map(c=>c.brightness),[68,78]);assert.equal(f.audits.length,16);f.service.close();
});
test('camera outages, dark or ambiguous images cancel the absence timer and never switch off lights',async()=>{
 for(const bad of [new ServiceError('Camera unavailable',503),{confidence:0,persons:0,brightness:0,contrast:0},{confidence:.35,persons:0,brightness:.4,contrast:.2}]){
 const f=fixture();await f.tick();await f.tick();f.empty();for(let i=0;i<5;i++)await f.tick();f.set(bad);await f.tick();assert.equal(f.commands.length,2);assert.equal(f.service.snapshot().occupancy,'unknown');f.empty();await f.tick();assert.equal(f.commands.length,2);assert.equal(f.service.snapshot().absenceSeconds,0);f.service.close();}
});
test('manual control cancels in-flight automation and requires new observations after resume',async()=>{
 const f=fixture();await f.tick();let resolve;f.block(new Promise(r=>resolve=r));const pending=f.tick();await new Promise(r=>setImmediate(r));f.service.manual();resolve();await pending;assert.equal(f.commands.length,0);assert.equal(f.service.snapshot().phase,'paused');f.block(null);await f.service.control({resume:true});await f.tick();assert.equal(f.commands.length,0);await f.tick();assert.equal(f.commands.length,2);f.service.close();
});
test('uncertain writes latch a fault, do not automatically retry and must be resumed explicitly',async()=>{
 const f=fixture();f.fail(new ServiceError('No confirmation',502));await f.tick();await f.tick();assert.equal(f.service.snapshot().phase,'fault');assert.equal(f.audits.length,1);await f.tick();assert.equal(f.audits.length,1);f.fail(null);await f.service.control({resume:true});await f.tick();await f.tick();assert.equal(f.commands.length,2);f.service.close();
});
test('observation mode, absent at startup, disabled devices and closed services cannot control lights',async()=>{
 for(const extra of [{presenceActions:false},{devicesActions:false},{devicesEnabled:false}]){const f=fixture(extra);await f.tick();await f.tick();assert.equal(f.commands.length,0);f.service.close();}
 const f=fixture();f.empty();for(let i=0;i<15;i++)await f.tick();assert.equal(f.commands.length,0);f.service.close();await f.tick();assert.equal(f.commands.length,0);
});
test('person returning during dimming cancels pending off and restores previous levels',async()=>{
 const f=fixture();await f.tick();await f.tick();f.empty();for(let i=0;i<6;i++)await f.tick();assert.equal(f.commands.length,4);f.set({confidence:.95,persons:1,brightness:.4,contrast:.2});await f.tick();await f.tick();assert.ok(f.commands.slice(-2).every(c=>c.on===true));assert.equal(f.commands.filter(c=>c.on===false).length,0);f.service.close();
});
function transport({status=200,type='multipart/x-mixed-replace; boundary=frame',chunks=[]}={}){
 return {get(url,options,callback){const request=new EventEmitter();request.destroy=()=>{};queueMicrotask(()=>{const response=new EventEmitter();response.statusCode=status;response.headers={'content-type':type};response.resume=()=>{};callback(response);for(const chunk of chunks)response.emit('data',Buffer.from(chunk));response.emit('end');});return request;}};
}
test('camera reads one bounded fragmented JPEG, rejects HTTP503, redirects, HTML and oversized responses',async()=>{
 const c={presenceURL:'http://10.0.10.33:2971/camera/stream'};
 const r=await cameraFrame(c,{transport:transport({chunks:[[45,45,10,255],[216,1,2,3,255],[217,8,9]]})});assert.deepEqual([...r.jpeg],[255,216,1,2,3,255,217]);assert.equal(r.hash.length,64);
 for(const value of [{status:503},{status:302},{type:'text/html'},{chunks:[Buffer.alloc(2097153)]}])await assert.rejects(cameraFrame(c,{transport:transport(value)}),ServiceError);
});
test('Vision helper uses binary stdin only, whitelists outputs and suppresses helper errors',async()=>{
 const c=makeConfig(),jpeg=Buffer.from('private frame');let input,options,args;
 const result=await detectPerson(c,jpeg,{spawnProcess:(file,a,o)=>{args=a;options=o;const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.kill=()=>{};child.stdin.on('data',b=>input=b);child.stdin.on('finish',()=>{child.stdout.emit('data',JSON.stringify({ok:true,confidence:.8,persons:1,brightness:.4,contrast:.2,private:'never return'}));child.emit('close',0);});return child;}});
 assert.deepEqual(input,jpeg);assert.deepEqual(args,[]);assert.equal(options.stdio[2],'ignore');assert.equal(result.private,undefined);assert.equal(result.persons,1);
});
test('presence routes require LAN, origin and CSRF; no caller can inject detections or enable real actions',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'presence-http-')),c=makeConfig({},root,true),server=createApp(c,demoProviders(),{automatic:false});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;c.hosts.push('127.0.0.1:'+server.address().port);t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});});
 const boot=await(await fetch(base+'/api/bootstrap')).json();assert.equal((await fetch(base+'/api/presence')).status,200);
 assert.equal((await fetch(base+'/api/presence',{method:'POST',headers:{'content-type':'application/json'},body:'{"pause":true}'})).status,403);
 const post=body=>fetch(base+'/api/presence',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-CSRF-Token':boot.csrf},body:JSON.stringify(body)});
 assert.equal((await post({confidence:1})).status,400);assert.equal((await post({enabled:true})).status,400);assert.equal((await post({pause:true})).status,200);assert.equal((await post({resume:true})).status,200);
 for(const route of ['/.presence/presence-vision','/scripts/presence-vision.swift','/api/presence?url=http://10.0.10.2'])assert.notEqual((await fetch(base+route)).status,200);
 const text=await(await fetch(base+'/api/presence')).text();assert.ok(!text.includes('camera/stream'));assert.ok(!text.includes('jpeg'));
});
test('byte-identical frozen frames cannot accumulate an absence countdown',async()=>{
 let time=100000,commands=0;const c={...makeConfig({PRESENCE_ENABLED:'true',PRESENCE_ACTIONS_ENABLED:'true',DEVICES_ACTIONS_ENABLED:'true'})};
 const service=createPresence(c,{snapshot:async()=>({devices:[]}),control:async()=>commands++},{now:()=>time,frame:async()=>({jpeg:Buffer.from('jpeg'),hash:'frozen'}),detect:async()=>({confidence:0,persons:0,brightness:.5,contrast:.2})});
 for(let i=0;i<7;i++){time+=2000;await service.tick();}assert.equal(service.snapshot().occupancy,'unknown');assert.equal(service.snapshot().absenceSeconds,0);assert.equal(commands,0);service.close();
});
test('a slow unavailable Tapo does not prevent a healthy WiZ from switching on first',async()=>{
 let time=100000,image=0;const commands=[],c=makeConfig({PRESENCE_ENABLED:'true',PRESENCE_ACTIONS_ENABLED:'true',DEVICES_ACTIONS_ENABLED:'true'});
 const devices={async inspect(id){if(id==='tapo'){time+=14000;return {id,availability:'offline'};}return {id,availability:'online',controllable:true,state:{on:false,brightness:60}};},async control(cmd,{before,after}){await before(cmd);commands.push(cmd);await after(cmd,'accepted');}};
 const service=createPresence(c,devices,{now:()=>time,frame:async()=>({jpeg:Buffer.from('jpeg'),hash:String(image++)}),detect:async()=>({confidence:.96,persons:1,brightness:.4,contrast:.2})});
 await service.tick();time+=2000;await service.tick();assert.deepEqual(commands,[{id:'wiz',on:true,brightness:60}]);service.close();
});

test('manual action during an individual device read cannot re-adopt a light after pause',async()=>{
 let time=100000,image=0,resolve;const commands=[],c=makeConfig({PRESENCE_ENABLED:'true',PRESENCE_ACTIONS_ENABLED:'true',DEVICES_ACTIONS_ENABLED:'true',PRESENCE_TARGETS:'wiz',PRESENCE_MANUAL_SECONDS:'30'});
 const service=createPresence(c,{async inspect(id){await new Promise(r=>resolve=r);return {id,availability:'online',controllable:true,state:{on:true,brightness:60}};},async control(cmd){commands.push(cmd);}},{now:()=>time,frame:async()=>({jpeg:Buffer.from('jpeg'),hash:String(image++)}),detect:async()=>({confidence:.96,persons:1,brightness:.4,contrast:.2})});
 await service.tick();time+=2000;const pending=service.tick();while(!resolve)await new Promise(r=>setImmediate(r));service.manual();resolve();await pending;assert.equal(commands.length,0);assert.equal(service.snapshot().phase,'paused');service.close();
});
