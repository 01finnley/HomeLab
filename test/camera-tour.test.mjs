import test from 'node:test';
import assert from 'node:assert/strict';
import {LiveScene} from '../public/live-scene.mjs';
import {beginFlight,sampleFlight,flightTiming} from '../public/camera-flight.mjs';
const a={id:'a',kind:'file',x:130,y:-50,z:4},b={id:'b',kind:'file',x:-175,y:90,z:-3};
function fixture(){const s=Object.create(LiveScene.prototype);Object.assign(s,{canvas:{width:1280,height:720,dataset:{},getBoundingClientRect:()=>({width:390,height:844})},width:1280,height:720,eye:[180,200,790],target:[0,0,0],elapsed:5,time:0,last:1000,drawn:0,frames:0,noticeTime:0,geometry:{fileGalaxy:false,entities:[a,b]},entityMap:new Map([[a.id,a],[b.id,b]]),focus:a.id,overview:false,zoom:1,yaw:.24,pitch:.28,options:{quality:'eco',speed:'slow',presentation:'story',view:'files',scene:'galaxy'},projection:new Float32Array(16),gl:null,holdFlight:()=>false,onTick:()=>{},onFrame:()=>{},draw2D:()=>{},count:6000,paused:false});return s;}
test('story dialogs hold the SAME animation clock, while visual ambient time can keep moving',()=>{
 const s=fixture();s.holdFlight=()=>true;s.frame(1100);assert.equal(s.elapsed,5);assert.ok(s.time>0);
 s.holdFlight=()=>false;s.frame(1200);assert.ok(Math.abs(s.elapsed-5.1)<1e-9);
 s.paused=true;s.frame(1300);assert.ok(Math.abs(s.elapsed-5.1)<1e-9);
});
test('automatic selection happens before rendering and retains a user zoom',()=>{
 const s=fixture();s.zoom=1.7;s.geometry.fileGalaxy=true;s.geometry.fileIDs=new Map([['a',1],['b',2]]);s.geometry.files=[a,b];s.flight=beginFlight({node:a,next:b,eye:s.eye,target:s.target,time:0});s.elapsed=18.03;
 s.setFocus('b',true,{automatic:true});assert.equal(s.zoom,1.7);assert.equal(s.flight.startedAt,18);assert.equal(s.flight.incoming.id,'a');
 s.geometry.fileGalaxy=false;const calls=[];s.onTick=()=>calls.push('select');s.draw2D=()=>calls.push('draw');s.frame(1100);assert.deepEqual(calls,['select','draw']);
});
test('resizing a paused reading orbit recomposes the view for the new screen',()=>{
 const s=fixture();s.paused=true;s.flight=beginFlight({node:a,next:b,eye:s.eye,target:s.target,time:0});s.elapsed=9;globalThis.devicePixelRatio=1;try{s.resize();}finally{delete globalThis.devicePixelRatio;}assert.equal(s.width,390);assert.equal(s.height,844);
 const pose=sampleFlight(s.flight,9,390);assert.deepEqual(s.eye,pose.eye);assert.deepEqual(s.target,pose.target);assert.equal(s.dirty,true);
});
test('all orbit/transfer boundaries remain continuous and labels get a real reading window',()=>{
 const plan=beginFlight({node:a,next:b,eye:[180,200,790],target:[0,0,0]});
 for(const boundary of [flightTiming.arrival,flightTiming.departure]){const before=sampleFlight(plan,18*boundary-1e-6),after=sampleFlight(plan,18*boundary+1e-6);for(const key of ['eye','target'])assert.ok(Math.hypot(...before[key].map((v,i)=>v-after[key][i]))<.001);}
 for(const progress of [.23,.4,.6,.77]){const p=sampleFlight(plan,progress*18);assert.equal(p.phase,'reading');assert.equal(p.reveal,true);}
});
