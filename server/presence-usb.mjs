import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {ServiceError} from './providers.mjs';
export function createUSBCamera(c,{now=Date.now,spawnProcess=spawn,onFrame=()=>{}}={}){
 const enabled=!c.demo&&c.presenceEnabled&&c.presenceUSBEnabled;
 let child=null,closed=false,started=false,status='waiting',buffer='',latest=null,retry=null,sequence=-1;
 function launch(){
  if(closed||!enabled)return;buffer='';sequence=-1;
  try{child=spawnProcess(c.presenceUSBHelper,['--run','--device',c.presenceUSBDeviceUID,...(c.cameraViewing?['--fps',String(c.cameraFPS||5)]:[])],{cwd:c.root,env:{PATH:'/usr/bin:/bin'},stdio:['ignore','pipe','ignore']});}
  catch{status='unavailable';return;}
  const process=child;
  process.stdout.on('data',chunk=>{
   if(closed||child!==process)return;buffer+=chunk;
   if(buffer.length>2900000){status='invalid';latest=null;process.kill();return;}
   let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);
    try{const r=JSON.parse(line);if(r.code==='permission'){status='permission';latest=null;continue;}
     if(r.ok!==true||!Number.isSafeInteger(r.sequence)||r.sequence<=sequence||typeof r.jpeg!=='string'||r.jpeg.length>2796204||!/^[A-Za-z0-9+/]+={0,2}$/.test(r.jpeg))throw Error('frame');
     const jpeg=Buffer.from(r.jpeg,'base64');if(jpeg.length<4||jpeg.length>2097152||jpeg[0]!==255||jpeg[1]!==216||jpeg.at(-2)!==255||jpeg.at(-1)!==217)throw Error('jpeg');
     sequence=r.sequence;latest={jpeg,hash:createHash('sha256').update(jpeg).digest('hex'),at:now(),sequence};status='ready';try{onFrame(latest);}catch{};
    }catch{status='invalid';latest=null;}
   }
  });
  process.on('error',()=>{status='unavailable';latest=null;});process.on('close',()=>{if(child===process)child=null;latest=null;if(!closed){if(status!=='permission')status='unavailable';retry=setTimeout(launch,30000).unref();}});
 }
 return {snapshot(){return {enabled,status:enabled?status==='ready'&&(!latest||now()-latest.at>3500)?'stale':status:'disabled'};},
  async frame(){if(closed||!enabled||status!=='ready'||!latest||now()-latest.at>3500)throw new ServiceError(status==='permission'?'USB-Kamera: macOS-Freigabe auf dem Mac mini fehlt.':'USB-Kamera liefert kein aktuelles Bild. Verbindung und Geräteauswahl prüfen.',503);return latest;},
  start(){if(started||closed)return;started=true;launch();},close(){closed=true;clearTimeout(retry);child?.kill('SIGTERM');child=null;latest=null;buffer='';}};
}

// Positive evidence from either angle wins. Absence requires every configured camera to be valid and empty.
export function fuseCameraDetections(readings,threshold=.6){
 const usable=readings.filter(r=>r.result&&r.result.brightness>=.025&&r.result.contrast>=.008);
 const positive=usable.filter(r=>r.result.confidence>=threshold);
 if(positive.length){const best=positive.reduce((a,b)=>a.result.confidence>b.result.confidence?a:b);return {...best.result,positions:(best.positions||[]).slice(0,4),persons:Math.max(...positive.map(r=>r.result.persons))};}
 const invalid=readings.find(r=>!usable.includes(r));
 if(invalid)throw new ServiceError(invalid.error?.message||'Kamerabild zu dunkel oder verdeckt. Abwesenheit wird nicht angenommen.',503);
 if(!usable.length)throw new ServiceError('Kein auswertbares Kamerabild.',503);
 const best=usable.reduce((a,b)=>a.result.confidence>b.result.confidence?a:b);
 return {...best.result,positions:[],persons:0};
}
