import {analysePixels} from '../public/ambilight-model.mjs';
import fs from 'node:fs';import {spawn} from 'node:child_process';import {ServiceError} from './providers.mjs';
export function createColourSampler(c,{spawnProcess=spawn}={}){
 let child=null,pending=null,buffer='',sequence=0,closed=false,warmed=false;
 function terminate(){const p=child;child=null;buffer='';warmed=false;p?.kill('SIGTERM');}
 function fail(message){if(pending){const r=pending;pending=null;clearTimeout(r.timer);r.reject(new ServiceError(message,503));}}
 function launch(){
  if(child)return;const p=spawnProcess(c.ambilightHelper,[],{cwd:c.root,env:{PATH:'/usr/bin:/bin'},stdio:['pipe','pipe','ignore']});child=p;
  p.stdin.on('error',()=>fail('Farbauswertung wurde unterbrochen.'));p.on('error',()=>{fail('Farbauswertung fehlt. npm run ambilight:setup auf dem Mac mini ausführen.');if(child===p)terminate();});
  p.on('close',()=>{if(child===p){child=null;fail('Farbauswertung wurde beendet.');}});
  p.stdout.on('data',bytes=>{if(child!==p)return;buffer+=bytes;if(buffer.length>32768){fail('Ungültige Farbauswertung.');terminate();return;}let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);let r;try{r=JSON.parse(line);}catch{fail('Ungültige Farbauswertung.');terminate();return;}if(r.id!==pending?.id)continue;const job=pending;pending=null;clearTimeout(job.timer);if(!r.ok||!Array.isArray(r.rgb)||r.rgb.length!==3||!r.rgb.every(x=>Number.isInteger(x)&&x>=0&&x<=255)||!Number.isFinite(r.luma)||r.luma<0||r.luma>1||!Number.isFinite(r.coverage)||r.coverage<0||r.coverage>1||!Number.isInteger(r.width)||r.width<16||r.width>8192||!Number.isInteger(r.height)||r.height<16||r.height>8192){job.reject(new ServiceError('Leinwand konnte nicht ausgewertet werden.',503));continue;}if(r.gridVersion!==2||typeof r.pixels!=='string'||r.pixels.length>22000){job.reject(new ServiceError('Farbauswertung veraltet. Auf dem Mac mini npm run ambilight:setup erneut ausführen.',503));continue;}let summary;try{summary=analysePixels(Buffer.from(r.pixels,'base64'),r.gridWidth,r.gridHeight,job.whiteBalance);}catch{job.reject(new ServiceError('Ungültiges Farbraster.',503));continue;}warmed=true;const {pixels,...metadata}=r;job.resolve({...metadata,...summary});}});
 }
 return {available(){return c.demo||fs.existsSync(c.ambilightHelper||'');},sample(image,roi,{detect=false,whiteBalance=[1,1,1]}={}){
  if(closed)throw new ServiceError('Farbauswertung geschlossen.',503);if(pending)throw new ServiceError('Ein Bild wird gerade ausgewertet.',409);
  if(!Buffer.isBuffer(image.jpeg)||image.jpeg.length>2097152)throw new ServiceError('Ungültiges Kamerabild.',503);
  return new Promise((resolve,reject)=>{const id=++sequence;try{launch();const timer=setTimeout(()=>{fail('Farbauswertung antwortet nicht. Verbindung wird erneut aufgebaut.');terminate();},detect?15000:warmed?2500:12000).unref();pending={id,resolve,reject,timer,whiteBalance};child.stdin.write(JSON.stringify({id,jpeg:image.jpeg.toString('base64'),roi,detect})+'\n');}catch{fail('Farbauswertung konnte nicht starten.');terminate();reject(new ServiceError('Farbauswertung fehlt. npm run ambilight:setup ausführen.',503));}});
 },idle(){fail('Farbauswertung angehalten.');terminate();},close(){closed=true;fail('Farbauswertung geschlossen.');terminate();}};
}
