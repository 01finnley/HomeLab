import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import dgram from 'node:dgram';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createApp} from '../server/app.mjs';
import {makeConfig} from '../server/config.mjs';
import {demoProviders,ServiceError} from '../server/providers.mjs';
import {createDevices,lightCommand,wizState,wizParams,wizRequest,runTapo} from '../server/devices.mjs';
import {deviceNodes,validateDevices,hsvToRgb,rgbToHsv,kelvinToRgb,mergeDevices} from '../public/devices-data.mjs';
import {devicesGeometry} from '../public/devices-scene.mjs';
const config=(demo=false)=>makeConfig({DEVICES_ACTIONS_ENABLED:'true'},process.cwd(),demo);

test('device configuration preserves old env, restricts destinations and never loads Tapo secrets in demo',async t=>{
 const c=config();assert.equal(c.wizHost,'10.0.10.19');assert.equal(c.tapoHost,'10.0.10.39');assert.equal(c.devicesEnabled,true);assert.equal(makeConfig().devicesActions,false);
 for(const key of ['WIZ_HOST','TAPO_HOST'])for(const value of ['8.8.8.8','localhost','127.0.0.1','10.0.10.19/path','10.0.10.19:80','169.254.1.1'])assert.throws(()=>makeConfig({[key]:value}));
 assert.throws(()=>makeConfig({DEVICES_ENABLED:'yes'}));
 assert.equal(makeConfig({TAPO_PASSWORD_FILE:'/does/not/exist'},process.cwd(),true).tapoPassword,'');
});
test('light command schema excludes Hue, arbitrary network targets, injection and invalid numeric colors',()=>{
 assert.deepEqual(lightCommand({id:'wiz',on:false}),{id:'wiz',on:false});assert.deepEqual(lightCommand({id:'tapo',rgb:[120,35,255],brightness:50}),{id:'tapo',rgb:[120,35,255],brightness:50});
 for(const value of [null,[],{id:'hue',on:true},{id:'wiz'},{id:'wiz',host:'10.1.1.1',on:true},{id:'wiz',on:'true'},{id:'tapo',rgb:[0,0,0]},{id:'wiz',brightness:0},{id:'wiz',brightness:101},{id:'wiz',rgb:[1,2,999]},{id:'wiz',kelvin:7000},{id:'wiz',rgb:[1,2,3],kelvin:3200}])assert.throws(()=>lightCommand(value),ServiceError);
});
test('WiZ state uses reported RGB/white temperature and never invents a color during dynamic effects',()=>{
 assert.equal(wizState({state:false,dimming:1,r:255,g:0,b:0}).on,false);assert.deepEqual(wizState({state:true,r:255,g:0,b:0,dimming:4}).rgb,[255,0,0]);
 assert.deepEqual(wizState({state:true,temp:3200,dimming:30}).rgb,kelvinToRgb(3200));assert.equal(wizState({state:true,sceneId:4,r:255,g:0,b:0}).rgb,null);assert.equal(wizState({state:true}).brightness,null);assert.throws(()=>wizState({state:'true'}));
 assert.deepEqual(wizParams({id:'wiz',on:false}),{state:false});assert.deepEqual(wizParams({id:'wiz',rgb:[1,2,3],brightness:42}),{r:1,g:2,b:3,dimming:42});assert.deepEqual(wizParams({id:'wiz',brightness:23}),{dimming:23});
});
test('color conversions keep actual light colors independent of the cosmic palette',()=>{
 assert.deepEqual(hsvToRgb(0,100),[255,0,0]);assert.deepEqual(hsvToRgb(120,100),[0,255,0]);assert.deepEqual(rgbToHsv([0,0,255]),[240,100,100]);assert.equal(kelvinToRgb(2500)[0],255);assert.ok(kelvinToRgb(2500)[2]<kelvinToRgb(6500)[2]);
});
test('WiZ UDP validates target port, method/id and payload, then closes its socket',async t=>{
 const server=dgram.createSocket('udp4');await new Promise(r=>server.bind(0,'127.0.0.1',r));t.after(()=>server.close());
 server.on('message',(raw,remote)=>{const req=JSON.parse(raw);for(const value of ['invalid',JSON.stringify({method:'different',result:{state:false}}),JSON.stringify({id:req.id+1,method:req.method,result:{state:false}}),JSON.stringify({id:req.id,method:req.method,result:{state:true,dimming:4,r:255,g:0,b:0}})])server.send(Buffer.from(value),remote.port,remote.address);});
 const r=await wizRequest('127.0.0.1','getPilot',{},1000,{port:server.address().port});assert.equal(r.state,true);assert.equal(r.dimming,4);
});
test('WiZ unreachable devices have a bounded timeout',async()=>{const s=dgram.createSocket('udp4');await new Promise(r=>s.bind(0,'127.0.0.1',r));const port=s.address().port;s.close();await assert.rejects(wizRequest('127.0.0.1','getPilot',{},40,{port}),e=>e.status===504);});
test('demo controls never use real transports, while Bluetooth Hue stays unknown',async()=>{
 const service=createDevices(config(true),{wiz:()=>{throw Error('hardware must not be used');},tapo:()=>{throw Error('hardware must not be used');}});const s=validateDevices(await service.snapshot());assert.equal(s.devices[1].state.rgb,null);assert.equal(s.devices[1].controllable,false);
 const r=await service.control({id:'wiz',on:false});assert.equal(r.device.state.on,false);assert.equal((await service.snapshot()).devices[0].state.on,false);service.close();
});
test('missing Tapo credentials do not spawn a helper or hide the working WiZ light',async()=>{
 let calls=0;const service=createDevices(config(),{wiz:async()=>({state:true,dimming:4,r:255,g:0,b:0}),tapo:()=>{calls++;throw Error('not configured');}});const s=await service.snapshot();assert.equal(s.devices[0].availability,'online');assert.equal(s.devices[2].availability,'unconfigured');assert.equal(calls,0);service.close();
});
test('polling coalesces, cache expiry probes again, and an outage retains history without displaying it as live',async()=>{
 let time=100000,calls=0,fail=false;const service=createDevices(config(),{now:()=>time,wiz:async()=>{calls++;if(fail)throw new ServiceError('Offline',504);return {state:true,r:255,g:0,b:0,dimming:4};}});
 const [a,b]=await Promise.all([service.snapshot(),service.snapshot()]);assert.equal(calls,1);assert.equal(a.devices[0].sampledAt,b.devices[0].sampledAt);time+=11000;fail=true;const s=await service.snapshot();assert.equal(calls,2);assert.equal(s.devices[0].availability,'offline');assert.deepEqual(s.devices[0].state.rgb,[255,0,0]);assert.equal(deviceNodes(s,{now:time})[0].light,false);service.close();
});
test('read-only flags, pending writes and cooldown prevent duplicate light actions',async()=>{
 const readonly=createDevices(makeConfig({},process.cwd(),false));await assert.rejects(readonly.control({id:'wiz',on:true}),e=>e.status===403);readonly.close();
 let resolve,commands=0,time=100000;const service=createDevices(config(),{now:()=>time,wiz:async(host,method)=>{if(method==='setPilot'){commands++;await new Promise(r=>resolve=r);return {success:true};}return {state:true,dimming:50,r:1,g:2,b:3};}});
 await service.snapshot();const action=service.control({id:'wiz',on:true});while(!resolve)await new Promise(r=>setImmediate(r));await assert.rejects(service.control({id:'wiz',on:true}),e=>e.status===409);resolve();await action;await assert.rejects(service.control({id:'wiz',on:true}),e=>e.status===409);assert.equal(commands,1);time+=1000;service.close();
});
test('audit must succeed before a light command and returned state comes from a post-write read',async()=>{
 let writes=0,reads=0,power=false;const service=createDevices(config(),{wiz:async(h,m,p)=>{if(m==='setPilot'){writes++;power=p.state;return {success:true};}reads++;return {state:power,r:12,g:34,b:56,dimming:70};}});
 await service.snapshot();await assert.rejects(service.control({id:'wiz',on:true},{before:()=>{throw Error('audit unavailable');}}));assert.equal(writes,0);
 const r=await service.control({id:'wiz',on:true});assert.equal(r.device.state.on,true);assert.equal(writes,1);assert.ok(reads>=2);service.close();
});
test('Tapo helper receives secrets via stdin, ignores stderr and exposes only sanitized failures',async()=>{
 const c={...config(),tapoUsername:'private@example.test',tapoPassword:'DO_NOT_EXPOSE'};let input,args,opts;
 const result=runTapo(c,null,{spawnProcess:(file,a,o)=>{args=a;opts=o;const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.kill=()=>{child.killed=true;};child.stdin.on('data',b=>input=(input||'')+b);child.stdin.on('finish',()=>{child.stdout.emit('data',Buffer.from(JSON.stringify({ok:false,code:'auth',error:'DO_NOT_EXPOSE'})));child.emit('close',0);});return child;}});
 await assert.rejects(result,e=>e.deviceCode==='auth'&&!e.message.includes('DO_NOT_EXPOSE'));assert.ok(input.includes('DO_NOT_EXPOSE'));assert.ok(!args.join(' ').includes('DO_NOT_EXPOSE'));assert.equal(opts.env.TAPO_PASSWORD,undefined);assert.equal(opts.stdio[2],'ignore');
});
test('device geometry stays finite, distinct in depth and neutral for missing/offline colors',async()=>{
 const service=createDevices(config(true)),report=await service.snapshot(),nodes=deviceNodes(report),g=devicesGeometry(nodes,{count:1200});assert.equal(g.entities.length,3);assert.equal(new Set(g.entities.map(n=>n.z)).size,3);assert.ok([...g.points,...g.lines].every(Number.isFinite));assert.equal(g.entities.find(n=>n.deviceID==='hue').light,false);
 report.devices[0].availability='offline';assert.equal(deviceNodes(report)[0].color,null);assert.equal(deviceNodes(report,{failed:true})[2].light,false);assert.throws(()=>validateDevices({...report,devices:[]}));service.close();
});
test('device HTTP reads are separate from server telemetry and controls require Origin/CSRF/schema',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'devices-http-')),c=makeConfig({},root,true),service=createDevices(c),server=createApp(c,{...demoProviders(),idrac:()=>new Promise(()=>{})},{automatic:false,devices:service});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;c.hosts.push('127.0.0.1:'+server.address().port);t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});});
 const r=await fetch(base+'/api/devices');assert.equal(r.status,200);assert.equal(validateDevices(await r.json()).devices.length,3);assert.equal((await fetch(base+'/api/devices?host=8.8.8.8')).status,400);assert.equal((await fetch(base+'/api/devices',{headers:{Origin:'https://evil.test'}})).status,403);
 const csrf=(await(await fetch(base+'/api/bootstrap')).json()).csrf;const post=(body,headers={})=>fetch(base+'/api/devices/control',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 assert.equal((await post({id:'wiz',on:false})).status,403);assert.equal((await post({id:'wiz',on:false},{Origin:base})).status,403);const headers={Origin:base,'X-CSRF-Token':csrf};assert.equal((await post({id:'hue',on:false},headers)).status,400);assert.equal((await post({id:'wiz',on:false,host:'8.8.8.8'},headers)).status,400);const changed=await post({id:'wiz',on:false},headers);assert.equal(changed.status,200);assert.equal((await changed.json()).device.state.on,false);const audit=await fs.readFile(path.join(root,'logs/audit.jsonl'),'utf8');assert.match(audit,/"kind":"light"/);assert.doesNotMatch(audit,/password|username|DO_NOT_EXPOSE/);
});

