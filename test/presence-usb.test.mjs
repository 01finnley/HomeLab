import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {makeConfig} from '../server/config.mjs';
import {createUSBCamera,fuseCameraDetections} from '../server/presence-usb.mjs';
import {createPresence} from '../server/presence.mjs';
const result=(confidence=0)=>({confidence,persons:confidence>=.6?1:0,brightness:.4,contrast:.2,boxes:[{x:.4,y:.2,width:.2,height:.4,confidence}]});
test('USB capture is opt-in, requires an explicit local camera UID and is always disabled in demo',()=>{
 assert.equal(makeConfig().presenceUSBEnabled,false);assert.throws(()=>makeConfig({PRESENCE_USB_ENABLED:'true'}));assert.throws(()=>makeConfig({PRESENCE_USB_DEVICE_UID:'bad\nUID'}));
 const c=makeConfig({PRESENCE_USB_ENABLED:'true'},'.',true);assert.equal(c.presenceUSBEnabled,false);const usb=createUSBCamera(c,{spawnProcess:()=>assert.fail('demo capture')});usb.start();assert.equal(usb.snapshot().enabled,false);usb.close();
});
test('USB helper uses fixed arguments, holds a bounded fresh JPEG only in memory and rejects stale/duplicate/invalid frames',async()=>{
 let now=10000,child,argv;const c=makeConfig({PRESENCE_ENABLED:'true',PRESENCE_USB_ENABLED:'true',PRESENCE_USB_DEVICE_UID:'Logitech UID'}),usb=createUSBCamera(c,{now:()=>now,spawnProcess:(file,args,options)=>{assert.equal(file,c.presenceUSBHelper);argv=args;assert.equal(options.shell,undefined);child=new EventEmitter();child.stdout=new PassThrough();child.kill=()=>child.killed=true;return child;}});
 usb.start();assert.deepEqual(argv,['--run','--device','Logitech UID','--fps','5']);const jpeg=Buffer.from([255,216,5,6,255,217]);child.stdout.write(JSON.stringify({ok:true,sequence:1,jpeg:jpeg.toString('base64')})+'\n');assert.deepEqual((await usb.frame()).jpeg,jpeg);
 now+=4000;await assert.rejects(usb.frame(),/aktuelles Bild/);assert.equal(usb.snapshot().status,'stale');
 child.stdout.write(JSON.stringify({ok:true,sequence:1,jpeg:jpeg.toString('base64')})+'\n');await assert.rejects(usb.frame());
 child.stdout.write('{"ok":false,"code":"permission"}\n');assert.equal(usb.snapshot().status,'permission');await assert.rejects(usb.frame(),/Freigabe/);usb.close();assert.equal(child.killed,true);
});
test('either current angle can confirm presence but absence needs both valid empty images; no duplicate fog for one person',()=>{
 const empty={id:'tablet',result:result()},positive={id:'usb',result:result(.9),positions:[{x:3,z:5,confidence:.9}]},broken={id:'tablet',error:Error('tablet unavailable')};
 assert.equal(fuseCameraDetections([empty,positive]).confidence,.9);assert.equal(fuseCameraDetections([broken,positive]).persons,1);
 assert.equal(fuseCameraDetections([empty,{id:'usb',result:result()}]).confidence,0);assert.throws(()=>fuseCameraDetections([empty,{id:'usb',error:Error('USB unavailable')}]));
 assert.throws(()=>fuseCameraDetections([empty,{id:'usb',result:{...result(),brightness:0}}]));assert.equal(fuseCameraDetections([{...empty,result:result(.3)},{id:'usb',result:result()}]).confidence,.3);
 const both=fuseCameraDetections([{...positive,result:result(.7),positions:[{x:60,z:50}]},positive]);assert.deepEqual(both.positions,positive.positions);
});
test('a USB-only sighting can switch on, and losing USB cannot accumulate absence while tablet is empty',async()=>{
 let now=100000,image=0,confidence=.95,failed=false;const commands=[],devices={inspect:async id=>({id,availability:'online',controllable:true,state:{on:false,brightness:70}}),control:async value=>commands.push(value)};
 const c=makeConfig({PRESENCE_ENABLED:'true',PRESENCE_USB_ENABLED:'true',PRESENCE_USB_DEVICE_UID:'fixture',PRESENCE_ACTIONS_ENABLED:'true',DEVICES_ACTIONS_ENABLED:'true',PRESENCE_TARGETS:'wiz'});
 const usb={frame:async()=>{if(failed)throw Error('camera missing');return {jpeg:Buffer.from('usb'),hash:String(image++)};},start(){},close(){}};
 const service=createPresence(c,devices,{now:()=>now,usb,frame:async()=>({jpeg:Buffer.from('tablet'),hash:String(image++)}),detect:async(c,jpeg)=>result(jpeg.toString()==='usb'?confidence:0)});
 await service.tick();now+=1000;await service.tick();assert.equal(service.snapshot().occupancy,'present');assert.equal(commands.length,1);assert.equal(service.snapshot().cameras.length,2);assert.equal(service.snapshot().positions.length,1);
 failed=true;confidence=0;for(let i=0;i<20;i++){now+=1000;await service.tick();}
 assert.equal(service.snapshot().occupancy,'unknown');assert.equal(service.snapshot().absenceSeconds,0);assert.equal(commands.length,1);service.close();
});

test('a cached USB image cannot prove presence or absence after another camera delays the combined cycle',async()=>{
 let now=100000;const c=makeConfig({PRESENCE_ENABLED:'true',PRESENCE_USB_ENABLED:'true',PRESENCE_USB_DEVICE_UID:'fixture'});
 const usb={frame:async()=>({jpeg:Buffer.from('usb'),hash:'usb',at:now-9000}),start(){},close(){}};
 const service=createPresence(c,{},{now:()=>now,usb,frame:async()=>({jpeg:Buffer.from('tablet'),hash:'tablet'}),detect:async(c,jpeg)=>result(jpeg.toString()==='usb'?.9:0)});
 await service.tick();assert.equal(service.snapshot().occupancy,'unknown');assert.equal(service.snapshot().cameras.find(r=>r.id==='usb').status,'unavailable');service.close();
});
