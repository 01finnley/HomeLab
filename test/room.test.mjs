import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRoomModel,roomAnchors} from '../public/room-model.mjs';
import {devicesGeometry} from '../public/devices-scene.mjs';
import {deviceNodes} from '../public/devices-data.mjs';
import {LiveScene} from '../public/live-scene.mjs';
import {RoomRenderer} from '../public/room-renderer.mjs';
const nodes=()=>deviceNodes({devices:[{id:'wiz',availability:'online',sampledAt:Date.now(),state:{on:true,rgb:[255,0,0],brightness:4}},{id:'tapo',availability:'online',sampledAt:Date.now(),state:{on:true,rgb:[0,80,255],brightness:100}}]});
test('room contains the photographed architectural landmarks and bounded finite mesh buffers',()=>{
 const m=buildRoomModel(nodes());for(const name of ['floor','bed-frame','desk','monitor','window-glass','radiator','projector-screen','media-console','cabinet','chair-back','door-lintel','cloud-ceiling','tapo-bulb','wiz-front'])assert.ok(m.objects.some(o=>o.id===name),name);
 assert.equal(m.solids.length%36,0);assert.equal(m.glass.length%36,0);assert.equal(m.edges.length%12,0);assert.ok(m.solids.length/12<50000);for(const buffer of [m.solids,m.glass,m.edges])for(const v of buffer)assert.ok(Number.isFinite(v));
 assert.ok(roomAnchors.tapo.y>roomAnchors.wiz.y);assert.ok(roomAnchors.hue.y>roomAnchors.tapo.y);
});
test('room reflections follow reported light states and unknown, off or stale lights contribute no light',()=>{
 const n=nodes(),m=buildRoomModel(n);assert.deepEqual(m.lights.find(l=>l.id==='wiz').color,[1,0,0]);assert.equal(m.lights.find(l=>l.id==='wiz').level,.04);assert.equal(m.lights.find(l=>l.id==='hue').on,false);
 const off=n.map(v=>({...v,light:false})),dark=buildRoomModel(off);assert.ok(dark.lights.every(l=>l.level===0&&l.color.every(x=>x===0)));assert.ok(dark.solids.length>0);
});
test('ceiling is removable without losing the room or any controllable light; cosmic view remains available',()=>{
 const n=nodes(),before=JSON.stringify(n),g=devicesGeometry(n,{roomCeiling:false});assert.ok(g.room);assert.equal(g.entities.length,3);assert.ok(!g.room.objects.some(o=>o.id==='cloud'));
 const cosmic=devicesGeometry(n,{roomMode:'cosmos',count:1200});assert.equal(cosmic.room,undefined);assert.equal(cosmic.entities.length,3);assert.ok(cosmic.lines.length>0);assert.equal(JSON.stringify(n),before);
});
test('room rendering restores depth and blend state and disposes its graphics resources',()=>{
 const calls=[],gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>0,createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),SRC_ALPHA:1,ONE:2,ONE_MINUS_SRC_ALPHA:3,DEPTH_TEST:4}, {get(t,k){return k in t?t[k]:(...args)=>calls.push([k,...args]);}});
 const r=new RoomRenderer(gl);r.setData(buildRoomModel(nodes(),{ceiling:false}));r.draw(new Float32Array(16));assert.ok(calls.some(c=>c[0]==='disable'&&c[1]===gl.DEPTH_TEST));assert.deepEqual(calls.filter(c=>c[0]==='blendFunc').at(-1),['blendFunc',gl.SRC_ALPHA,gl.ONE]);assert.deepEqual(calls.filter(c=>c[0]==='depthMask').at(-1),['depthMask',true]);r.dispose();assert.equal(calls.filter(c=>c[0]==='deleteBuffer').length,3);assert.equal(calls.filter(c=>c[0]==='deleteProgram').length,2);
});

test('room camera presets do not change the camera of the file galaxy or other chapters',()=>{
 const s=Object.create(LiveScene.prototype);Object.assign(s,{options:{view:'files',roomMode:'room'},yaw:.12,pitch:.28,zoom:1.3,rebuild(){},resize(){}});
 s.setOptions({view:'devices',roomMode:'room'});s.setRoomCamera('plan');assert.equal(s.pitch,1.38);s.setOptions({view:'files',roomMode:'room'});assert.equal(s.yaw,.12);assert.equal(s.pitch,.28);assert.equal(s.zoom,1.3);
});

// Photo revision: protect orientation and relative heights rather than individual triangles.
test('measured room is 3.20 by 3.60 m, bed is crosswise and furnishings have realistic heights',()=>{
 const m=buildRoomModel(nodes()),find=id=>m.objects.find(o=>o.id===id),bed=find('bed-frame'),desk=find('desk'),shelf=find('desk-shelf'),monitor=find('monitor'),mirror=find('mirror');
 assert.equal(m.layout.width,320);assert.equal(m.layout.depth,360);assert.equal(m.layout.knee-m.layout.floor,110);assert.equal(m.layout.bed.length,200);assert.equal(m.layout.bed.width,100);assert.equal(m.layout.bed.rotation,90);assert.ok(bed.size[0]>bed.size[2]);assert.equal(desk.size[0],120);
 const monitorTop=monitor.center[1]+monitor.size[1]/2,shelfBottom=shelf.center[1]-shelf.size[1]/2;
 assert.ok(shelfBottom>monitorTop&&shelfBottom-monitorTop<15);assert.ok(mirror.center[1]-mirror.size[1]/2>shelf.center[1]);assert.ok(mirror.center[1]+mirror.size[1]/2<130);
 assert.ok(find('floor').size[2]<370);assert.equal(desk.center[1]+desk.size[1]/2-m.layout.floor,74);assert.ok(find('cabinet').size[0]>=110);assert.equal(m.objects.filter(o=>o.id==='bed-drawer').length,3);assert.equal(find('front-interior').oneSided,true);assert.ok(m.solids.some((v,i)=>i%12===11&&v===1));
});
