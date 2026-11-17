import http from 'node:http';
import https from 'node:https';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {allowedIP} from './network.mjs';
import {ServiceError} from './providers.mjs';
import {detectionBoxes} from './presence-position.mjs';
export function cameraURL(value){
 let url;try{url=new URL(value);}catch{throw Error('PRESENCE_CAMERA_URL: gültige lokale HTTP(S)-Adresse erforderlich.');}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.hash||url.search||!allowedIP(url.hostname,['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'])||url.pathname.length>256)throw Error('PRESENCE_CAMERA_URL: feste private IPv4-Adresse ohne Passwort, Query oder Fragment erforderlich.');
 return url;
}
export function cameraFrame(c,{transport=null}={}){
 return new Promise((resolve,reject)=>{let request,ended=false,buffer=Buffer.alloc(0),bytes=0;
  const finish=(error,value)=>{if(ended)return;ended=true;clearTimeout(timer);request?.destroy();error?reject(error):resolve(value);};
  const timer=setTimeout(()=>finish(new ServiceError('Kamerabild fehlt oder dauert zu lange. Stream und Tablet prüfen.',504)),6000);
  try{const url=cameraURL(c.presenceURL),headers={Accept:'multipart/x-mixed-replace,image/jpeg','Cache-Control':'no-cache'};
   if(c.presenceUsername)headers.Authorization='Basic '+Buffer.from(c.presenceUsername+':'+c.presencePassword).toString('base64');
   request=(transport||(url.protocol==='http:'?http:https)).get(url,{headers,agent:false},res=>{
    if(res.statusCode!==200){res.resume();return finish(new ServiceError(res.statusCode===503?'Kamera HTTP 503: WallPanel liefert kein Bild. Kamerafreigabe und konkurrierende Kamera-Apps prüfen.':res.statusCode===401||res.statusCode===403?'Kamera-Anmeldung abgelehnt. Lokale Zugangsdaten prüfen.':'Kamera liefert keinen Bildstream (HTTP '+res.statusCode+').',502));}
    if(!/^(image\/jpeg|multipart\/x-mixed-replace)(?:;|$)/i.test(res.headers['content-type']||'')){res.resume();return finish(new ServiceError('Kamera muss JPEG oder MJPEG liefern.',502));}
    res.on('data',chunk=>{bytes+=chunk.length;if(bytes>2097152)return finish(new ServiceError('Kamerabild zu groß. Stream auf 640×480 oder 1280×720 stellen.',502));buffer=Buffer.concat([buffer,chunk]);const start=buffer.indexOf(Buffer.from([255,216]));if(start<0)return;const end=buffer.indexOf(Buffer.from([255,217]),start+2);if(end>=0){const jpeg=buffer.subarray(start,end+2);finish(null,{jpeg,hash:createHash('sha256').update(jpeg).digest('hex')});}});
    res.on('error',()=>finish(new ServiceError('Kamerastream unterbrochen.',502)));res.on('end',()=>finish(new ServiceError('Kamerastream enthält kein vollständiges JPEG.',502)));
   });request.on('error',()=>finish(new ServiceError('Tablet-Kamera nicht erreichbar. IP, WLAN und Streamfreigabe prüfen.',502)));
  }catch(error){finish(new ServiceError('Kamerakonfiguration ungültig.',503));}
 });
}
export function detectPerson(c,jpeg,{spawnProcess=spawn}={}){
 return new Promise((resolve,reject)=>{let child,done=false,out='';const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);child?.kill('SIGKILL');error?reject(error):resolve(value);};
  const timer=setTimeout(()=>finish(new ServiceError('Personenerkennung antwortet nicht rechtzeitig.',504)),12000);
  try{child=spawnProcess(c.presenceHelper,[],{cwd:c.root,env:{PATH:'/usr/bin:/bin'},stdio:['pipe','pipe','ignore']});}catch{return finish(new ServiceError('Erkennung fehlt. npm run presence:setup ausführen.',503));}
  child.on('error',()=>finish(new ServiceError('Erkennung fehlt. npm run presence:setup ausführen.',503)));child.stdin.on('error',()=>{});
  child.stdout.on('data',chunk=>{out+=chunk;if(out.length>8192)finish(new ServiceError('Ungültige Erkennungsantwort.',502));});
  child.on('close',()=>{if(done)return;let r;try{r=JSON.parse(out);}catch{return finish(new ServiceError('Personenerkennung konnte das Bild nicht prüfen.',502));}
   if(!r.ok||!['confidence','brightness','contrast'].every(k=>typeof r[k]==='number'&&Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1)||!Number.isInteger(r.persons)||r.persons<0||r.persons>100)return finish(new ServiceError('Kamerabild oder Erkennung ungültig.',502));finish(null,{confidence:r.confidence,persons:r.persons,brightness:r.brightness,contrast:r.contrast,boxes:detectionBoxes(r.boxes)});
  });child.stdin.end(jpeg);
 });
}
