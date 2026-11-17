import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createFrameBuffer,jpegDimensions} from '../server/camera-buffer.mjs';
import {createCameraHub} from '../server/camera-hub.mjs';
import {startTabletStream} from '../server/camera-stream.mjs';
import {makeConfig} from '../server/config.mjs';
import {createApp} from '../server/app.mjs';
import {demoProviders} from '../server/providers.mjs';
import {cameraNodes,playbackDelay,validateCameras} from '../public/camera-model.mjs';
import {devicesGeometry} from '../public/devices-scene.mjs';
const jpeg=await fs.readFile(new URL('../server/demo-tablet.jpg',import.meta.url));
test('frame buffer expires images after 30 seconds, supports timestamps and never invents missing history',()=>{
 let now=100000;const b=createFrameBuffer({now:()=>now,fps:5});for(let i=0;i<170;i++){b.push(jpeg);now+=200;}
 const s=b.stats();assert.ok(s.frames<=151);assert.ok(s.oldestAt>=now-30000);assert.equal(s.bufferSeconds,30);assert.equal(b.select(now-20000).at,now-20000);assert.equal(b.select(now-60000),null);
 now+=31000;assert.equal(b.stats().frames,0);assert.equal(b.select(),null);b.clear();assert.equal(b.stats().bytes,0);
});
test('frame buffer rejects corrupt/oversize JPEGs and adapts frame rate to bounded memory',()=>{
 let now=100000;const b=createFrameBuffer({now:()=>now,maxBytes:jpeg.length*32,fps:8});for(let i=0;i<400;i++){b.push(jpeg);now+=100;}
 assert.ok(b.stats().bytes<=jpeg.length*32);assert.ok(b.stats().bufferSeconds>=28);assert.equal(b.push(Buffer.from('not a JPEG')),false);assert.equal(b.push(jpeg,now+10000),false);assert.equal(b.push(jpeg,now-10000),false);
 assert.deepEqual(jpegDimensions(jpeg),{width:1920,height:1080});assert.equal(jpegDimensions(Buffer.alloc(20)),null);
});
function hubFixture(){let now=100000,tabletReceiver,usbReceiver,closed=0,starts=0;
 const c={...makeConfig({PRESENCE_ENABLED:'true',PRESENCE_USB_ENABLED:'true',PRESENCE_USB_DEVICE_UID:'fixture'}),demo:false};
 const hub=createCameraHub(c,{now:()=>now,tablet:(c,handlers)=>{tabletReceiver=handlers.onFrame;starts++;return {close(){closed++;}};},usbFactory:(c,handlers)=>{usbReceiver=handlers.onFrame;return {start(){starts++;},snapshot:()=>({status:'waiting'}),close(){closed++;}};}});
 return {hub,c,advance(n=200){now+=n;},send(){tabletReceiver({jpeg,at:now});usbReceiver({jpeg,at:now});},get now(){return now;},get starts(){return starts;},get closed(){return closed;}};
}
test('one shared capture feeds presence, live and replay; viewer subscriptions do not start extra cameras',()=>{
 const f=hubFixture();f.hub.start();f.hub.start();f.send();assert.equal(f.starts,2);assert.equal(f.hub.frame('tablet').jpeg,jpeg);assert.equal(f.hub.image('usb').jpeg,jpeg);
 assert.throws(()=>f.hub.image('tablet',{delay:30}),/puffer/i);for(let i=0;i<160;i++){f.advance();f.send();}
 assert.ok(Math.abs(f.hub.image('tablet',{delay:30}).at-(f.now-30000))<=1000);const r=validateCameras(f.hub.snapshot());assert.equal(r.cameras.length,2);assert.equal(cameraNodes(r).length,2);assert.equal(playbackDelay(80,r.cameras[0]),30);
 assert.equal(devicesGeometry(cameraNodes(r)).entities.length,2);assert.equal(devicesGeometry(cameraNodes(r),{roomMode:'cosmos'}).entities.length,2);
 f.advance(4000);assert.throws(()=>f.hub.frame('usb'),/aktuelles Bild/);assert.throws(()=>f.hub.image('tablet'),/veraltet/);assert.ok(f.hub.image('tablet',{at:f.now-5000}));f.hub.close();assert.equal(f.closed,2);assert.equal(f.hub.snapshot().cameras[0].frames,0);
});
test('viewing defaults to presence opt-in, can be disabled independently and never captures real hardware in demo',()=>{
 assert.equal(makeConfig().cameraViewing,false);assert.equal(makeConfig({PRESENCE_ENABLED:'true'}).cameraViewing,true);assert.equal(makeConfig({PRESENCE_ENABLED:'true',CAMERA_VIEW_ENABLED:'false'}).cameraViewing,false);
 assert.throws(()=>makeConfig({CAMERA_FPS:'60'}));assert.throws(()=>makeConfig({CAMERA_BUFFER_MIB:'2048'}));
 const hub=createCameraHub(makeConfig({},process.cwd(),true),{tablet:()=>assert.fail('real tablet'),usbFactory:()=>assert.fail('real USB')});hub.start();assert.equal(hub.snapshot().demo,true);assert.equal(hub.snapshot().cameras.every(c=>c.status==='ready'),true);hub.close();
});
test('persistent tablet parser shares fragmented MJPEG frames, rejects redirects and closes the underlying connection',()=>{
 let response,request,received=0,destroyed=0;const capture=startTabletStream(makeConfig(),{transport:{get(url,options,callback){request=new EventEmitter();request.destroy=()=>destroyed++;response=new PassThrough();response.statusCode=200;response.headers={'content-type':'multipart/x-mixed-replace; boundary=x'};response.destroy=()=>destroyed++;queueMicrotask(()=>callback(response));return request;}},onFrame:()=>received++});
 return new Promise(resolve=>queueMicrotask(()=>{response.write(Buffer.concat([Buffer.from('--x\r\nContent-Type: image/jpeg\r\n\r\n'),jpeg.subarray(0,100)]));response.write(Buffer.concat([jpeg.subarray(100),Buffer.from('\r\n--x\r\n\r\n'),jpeg]));assert.equal(received,2);capture.close();assert.ok(destroyed>=2);resolve();}));
});
test('camera images/stream use LAN, Host, Origin, no-store and fixed IDs; shutdown also ends open viewers',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'camera-http-')),f=hubFixture();f.hub.start();f.send();for(let i=0;i<160;i++){f.advance();f.send();}
 const c={...makeConfig({},root),devicesEnabled:false},server=createApp(c,demoProviders(),{automatic:false,cameras:f.hub});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;c.hosts.push('127.0.0.1:'+server.address().port);
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});});
 const r=await fetch(base+'/api/cameras');assert.equal(r.status,200);const report=await r.json();assert.equal(report.cameras.length,2);assert.ok(!JSON.stringify(report).includes('fixture'));
 const frame=await fetch(base+'/api/cameras/tablet/frame?delay=30');assert.equal(frame.status,200);assert.equal(frame.headers.get('content-type'),'image/jpeg');assert.equal(frame.headers.get('cross-origin-resource-policy'),'same-origin');assert.ok(frame.headers.get('cache-control').includes('no-store'));assert.deepEqual(Buffer.from(await frame.arrayBuffer()),jpeg);
 for(const query of ['delay=31','delay=-1','at=2&delay=1','url=http://example.org','delay=0&delay=1'])assert.equal((await fetch(base+'/api/cameras/tablet/frame?'+query)).status,400);
 assert.equal((await fetch(base+'/api/cameras/tablet/frame?at=1')).status,410);assert.equal((await fetch(base+'/api/cameras/other/frame')).status,404);assert.equal((await fetch(base+'/api/cameras/tablet/frame',{headers:{Origin:'http://evil.invalid'}})).status,403);
 // Finite browser frames have their own bounded budget and never consume action requests.
 for(let i=0;i<190;i++){const r=await fetch(base+'/api/cameras/tablet/frame?v='+i);assert.equal(r.status,200);await r.arrayBuffer();}
 assert.equal((await fetch(base+'/api/cameras')).status,200);
 for(const query of ['v=-1','v=NaN','v=1&v=2','v=9007199254740992','at=2&delay=1&v=3'])assert.equal((await fetch(base+'/api/cameras/tablet/frame?'+query)).status,400);
 const control=new AbortController(),stream=await fetch(base+'/api/cameras/tablet/stream',{signal:control.signal});assert.equal(stream.status,200);assert.ok(stream.headers.get('content-type').startsWith('multipart/'));const reader=stream.body.getReader();const chunk=await reader.read();assert.ok(chunk.value.length>0);control.abort();await new Promise(r=>setTimeout(r,20));
 const clients=[];for(let i=0;i<4;i++){const abort=new AbortController();const response=await fetch(base+'/api/cameras/tablet/stream',{signal:abort.signal});assert.equal(response.status,200);clients.push(abort);}
 assert.equal((await fetch(base+'/api/cameras/usb/stream')).status,429);for(const abort of clients)abort.abort();
});