test('late polls cannot overwrite a more recently confirmed light change',()=>{const previous={devices:[{id:'wiz',checkedAt:30,state:{on:false}},{id:'hue',checkedAt:10},{id:'tapo',checkedAt:10}]},next={devices:[{id:'wiz',checkedAt:20,state:{on:true}},{id:'hue',checkedAt:40},{id:'tapo',checkedAt:40}]};assert.equal(mergeDevices(previous,next).devices[0].state.on,false);assert.equal(mergeDevices(previous,next).devices[1].checkedAt,40);});

test('Tapo control reuses a fresh status and confirms in a single bounded helper call',async()=>{let count=0;const c={...config(),tapoUsername:'fake',tapoPassword:'secret'},service=createDevices(c,{tapo:async(c,command)=>{count++;return {on:command?.on??true,brightness:70,rgb:[255,0,0],kelvin:null,mode:'color',effect:null};},wiz:async()=>({state:true,r:1,g:2,b:3})});await service.snapshot();await service.control({id:'tapo',on:false});assert.equal(count,2);assert.equal((await service.snapshot()).devices[2].state.on,false);service.close();});

// Regression from the real RGB-only WiZ string: temp:0 is not a valid white temperature.
test('WiZ RGB commands contain only applicable parameters and succeed on RGB-only firmware',async()=>{
 let params;const service=createDevices(config(),{wiz:async(h,m,p)=>{if(m==='setPilot'){params=p;assert.equal('temp' in p,false);assert.equal('sceneId' in p,false);return {success:true};}return {state:true,r:40,g:100,b:180,dimming:12};}});
 await service.snapshot();const r=await service.control({id:'wiz',rgb:[40,100,180],brightness:12});assert.deepEqual(params,{r:40,g:100,b:180,dimming:12});assert.equal(r.device.state.brightness,12);service.close();
});
test('Tapo authentication failures back off instead of repeatedly attempting login',async()=>{
 let time=100000,calls=0;const c={...config(),tapoUsername:'fake',tapoPassword:'PRIVATE_TEST_SECRET'};const service=createDevices(c,{now:()=>time,wiz:async()=>({state:true,dimming:4,r:255,g:0,b:0}),tapo:async()=>{calls++;const e=new ServiceError('Rejected',401);e.deviceCode='locked';throw e;}});
 const r=await service.snapshot();assert.equal(r.devices[2].availability,'auth');time+=20000;await service.snapshot();assert.equal(calls,1);time+=300000;await service.snapshot();assert.equal(calls,2);service.close();
});

test('WiZ retries a lost read response once but never repeats an unconfirmed write',async t=>{
 const socket=dgram.createSocket('udp4');await new Promise(resolve=>socket.bind(0,'127.0.0.1',resolve));t.after(()=>socket.close());let reads=0,writes=0;
 socket.on('message',(raw,remote)=>{const req=JSON.parse(raw);if(req.method==='setPilot'){writes++;return;}if(++reads===1)return;socket.send(Buffer.from(JSON.stringify({id:req.id,method:req.method,result:{state:true}})),remote.port,remote.address);});
 const options={port:socket.address().port};assert.equal((await wizRequest('127.0.0.1','getPilot',{},40,options)).state,true);assert.equal(reads,2);await assert.rejects(wizRequest('127.0.0.1','setPilot',{state:true},40,options));assert.equal(writes,1);
});
