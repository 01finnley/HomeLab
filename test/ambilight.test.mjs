import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ambilightSettings,validScreen,PHOTO_SCREEN,colourTarget,smoothColour} from '../public/ambilight-model.mjs';
import {createAmbilight} from '../server/ambilight.mjs';import {createDevices} from '../server/devices.mjs';import {makeConfig} from '../server/config.mjs';import {createPresence} from '../server/presence.mjs';import {createApp} from '../server/app.mjs';import {demoProviders,ServiceError} from '../server/providers.mjs';
const jpeg=fs.readFileSync(new URL('../server/demo-usb.jpg',import.meta.url));
function fixture(t,extra={}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ambilight-'));let at=100000,sourceAt=null,sequence=0,result={rgb:[20,130,220],luma:.4,coverage:1,width:1280,height:720},failure=null,available=true,amb;
 const c={...makeConfig({},root),devicesEnabled:true,devicesActions:true,cameraViewing:true,presenceUSBEnabled:true,ambilightEnabled:true,ambilightFPS:4,...extra},calls=[],state={on:true,brightness:67,rgb:[240,190,120],kelvin:null,effect:null,mode:'color'},token=Symbol('test');
 const devices={async inspect(id){assert.equal(id,'wiz');return {state};},claimWiz(){calls.push(['claim']);return {token,state:structuredClone(state)};},releaseWiz(v){assert.equal(v,token);calls.push(['release']);},async streamWiz(v,colour,options){assert.equal(v,token);assert.equal(options.guard?.()??true,true);calls.push([options.restore?'restore':'write',structuredClone(colour)]);if(failure)throw failure;},close(){}};
 const cameras={frame(id){assert.equal(id,'usb');return {jpeg,at:sourceAt??at,hash:String(sequence++)};}};
 const sampler={available:()=>available,async sample(){return structuredClone(result);},idle(){},close(){}};
 const init=()=>amb=createAmbilight(c,devices,cameras,{now:()=>at,sampler,automatic:false});init();
 t.after(async()=>{await amb.close();fs.rmSync(root,{recursive:true,force:true});});
 return {root,c,calls,devices,sampler,cameras,get amb(){return amb;},advance(ms=250){at+=ms;},set sample(r){result=r;},set sourceTime(n){sourceAt=n;},set failed(e){failure=e;},set available(v){available=v;},async restart(){await amb.close();init();},async calibrate(settings={}){return amb.configure({...ambilightSettings(),roi:PHOTO_SCREEN.map(p=>({...p})),frameAspect:1280/720,...settings});}};
}
const settle=()=>new Promise(r=>setImmediate(r));
test('screen calibration accepts convex ordered corners and rejects crossings, tiny selections, NaN and extra keys',()=>{
 assert.equal(validScreen(PHOTO_SCREEN),true);for(const q of [[PHOTO_SCREEN[0],PHOTO_SCREEN[2],PHOTO_SCREEN[1],PHOTO_SCREEN[3]],PHOTO_SCREEN.map(p=>({...p,x:NaN})),PHOTO_SCREEN.map(p=>({...p,extra:true})),[{x:0,y:0},{x:.01,y:0},{x:.01,y:.01},{x:0,y:.01}]])assert.equal(validScreen(q),false);
 for(const options of [{maxBrightness:101},{smoothingMS:0},{saturation:200},{followBrightness:'true'},{source:'tablet'},{target:'tapo'},{frameAspect:100}])assert.throws(()=>ambilightSettings(options));
});
test('colour conversion bounds brightness, suppresses black bars and eases hue/brightness without white flashes in dark scenes',()=>{
 const s=ambilightSettings({maxBrightness:40}),target=colourTarget({rgb:[5,20,200],luma:.1},s);assert.equal(Math.max(...target.rgb),255);assert.ok(target.brightness<=40&&target.brightness>=1);
 const dark=colourTarget({rgb:[0,0,0],luma:0},s),prior={rgb:[255,20,0],brightness:30};const eased=smoothColour(prior,dark,250,350);assert.deepEqual(eased.rgb,prior.rgb);assert.ok(eased.brightness<prior.brightness);const near=smoothColour(prior,{rgb:[0,0,255],brightness:40},250,350);assert.ok(near.rgb[0]>0&&near.rgb[2]>0);assert.throws(()=>colourTarget({rgb:[NaN,0,0],luma:1},s));
});
test('Ambilight never starts automatically; requires explicit calibration and server opt-in, and saves only settings',async t=>{
 const f=fixture(t);assert.equal(f.amb.snapshot().active,false);await assert.rejects(()=>f.amb.control({enabled:true}),e=>e.status===409);await f.calibrate();assert.equal(fs.statSync(path.join(f.root,'data/ambilight.json')).mode&0o777,0o600);await f.restart();assert.equal(f.amb.snapshot().calibrated,true);assert.equal(f.amb.snapshot().active,false);assert.ok(!fs.readFileSync(path.join(f.root,'data/ambilight.json'),'utf8').includes('jpeg'));
 for(const extra of [{ambilightEnabled:false},{devicesActions:false},{cameraViewing:false},{presenceUSBEnabled:false}]){const g=fixture(t,extra);await g.calibrate();await assert.rejects(()=>g.amb.control({enabled:true}));assert.equal(g.calls.length,0);}
 f.available=false;assert.equal(f.amb.snapshot().available,false);await assert.rejects(()=>f.amb.control({enabled:true}),/ambilight:setup/);
});
test('synchronization controls WiZ only, caps initial brightness and restores the prior state when disabled',async t=>{
 const f=fixture(t);await f.calibrate({maxBrightness:35});const report=await f.amb.control({enabled:true});assert.equal(report.target,'wiz');assert.equal(report.source,'usb');assert.equal(report.active,true);assert.equal(f.amb.blocked('wiz'),true);assert.equal(f.amb.blocked('tapo'),false);assert.ok(f.calls.find(c=>c[0]==='write')[1].brightness<=35);f.advance();await f.amb.tick();await f.amb.control({enabled:false});assert.equal(f.amb.snapshot().active,false);assert.equal(f.amb.blocked('wiz'),false);assert.equal(f.calls.at(-2)[0],'restore');assert.deepEqual(f.calls.at(-2)[1].rgb,[240,190,120]);assert.equal(f.calls.at(-1)[0],'release');
});
test('manual WiZ changes drain old work and release without restoring over the next command',async t=>{
 const f=fixture(t);await f.calibrate();await f.amb.control({enabled:true});await f.amb.stopForManual();assert.equal(f.calls.filter(c=>c[0]==='restore').length,0);assert.equal(f.amb.snapshot().active,false);f.advance();await f.amb.tick();assert.equal(f.calls.at(-1)[0],'release');
});
test('camera outages and image-format changes keep the requested mode waiting without stale writes',async t=>{
 const f=fixture(t);await f.calibrate();await f.amb.control({enabled:true});f.sourceTime=1;f.advance();await f.amb.tick();await settle();assert.equal(f.amb.snapshot().phase,'waiting');assert.equal(f.amb.snapshot().active,true);assert.equal(f.calls.some(c=>c[0]==='restore'),false);f.sourceTime=null;f.advance(9000);await f.amb.tick();assert.equal(f.amb.snapshot().phase,'active');
 const g=fixture(t);await g.calibrate();await g.amb.control({enabled:true});g.sample={rgb:[10,20,30],luma:.1,coverage:1,width:720,height:1280};g.advance();await g.amb.tick();await settle();assert.equal(g.amb.snapshot().active,true);assert.equal(g.amb.snapshot().phase,'waiting');assert.match(g.amb.snapshot().message,/Bildformat/);
});
test('a stalled analysis result cannot write after manual stop; repeated frame timestamps do not deadlock the loop',async t=>{
 const f=fixture(t);await f.calibrate();await f.amb.control({enabled:true});f.sourceTime=100000;await f.amb.tick();await f.amb.tick();f.sourceTime=null;f.advance();await f.amb.tick();
 let finish;f.sampler.sample=()=>new Promise(r=>finish=r);f.advance();const tick=f.amb.tick();await settle();const stop=f.amb.stopForManual();const before=f.calls.filter(c=>c[0]==='write').length;finish({rgb:[255,0,0],luma:.4,width:1280,height:720});await tick;await stop;assert.equal(f.calls.filter(c=>c[0]==='write').length,before);assert.equal(f.amb.snapshot().active,false);
});
test('bad calibration and corrupted/symlink stores fail without overwriting existing files',async t=>{
 const f=fixture(t);await assert.rejects(()=>f.amb.configure({roi:[]}),e=>e.status===400);await f.calibrate();await f.amb.control({enabled:true});await assert.rejects(()=>f.calibrate(),e=>e.status===409);await f.amb.control({enabled:false});
 const file=path.join(f.root,'data/ambilight.json');fs.writeFileSync(file,'{broken');await f.restart();assert.equal(f.amb.snapshot().available,false);await assert.rejects(()=>f.calibrate());assert.equal(fs.readFileSync(file,'utf8'),'{broken');
 const g=fixture(t);await g.calibrate();await g.amb.close();const outside=path.join(g.root,'private.json');fs.writeFileSync(outside,'PRIVATE');fs.unlinkSync(path.join(g.root,'data/ambilight.json'));fs.symlinkSync(outside,path.join(g.root,'data/ambilight.json'));await g.restart();assert.equal(g.amb.snapshot().available,false);assert.equal(fs.readFileSync(outside,'utf8'),'PRIVATE');
});
test('unconfirmed writes keep synchronization enabled and a failed manual restore still releases WiZ',async t=>{
 const f=fixture(t);await f.calibrate();await f.amb.control({enabled:true});f.failed=new ServiceError('WiZ nicht erreichbar.',504);f.sample={rgb:[255,5,5],luma:1,coverage:1,width:1280,height:720};f.advance(1000);await f.amb.tick();await settle();assert.equal(f.amb.snapshot().active,true);assert.equal(f.amb.snapshot().phase,'waiting');assert.match(f.amb.snapshot().message,/nicht erreichbar/);await f.amb.control({enabled:false});assert.equal(f.amb.snapshot().phase,'fault');assert.match(f.amb.snapshot().message,/nicht vollständig bestätigt/);assert.equal(f.calls.at(-1)[0],'release');
});
test('fast WiZ path is reserved, ACK-based, bounded and separate from Tapo/manual controls',async()=>{
 let at=100000,tapoCalls=0;const writes=[];const c={...makeConfig(),devicesEnabled:true,devicesActions:true,tapoUsername:'fake',tapoPassword:'fake'};
 const d=createDevices(c,{now:()=>at,wiz:async(host,method,params,timeout)=>{if(method==='getPilot')return {state:true,dimming:70,r:255,g:40,b:0};writes.push({params,timeout});return {success:true};},tapo:async()=>{tapoCalls++;return {on:true,brightness:50,rgb:[255,255,255],kelvin:null,effect:null,mode:'color'};}});
 await d.inspect('wiz');const {token,state}=d.claimWiz();await d.streamWiz(token,{rgb:[10,30,255],brightness:25});assert.deepEqual(writes[0].params,{state:true,dimming:25,r:10,g:30,b:255});assert.equal(writes[0].timeout,650);assert.equal(tapoCalls,0);await assert.rejects(()=>d.control({id:'wiz',on:false}),e=>e.status===409);await assert.rejects(()=>d.streamWiz(token,{rgb:[255,0,0],brightness:30}),e=>e.status===409);at+=250;await assert.rejects(()=>d.streamWiz(token,{rgb:[255,0,0],brightness:30},{guard:()=>false}),e=>e.status===409);await d.streamWiz(token,state,{restore:true});d.releaseWiz(token);at+=1000;await d.control({id:'wiz',on:false});assert.equal(writes.at(-1).params.state,false);d.close();
});
test('presence automation skips only the reserved WiZ and still operates Tapo',async()=>{
 let at=100000;const writes=[];const c={...makeConfig(),demo:true,devicesEnabled:true,devicesActions:true,presenceEnabled:true,presenceActions:true};const devices={async inspect(id){return {availability:'online',controllable:true,state:{on:false,brightness:60}};},async control(cmd){writes.push(cmd);}};
 const p=createPresence(c,devices,{now:()=>at,blocked:id=>id==='wiz'});await p.tick();at+=1000;await p.tick();assert.ok(writes.length>0);assert.ok(writes.every(c=>c.id==='tapo'));p.close();
});
test('Ambilight routes share LAN/Host/Origin/CSRF guards, reject arbitrary sources and expose no pixel data',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ambilight-http-'));fs.cpSync(new URL('../public',import.meta.url),path.join(root,'public'),{recursive:true});const c=makeConfig({},root,true),server=createApp(c,demoProviders(),{automatic:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;c.hosts.push(new URL(base).host);t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await server.finalize();fs.rmSync(root,{recursive:true,force:true});});
 for(const route of ['/ambilight','/ambilight/','/ambilight.js','/ambilight.css','/ambilight-model.mjs'])assert.equal((await fetch(base+route)).status,200);
 let r=await fetch(base+'/api/ambilight');assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);assert.ok(!JSON.stringify(await r.json()).includes('jpeg'));assert.equal((await fetch(base+'/api/ambilight?source=tablet')).status,400);
 const boot=await(await fetch(base+'/api/bootstrap')).json(),headers={Origin:base,'Content-Type':'application/json','X-CSRF-Token':boot.csrf},post=(route,value,h=headers)=>fetch(base+route,{method:'POST',headers:h,body:JSON.stringify(value)});
 assert.equal((await post('/api/ambilight/control',{enabled:true},{'Content-Type':'application/json'})).status,403);assert.equal((await post('/api/ambilight/control',{enabled:true},{...headers,Origin:'http://evil.invalid'})).status,403);
 for(const value of [{enabled:true,target:'tapo'},{enabled:'true'},null,[]])assert.equal((await post('/api/ambilight/control',value)).status,400);
 assert.equal((await post('/api/ambilight/settings',{...ambilightSettings(),roi:PHOTO_SCREEN.map(p=>({...p})),frameAspect:960/540})).status,200);
 r=await post('/api/ambilight/white',{});assert.equal(r.status,200);assert.ok((await r.json()).settings.whiteBalance.some(v=>v!==1));assert.equal((await post('/api/ambilight/white',{source:'tablet'})).status,400);
 r=await post('/api/ambilight/detect',{});assert.equal(r.status,200);assert.ok((await r.json()).candidates.every(c=>validScreen(c.roi)));
 for(let i=0;i<30;i++){r=await post('/api/ambilight/control',{enabled:true});if(r.status===200)break;await new Promise(r=>setTimeout(r,150));}assert.equal(r.status,200);assert.equal((await r.json()).active,true);
 await fetch(base+'/api/devices');r=await post('/api/devices/control',{id:'tapo',on:false});assert.equal(r.status,200);assert.equal((await(await fetch(base+'/api/ambilight')).json()).active,true);
 r=await post('/api/devices/control',{id:'wiz',on:false});assert.equal(r.status,200);assert.equal((await(await fetch(base+'/api/ambilight')).json()).active,false);await post('/api/ambilight/settings',{...ambilightSettings(),roi:PHOTO_SCREEN.map(p=>({...p})),frameAspect:960/540,panels:true});r=await post('/api/ambilight/control',{enabled:true});assert.equal(r.status,200);assert.equal((await r.json()).targets.length,2);assert.equal((await post('/api/ambilight/white',{})).status,409);r=await post('/api/devices/control',{id:'lsc',on:false});assert.equal(r.status,200);assert.equal((await(await fetch(base+'/api/ambilight')).json()).active,false);assert.equal((await fetch(base+'/data/demo-ambilight.json')).status,404);assert.equal((await fetch(base+'/server/ambilight.mjs')).status,404);
});

test('concurrent screen detection cannot cancel another request or race calibration/start',async t=>{
 const f=fixture(t);await f.calibrate();let finish,idles=0;f.sampler.sample=()=>new Promise(r=>finish=r);f.sampler.idle=()=>idles++;const detect=f.amb.detect();await settle();await assert.rejects(()=>f.amb.detect(),e=>e.status===409);await assert.rejects(()=>f.amb.control({enabled:true}),e=>e.status===409);await assert.rejects(()=>f.calibrate(),e=>e.status===409);assert.equal(idles,0);finish({rgb:[20,30,40],luma:.1,width:1280,height:720,candidates:[]});assert.deepEqual((await detect).candidates,[]);assert.equal(idles,1);await f.calibrate();
});
