import dgram from 'node:dgram';
import crypto from 'node:crypto';import {createLSC} from './lsc.mjs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {ServiceError} from './providers.mjs';
import {deviceDefinitions,kelvinToRgb} from '../public/devices-data.mjs';
const wizCaps=Object.freeze({power:true,brightness:true,rgb:true,temperature:false});
const caps=Object.freeze({power:true,brightness:true,rgb:true,temperature:true}),noCaps=Object.freeze({power:false,brightness:false,rgb:false,temperature:false});
export const emptyLight=()=>({on:null,brightness:null,rgb:null,kelvin:null,mode:'unknown',effect:null});
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
export function lightCommand(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['id','on','brightness','rgb','kelvin'].includes(k))||!['wiz','tapo','lsc'].includes(value.id))throw new ServiceError('Ungültiges Lichtziel.',400);
 const fields=Object.keys(value).filter(k=>k!=='id');if(!fields.length||value.rgb!==undefined&&value.kelvin!==undefined)throw new ServiceError('Eine Lichtänderung ohne widersprüchliche Farbmodi wählen.',400);
 if(value.on!==undefined&&typeof value.on!=='boolean'||value.brightness!==undefined&&!int(value.brightness,1,100)||value.kelvin!==undefined&&!int(value.kelvin,2500,6500)||value.rgb!==undefined&&(!Array.isArray(value.rgb)||value.rgb.length!==3||!value.rgb.every(x=>int(x,0,255))||value.rgb.every(x=>x===0)))throw new ServiceError('Farb- oder Helligkeitswert außerhalb des Bereichs.',400);
 return value.rgb?{...value,rgb:value.rgb.slice()}:{...value};
}
export function wizState(r){
 if(!r||typeof r.state!=='boolean')throw new ServiceError('WiZ liefert keinen gültigen Lichtstatus.',502);
 const effect=int(r.sceneId,1,9999)?r.sceneId:null,kelvin=!effect&&int(r.temp,1000,10000)&&r.temp>0?r.temp:null,rgb=!effect&&!kelvin&&[r.r,r.g,r.b].every(x=>int(x,0,255))?[r.r,r.g,r.b]:kelvin?kelvinToRgb(kelvin):null;
 return {on:r.state,brightness:int(r.dimming,1,100)?r.dimming:null,rgb,kelvin,mode:effect?'effect':kelvin?'white':rgb?'color':'unknown',effect};
}
export function wizParams(command){const p={};if(command.on!==undefined)p.state=command.on;if(command.brightness!==undefined)p.dimming=command.brightness;if(command.rgb){[p.r,p.g,p.b]=command.rgb;}if(command.kelvin!==undefined){p.temp=command.kelvin;p.sceneId=0;}return p;}
export async function wizRequest(host,method,params={},timeout=2200,options={}){
 for(let attempt=0;;attempt++){try{return await wizExchange(host,method,params,timeout,options);}catch(err){if(method!=='getPilot'||attempt>=1||err.status!==504)throw err;await new Promise(resolve=>setTimeout(resolve,120));}}
}
function wizExchange(host,method,params,timeout,{createSocket=()=>dgram.createSocket('udp4'),port=38899}={}){
 return new Promise((resolve,reject)=>{const socket=createSocket(),id=Math.floor(Math.random()*1e8);let settled=false;
  const finish=(err,result)=>{if(settled)return;settled=true;clearTimeout(timer);try{socket.close();}catch{}err?reject(err):resolve(result);};
  const timer=setTimeout(()=>finish(new ServiceError('WiZ nicht erreichbar. Lokale Kommunikation und LAN prüfen.',504)),timeout);
  socket.on('error',()=>finish(new ServiceError('WiZ-Verbindung fehlgeschlagen.',502)));
  socket.on('message',(message,remote)=>{if(remote.address!==host||remote.port!==port||message.length>16384)return;let r;try{r=JSON.parse(message.toString('utf8'));}catch{return;}if(r.method!==method||r.id!==undefined&&r.id!==id)return;if(r.error)return finish(new ServiceError(r.error.code===-32602?'WiZ lehnt die gesendeten Lichtwerte ab (ungültige Parameter).':'WiZ hat den Befehl abgelehnt. Lokale Integration prüfen.',502));if(!r.result||typeof r.result!=='object')return;finish(null,r.result);});
  socket.send(Buffer.from(JSON.stringify({id,method,params})),port,host,err=>{if(err)finish(new ServiceError('WiZ-Anfrage konnte nicht gesendet werden.',502));});
 });
}
export function runTapo(c,command=null,{spawnProcess=spawn}={}){
 return new Promise((resolve,reject)=>{let child,output='',done=false;const finish=(err,result)=>{if(done)return;done=true;clearTimeout(timer);if(child&&!child.killed)child.kill('SIGKILL');err?reject(err):resolve(result);};
  const timer=setTimeout(()=>finish(new ServiceError('Tapo antwortet nicht rechtzeitig. Verbindung prüfen.',504)),14000);
  try{child=spawnProcess(c.tapoPython,['-I',path.join(c.root,'scripts/tapo-device.py')],{cwd:c.root,env:{PATH:process.env.PATH||'/usr/bin:/bin',PYTHONIOENCODING:'utf-8'},stdio:['pipe','pipe','ignore']});}catch{return finish(new ServiceError('Tapo-Helfer fehlt. npm run devices:setup ausführen.',503));}
  child.on('error',()=>finish(new ServiceError('Tapo-Helfer fehlt. npm run devices:setup ausführen.',503)));
  child.stdin.on('error',()=>{});child.stdout.on('data',chunk=>{output+=chunk.toString('utf8');if(Buffer.byteLength(output)>16384)finish(new ServiceError('Ungültige Antwort des Tapo-Helfers.',502));});
  child.on('close',()=>{if(done)return;let r;try{r=JSON.parse(output);}catch{return finish(new ServiceError('Tapo-Helfer nicht verfügbar. Einrichtung prüfen.',503));}if(!r.ok){const messages={dependency:'Tapo-Helfer fehlt. npm run devices:setup ausführen.',auth:'Tapo-Anmeldung abgelehnt. Zugangsdaten prüfen; Einrichtung erneut ausführen.',locked:'Tapo hat Anmeldeversuche vorübergehend gesperrt. Fünf Minuten warten; Zugangsdaten prüfen.',handshake:'Tapo kann die Konto-Anmeldung nicht bestätigen. Konto-/Gerätebindung prüfen.',timeout:'Tapo nicht erreichbar. LAN und Stromversorgung prüfen.',unsupported:'Diese Tapo-Firmware bietet die Funktion nicht an.'};const e=new ServiceError(messages[r.code]||'Tapo-Anfrage fehlgeschlagen. Geräteverbindung prüfen.',['auth','locked','handshake'].includes(r.code)?401:503);e.deviceCode=r.code;return finish(e);}const s=r.state;if(!s||typeof s.on!=='boolean'||s.rgb!==null&&(!Array.isArray(s.rgb)||s.rgb.length!==3||!s.rgb.every(x=>int(x,0,255)))||s.brightness!==null&&!int(s.brightness,1,100))return finish(new ServiceError('Ungültiger Tapo-Lichtstatus.',502));finish(null,{on:s.on,brightness:s.brightness,rgb:s.rgb,kelvin:int(s.kelvin,1000,10000)?s.kelvin:null,mode:['color','white','effect','unknown'].includes(s.mode)?s.mode:'unknown',effect:typeof s.effect==='string'?s.effect.slice(0,60):null});});
  child.stdin.end(JSON.stringify({host:c.tapoHost,username:c.tapoUsername,password:c.tapoPassword,command})+'\n');
 });
}
export function createDevices(c,{wiz=wizRequest,tapo=runTapo,lsc=null,now=Date.now}={}){
 const panels=lsc||createLSC(c);let panelLease=null;
 const cache=new Map(),pending=new Map(),busy=new Set(),lastWrite=new Map();let closed=false,wizLease=null,lastStreamWrite=-Infinity;
 const entry=id=>({...deviceDefinitions.find(d=>d.id===id),host:id==='wiz'?c.wizHost:id==='tapo'?c.tapoHost:id==='lsc'?c.lscHost:null,availability:'waiting',message:'Status wird geladen',state:emptyLight(),sampledAt:null,checkedAt:null,capabilities:id==='hue'?noCaps:['wiz','lsc'].includes(id)?wizCaps:caps,controllable:(c.demo||c.devicesActions)===true&&id!=='hue'});
 const demo=new Map([['wiz',{on:true,brightness:68,rgb:[111,172,255],kelvin:null,mode:'color',effect:null}],['tapo',{on:true,brightness:78,rgb:[255,174,105],kelvin:3200,mode:'white',effect:null}],['lsc',{on:true,brightness:58,rgb:[255,60,110],kelvin:null,mode:'color',effect:null}]]);
 async function read(id){const e=cache.get(id)||entry(id),stamp=now();
  if(id==='hue')return {...e,availability:'unconfigured',message:'Nur Bluetooth · keine Bridge-Anbindung',checkedAt:stamp,capabilities:noCaps,controllable:false};
  if(!c.demo&&!c.devicesEnabled)return {...e,availability:'unconfigured',message:'Devices in .env aktivieren',checkedAt:stamp,controllable:false};
  if(!c.demo&&id==='tapo'&&(!c.tapoUsername||!c.tapoPassword))return {...e,availability:'unconfigured',message:'Tapo-Zugangsdaten in .env ergänzen',checkedAt:stamp,controllable:false};
  if(!c.demo&&id==='lsc'&&(!c.lscEnabled||!c.lscHost||!c.lscDeviceID||!c.lscLocalKey))return {...e,availability:'unconfigured',message:'LSC: lokale IP, VirtualID und Local Key einrichten (LSC.md)',checkedAt:stamp,controllable:false};
  try{let state,capabilities=e.capabilities;if(c.demo)state=structuredClone(demo.get(id));else if(id==='wiz'){const pilot=await wiz(c.wizHost,'getPilot');state=wizState(pilot);capabilities={...wizCaps,temperature:int(pilot.temp,1000,10000)};}else if(id==='lsc')state=await panels.request('status');else state=await tapo(c);return {...e,state,capabilities,availability:'online',message:c.demo?'Simulierte Demodaten':'Lokal verbunden',sampledAt:now(),checkedAt:now()};}
  catch(err){return {...e,availability:['auth','locked','handshake'].includes(err.deviceCode)?'auth':err.deviceCode==='dependency'||err.status===503&&!err.deviceCode&&id==='tapo'?'dependency':'offline',message:err instanceof ServiceError?err.message:'Gerät nicht erreichbar.',checkedAt:now()};}
 }
 async function refresh(id,fresh=false,forControl=false){if(busy.has(id)&&!forControl)return cache.get(id)||entry(id);if(pending.has(id))return pending.get(id);const old=cache.get(id);if(old?.availability==='auth'&&now()-old.checkedAt<300000)return old;if(!fresh&&old&&now()-old.checkedAt<(old.availability==='auth'?300000:10000))return old;
  const p=read(id).then(r=>{if(!closed)cache.set(id,r);return r;}).finally(()=>pending.delete(id));pending.set(id,p);return p;
 }
 return {async inspect(id){if(!['wiz','tapo','lsc'].includes(id))throw new ServiceError('Ungültiges Lichtziel.',400);return refresh(id,true);},async snapshot({fresh=false}={}){const devices=await Promise.all(deviceDefinitions.map(d=>refresh(d.id,fresh)));return {version:1,generatedAt:now(),demo:c.demo===true,pollSeconds:10,devices};},
  async control(value,{before=()=>{},after=()=>{}}={}){const cmd=lightCommand(value),id=cmd.id;if(!c.demo&&(!c.devicesEnabled||!c.devicesActions))throw new ServiceError('Lichtsteuerung in .env deaktiviert.',403);if(id==='wiz'&&wizLease||id==='lsc'&&panelLease)throw new ServiceError('Ambilight steuert WiZ. Zuerst die Synchronisierung beenden.',409);if(busy.has(id)||now()-(lastWrite.get(id)??-Infinity)<900)throw new ServiceError('Dieses Licht wird gerade aktualisiert. Kurz warten.',409);
   if(pending.has(id))throw new ServiceError('Der Lichtstatus wird gerade aktualisiert. Kurz warten.',409);const current=cache.get(id);if(!current||now()-current.checkedAt>=30000)throw new ServiceError('Lichtstatus zuerst aktualisieren.',409);if(current.availability!=='online')throw new ServiceError(current.message,503);busy.add(id);let sent=false;try{if(cmd.kelvin!==undefined&&!current.capabilities.temperature)throw new ServiceError('Dieses Licht meldet keine native Weißtemperatur. RGB-Farbe verwenden.',422);if(!current.state.on&&cmd.on!==true&&['rgb','kelvin','brightness'].some(k=>cmd[k]!==undefined))throw new ServiceError('Zum Ändern der Lichtfarbe zuerst einschalten.',409);await before(cmd);sent=true;lastWrite.set(id,now());
    if(c.demo){const state=demo.get(id);if(cmd.on!==undefined)state.on=cmd.on;if(cmd.brightness!==undefined)state.brightness=cmd.brightness;if(cmd.rgb){state.rgb=cmd.rgb.slice();state.kelvin=null;state.mode='color';state.effect=null;}if(cmd.kelvin){state.kelvin=cmd.kelvin;state.rgb=kelvinToRgb(cmd.kelvin);state.mode='white';state.effect=null;}}
    else if(id==='wiz'){const result=await wiz(c.wizHost,'setPilot',wizParams(cmd));if(result.success!==true)throw new ServiceError('WiZ bestätigt die Lichtänderung nicht.',502);}else if(id==='lsc'){const {id:unused,...fields}=cmd;const state=await panels.request('command',{command:fields});cache.set(id,{...current,state,availability:'online',message:'Lokal bestätigt',sampledAt:now(),checkedAt:now()});}else {const state=await tapo(c,cmd);const confirmed={...current,state,availability:'online',message:'Lokal verbunden',sampledAt:now(),checkedAt:now()};cache.set(id,confirmed);}
    if(!['tapo','lsc'].includes(id)||c.demo)cache.delete(id);const result=['tapo','lsc'].includes(id)&&!c.demo?cache.get(id):await refresh(id,true,true);if(result.availability!=='online')throw new ServiceError('Befehl gesendet; aktueller Lichtstatus noch nicht bestätigt. Erneut aktualisieren.',502);await after(cmd,'accepted');return {generatedAt:now(),message:c.demo?'Demo-Licht aktualisiert':'Gerätestatus nach der Änderung ausgelesen',device:result};
   }catch(err){if(sent){cache.delete(id);try{await after(cmd,'failed-or-unknown');}catch{}}throw err;}finally{busy.delete(id);}},
  claimLight(id){if(id==='wiz')return this.claimWiz();if(id!=='lsc'||closed||!c.demo&&(!c.devicesEnabled||!c.devicesActions||!c.lscEnabled))throw new ServiceError('LSC-Steuerung nicht freigegeben.',403);if(panelLease||busy.has(id)||pending.has(id))throw new ServiceError('LSC wird gerade aktualisiert.',409);const d=cache.get(id);if(d?.availability!=='online'||now()-d.sampledAt>30000)throw new ServiceError('LSC zuerst verbinden.',503);panelLease={id:crypto.randomUUID()};return {token:panelLease,state:structuredClone(d.state)};},
  releaseLight(id,token){if(id==='wiz')this.releaseWiz(token);else if(id==='lsc'&&panelLease===token)panelLease=null;},
  async streamLight(id,token,value,options={}){if(id==='wiz')return this.streamWiz(token,value,options);const {guard=()=>true,restore=false}=options;if(id!=='lsc'||closed||!token||token!==panelLease||!guard())throw new ServiceError('LSC-Befehl verworfen.',409);if(busy.has(id)||pending.has(id))throw new ServiceError('LSC wird gerade aktualisiert.',409);const current=cache.get(id);if(!current)throw new ServiceError('LSC-Status fehlt.',503);busy.add(id);try{let state;if(c.demo){state=restore?structuredClone(value):{on:true,rgb:[...value.rgb],brightness:value.brightness,kelvin:null,mode:'color',effect:null};demo.set(id,state);}else{const cmd=restore?null:lightCommand({id,on:true,rgb:value.rgb,brightness:value.brightness});if(!guard())throw new ServiceError('LSC-Befehl verworfen.',409);state=await panels.request(restore?'restore':'stream',{lease:token.id,...(cmd?{command:{on:true,rgb:cmd.rgb,brightness:cmd.brightness}}:{})});}cache.set(id,{...current,state,availability:'online',message:restore?'Vorheriger LSC-Zustand bestätigt':'Ambilight-Befehl bestätigt',sampledAt:now()});return {at:now()};}finally{busy.delete(id);}},
  claimWiz(){
   if(closed||!c.demo&&(!c.devicesEnabled||!c.devicesActions))throw new ServiceError('WiZ-Steuerung in .env nicht freigegeben.',403);
   if(wizLease||busy.has('wiz')||pending.has('wiz'))throw new ServiceError('WiZ wird gerade bedient. Kurz warten.',409);
   const d=cache.get('wiz');if(d?.availability!=='online'||now()-d.sampledAt>30000)throw new ServiceError('WiZ zuerst verbinden.',503);
   const token=Symbol('ambilight');wizLease=token;return {token,state:structuredClone(d.state)};
  },
  releaseWiz(token){if(wizLease===token)wizLease=null;},
  async streamWiz(token,value,{guard=()=>true,restore=false}={}){
   if(closed||!token||token!==wizLease||guard()!==true)throw new ServiceError('Ambilight-Befehl verworfen.',409);
   if(busy.has('wiz')||pending.has('wiz')||!restore&&now()-lastStreamWrite<180)throw new ServiceError('WiZ wird gerade aktualisiert.',409);
   const d=cache.get('wiz');if(!d)throw new ServiceError('WiZ-Status fehlt.',503);
   let params,state;if(restore){state=structuredClone(value);params={state:state.on};if(Number.isInteger(state.brightness))params.dimming=state.brightness;if(state.effect)params.sceneId=state.effect;else if(state.kelvin){params.temp=state.kelvin;params.sceneId=0;}else if(state.rgb)[params.r,params.g,params.b]=state.rgb;}
   else{const cmd=lightCommand({id:'wiz',on:true,rgb:value.rgb,brightness:value.brightness});params=wizParams(cmd);state={on:true,rgb:cmd.rgb,brightness:cmd.brightness,kelvin:null,effect:null,mode:'color'};}
   busy.add('wiz');try{
    if(guard()!==true)throw new ServiceError('Ambilight-Befehl verworfen.',409);
    lastStreamWrite=now();if(c.demo)demo.set('wiz',structuredClone(state));else{const ack=await wiz(c.wizHost,'setPilot',params,650);if(ack.success!==true)throw new ServiceError('WiZ bestätigt Ambilight nicht.',502);}
    cache.set('wiz',{...d,state,availability:'online',message:restore?'Lichtzustand wiederhergestellt':'Ambilight-Befehl bestätigt',sampledAt:now()});return {at:now()};
   }finally{busy.delete('wiz');}
  },
  close(){closed=true;wizLease=null;panelLease=null;panels.close?.();cache.clear();}};
}
