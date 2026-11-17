import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createAudioActivity,createPresenceAudio} from '../server/presence-audio.mjs';
import {createPresence} from '../server/presence.mjs';
import {makeConfig} from '../server/config.mjs';
import {roomPresenceModel} from '../public/room-tour.mjs';

test('audio uses calibrated transient levels; a steady fan/music signal cannot create activity',()=>{
 let now=100000;const a=createAudioActivity({now:()=>now});
 for(let i=0;i<25;i++){a.ingest({ok:true,db:-31,peak:-29});now+=1000;}
 assert.equal(a.snapshot().status,'ready');assert.equal(a.snapshot().lastActivityAt,null);
 for(let i=0;i<25;i++){a.ingest({ok:true,db:-65,peak:-60});now+=1000;}
 a.ingest({ok:true,db:-27,peak:-22});now+=1000;a.ingest({ok:true,db:-65,peak:-63});now+=1000;a.ingest({ok:true,db:-26,peak:-20});
 assert.equal(a.snapshot().lastActivityAt,now);now+=7000;assert.equal(a.snapshot().status,'unavailable');assert.equal(a.snapshot().lastActivityAt,null);
});
test('invalid levels and helper floods never count as multiple independent bursts',()=>{
 let now=0;const a=createAudioActivity({now:()=>now});for(let i=0;i<7;i++){a.ingest({ok:true,db:-65,peak:-60});now+=1000;}
 for(let i=0;i<100;i++)a.ingest({ok:true,db:-20,peak:-8});assert.equal(a.snapshot().lastActivityAt,null);
 a.ingest({ok:true,db:100,peak:0});assert.equal(a.snapshot().status,'unavailable');assert.equal(a.snapshot().lastActivityAt,null);
});
test('microphone defaults off; demo never starts a capture process even with opt-in',()=>{
 assert.equal(makeConfig().presenceAudioEnabled,false);assert.equal(makeConfig({PRESENCE_AUDIO_ENABLED:'true'},'.',true).presenceAudioEnabled,false);
 for(const c of [makeConfig(),{...makeConfig(),demo:true,presenceEnabled:true,presenceAudioEnabled:true}]){const a=createPresenceAudio(c,{spawnProcess:()=>{throw Error('must not capture');}});a.start();assert.equal(a.snapshot().enabled,false);a.close();}
 assert.throws(()=>makeConfig({PRESENCE_AUDIO_THRESHOLD_DB:'-200'}));assert.throws(()=>makeConfig({PRESENCE_AUDIO_DEVICE_UID:'bad\nuid'}));
});
test('audio helper receives fixed argv, no shell or credentials; permission failure is visible and shutdown terminates it',()=>{
 let child,args,options;const c={...makeConfig(),presenceEnabled:true,presenceAudioEnabled:true,presenceAudioDeviceUID:'usb input'};
 const a=createPresenceAudio(c,{spawnProcess:(file,argv,o)=>{assert.equal(file,c.presenceAudioHelper);args=argv;options=o;child=new EventEmitter();child.stdout=new PassThrough();child.kill=()=>{child.killed=true;};return child;}});
 a.start();assert.deepEqual(args,['--run','--device','usb input']);assert.equal(options.shell,undefined);assert.deepEqual(options.env,{PATH:'/usr/bin:/bin'});
 child.stdout.write('{"ok":false,"code":"permission"}\n');assert.equal(a.snapshot().status,'permission');a.close();assert.equal(child.killed,true);
});
function fixture(){
 let now=100000,confidence=.95,activity=null,image=0,failed=false;const commands=[],devices={inspect:async id=>({id,availability:'online',controllable:true,state:{on:false,brightness:70}}),control:async command=>commands.push(command)};
 const audio={snapshot:()=>({enabled:true,status:'ready',lastActivityAt:activity}),start(){},close(){}};
 const service=createPresence({...makeConfig(),presenceEnabled:true,presenceActions:true,devicesEnabled:true,devicesActions:true,presenceTargets:['wiz']},devices,{now:()=>now,audio,frame:async()=>{if(failed)throw Error('outage');return {jpeg:Buffer.from('jpeg'),hash:String(image++)};},detect:async()=>({confidence,persons:confidence?1:0,brightness:.4,contrast:.2,boxes:[{x:.4,y:.2,width:.2,height:.4,confidence}]})});
 return {service,commands,advance(n=1000){now+=n;},empty(){confidence=0;},noise(){activity=now;},fail(){failed=true;}};
}
test('sound alone cannot create presence or turn on lights',async()=>{
 const f=fixture();f.empty();for(let i=0;i<25;i++){f.noise();await f.service.tick();f.advance();}
 assert.equal(f.service.snapshot().occupancy,'empty');assert.equal(f.commands.length,0);f.service.close();
});
test('audio bridges a recent visual detection without a fabricated fog position; hard cap prevents indefinite TV holds',async()=>{
 const f=fixture();await f.service.tick();f.advance();await f.service.tick();assert.equal(f.commands.length,1);f.empty();
 for(let i=0;i<44;i++){f.advance();f.noise();await f.service.tick();assert.equal(f.service.snapshot().occupancy,'likely');assert.deepEqual(f.service.snapshot().positions,[]);}
 f.advance(2000);f.noise();await f.service.tick();assert.equal(f.service.snapshot().occupancy,'empty');
 const m=roomPresenceModel({...f.service.snapshot(),occupancy:'likely'},{now:f.service.snapshot().checkedAt});assert.equal(m.label,'Anwesenheit vermutet');assert.deepEqual(m.positions,[]);f.service.close();
});
test('camera outage remains unknown despite sound; audio never bypasses camera safety',async()=>{
 const f=fixture();await f.service.tick();f.advance();await f.service.tick();f.noise();f.fail();await f.service.tick();assert.equal(f.service.snapshot().occupancy,'unknown');assert.equal(f.commands.length,1);f.service.close();
});
