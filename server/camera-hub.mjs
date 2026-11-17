import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createFrameBuffer} from './camera-buffer.mjs';
import {startTabletStream} from './camera-stream.mjs';
import {createUSBCamera} from './presence-usb.mjs';
import {ServiceError} from './providers.mjs';
const definitions=[{id:'tablet',label:'Tablet-Kamera',placement:'Tablet-Regal · zum Bett / Fenster'},{id:'usb',label:'Logitech USB',placement:'Beim Tablet · quer in die Raummitte'}];
export function createCameraHub(c,{now=Date.now,tablet=startTabletStream,usbFactory=createUSBCamera}={}){
 const viewing=c.demo||c.cameraViewing===true,enabled=viewing||(c.presenceEnabled&&c.presenceLogEnabled&&c.presenceRecording!==false),listeners=new Set(),entries=new Map(definitions.map(d=>[d.id,{...d,enabled:enabled&&(d.id==='tablet'||c.presenceUSBEnabled||c.demo),status:'waiting',buffer:createFrameBuffer({now,fps:c.cameraFPS||5,maxBytes:(c.cameraBufferMiB||64)*1048576}),latest:null}]));
 let closed=false,started=false,source=null,timer=null;
 function receive(id,value){if(closed||!entries.get(id)?.enabled)return;const e=entries.get(id);if(e.buffer.push(value.jpeg,value.at??now())){e.latest={...value,at:value.at??now(),hash:value.hash||createHash('sha256').update(value.jpeg).digest('hex')};e.status='ready';for(const fn of listeners)try{fn(id,e.latest);}catch{}}}
 const usb=enabled&&!c.demo&&c.presenceUSBEnabled?usbFactory({...c,presenceEnabled:true},{now,onFrame:r=>receive('usb',r)}):null;
 function snapshot(){return {version:1,generatedAt:now(),demo:!!c.demo,enabled:viewing,retentionSeconds:30,cameras:[...entries.values()].map(e=>{if(e.id==='usb'&&usb&&e.status!=='ready')e.status=usb.snapshot().status;const stats=e.buffer.stats(),status=!e.enabled?'disabled':stats.latestAt&&now()-stats.latestAt<=3500?'ready':e.status==='ready'?'stale':e.status;return {id:e.id,label:e.label,placement:e.placement,enabled:viewing&&e.enabled,status:viewing?status:'disabled',...stats};})};}
 function liveFrame(id){const e=entries.get(id);if(!e?.enabled||!e.latest||now()-e.latest.at>3500)throw new ServiceError(e?.status==='permission'?'USB-Kamera: macOS-Freigabe fehlt.':'Kamera liefert kein aktuelles Bild.',503);return e.latest;}
 function start(){if(closed||started||!enabled)return;started=true;
  if(c.demo){const images=new Map(definitions.map(d=>[d.id,fs.readFileSync(new URL('./demo-'+d.id+'.jpg',import.meta.url))]));const tick=()=>{for(const [id,jpeg] of images)receive(id,{jpeg,at:now()});};tick();timer=setInterval(tick,1000/(c.cameraFPS||5)).unref();}
  else{timer=setInterval(()=>{for(const e of entries.values()){e.buffer.stats();if(e.latest&&now()-e.latest.at>30000)e.latest=null;}},1000).unref();source=tablet(c,{onFrame:r=>receive('tablet',r),onStatus:status=>{entries.get('tablet').status=status;}});usb?.start();}
 }
 return {snapshot,start,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},frame(id){return liveFrame(id);},usb:{start(){},frame:async()=>liveFrame('usb'),close(){}},
  image(id,{at=null,delay=0}={}){if(!viewing)throw new ServiceError('Kameraansicht deaktiviert.',503);const e=entries.get(id);if(!e)throw new ServiceError('Unbekannte Kamera.',404);if(!e.enabled)throw new ServiceError('Kameraansicht deaktiviert. Einrichtung auf dem Mac mini prüfen.',503);if(at===null&&now()-(e.buffer.stats().latestAt||0)>3500)throw new ServiceError('Kein aktuelles Kamerabild. Letztes Bild ist veraltet.',503);const frame=e.buffer.select(at??(delay?now()-delay*1000:null));if(!frame)throw new ServiceError(at===null?'Bildpuffer wird aufgebaut oder Kamera ist nicht erreichbar.':'Dieses Bild liegt außerhalb des 30-Sekunden-Puffers.',at===null?503:410);return frame;},
  close(){closed=true;clearInterval(timer);source?.close();usb?.close();for(const e of entries.values()){e.buffer.clear();e.latest=null;}}};
}
