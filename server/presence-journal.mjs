import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {jpegDimensions} from './camera-buffer.mjs';
import {ServiceError} from './providers.mjs';
const ids=['tablet','usb'],uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const stamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
const errorText='Journal kann nicht gespeichert werden. Freien Speicher und Rechte für data/presence auf dem Mac mini prüfen.';
function directory(file){try{fs.mkdirSync(file,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}const s=fs.lstatSync(file);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Unsicherer Journalordner.');fs.chmodSync(file,0o700);}
function read(file,max){const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{const s=fs.fstatSync(fd);if(!s.isFile()||s.size>max||s.nlink!==1)throw Error('Ungültige Journaldatei.');fs.fchmodSync(fd,0o600);return fs.readFileSync(fd);}finally{fs.closeSync(fd);}}
function atomic(file,bytes){const temp=file+'.'+crypto.randomUUID()+'.tmp';let fd;try{fd=fs.openSync(temp,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=null;fs.renameSync(temp,file);}finally{if(fd!==null&&fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(temp);}catch{}}}
function valid(s){return s&&uuid.test(s.id)&&stamp(s.startAt)&&stamp(s.confirmedAt)&&s.confirmedAt>=s.startAt&&stamp(s.lastSeenAt)&&s.lastSeenAt>=s.startAt&&(s.endAt===null||stamp(s.endAt)&&s.endAt>=s.startAt)&&['active','completed','interrupted'].includes(s.state)&&['empty','camera-gap','restart','shutdown','clock-change','disabled',null].includes(s.reason)&&Number.isInteger(s.maxPersons)&&s.maxPersons>=1&&s.maxPersons<=100&&Array.isArray(s.photos)&&s.photos.length===2&&ids.every((id,i)=>{const p=s.photos[i];return p.id===id&&['saved','pending','unavailable','expired'].includes(p.status)&&(p.at===null||stamp(p.at))&&Number.isInteger(p.bytes)&&p.bytes>=0&&p.bytes<=2097152;});}
export function createPresenceJournal(c,{now=Date.now,recorder=null}={}){
 const permitted=c.demo||c.presenceLogEnabled===true,retentionDays=2,maxEntries=c.presenceLogMaxEntries||500,maxBytes=(c.presenceRecordMaxMiB||c.presenceLogMiB||10240)*1048576;
 let enabled=permitted,changing=false;
 let entries=[],active=null,error=null,closed=false,ownsLock=false,lastSave=0,lastPrune=0,emptySince=null,negative=0,candidateAt=null,lastObservation=null,quality='unknown',ready=false,dirty=false;
 let dir,index,lock,timer=null,closing=Promise.resolve(),pendingDeletes=[],suppressed=false;
 const videoPath=(id,n)=>path.join(dir,'recordings',id,String(n).padStart(6,'0')+'.mp4');
 const total=s=>s.photos.reduce((a,p)=>a+p.bytes,0)+(s.recording?.segments||[]).reduce((a,p)=>a+p.bytes,0);
 function removeFiles(id){for(const camera of ids)try{fs.unlinkSync(file(id,camera));}catch(e){if(e.code!=='ENOENT')throw e;}const sub=path.join(dir,'recordings',id);if(fs.existsSync(sub)){if(fs.lstatSync(sub).isSymbolicLink())fs.unlinkSync(sub);else fs.rmSync(sub,{recursive:true,force:true});}}
 function cleanPending(){for(const id of [...pendingDeletes]){if(id===active?.id)continue;removeFiles(id);pendingDeletes=pendingDeletes.filter(x=>x!==id);}save();}
 const file=(id,camera)=>path.join(dir,id+'-'+camera+'.jpg');
 function release(){if(ownsLock){try{fs.unlinkSync(lock);}catch{}ownsLock=false;}}
 function save(){atomic(index,JSON.stringify({version:2,loggingEnabled:enabled,entries,pendingDeletes}));lastSave=now();error=null;dirty=false;}
 function stop(reason,end){const s=active;if(!s)return;active=null;s.endAt=Math.max(s.startAt,end);s.state=reason==='empty'?'completed':'interrupted';s.reason=reason;for(const p of s.photos)if(p.status==='pending')p.status='unavailable';dirty=true;emptySince=null;negative=0;recorder?.stop(s.id);}

 function prune(){
  const cutoff=now()-48*3600000,before=structuredClone(entries),beforePending=[...pendingDeletes],deletePhotos=[],deleteClips=[];
  for(const s of entries){for(const p of s.photos)if(p.status==='saved'&&p.at<cutoff){deletePhotos.push(file(s.id,p.id));p.status='expired';p.bytes=0;p.at=null;}
   if(s.recording){s.recording.segments=s.recording.segments.filter(p=>{if(p.fromAt<cutoff){deleteClips.push(videoPath(s.id,p.index));return false;}return true;});}}
  let bytes=entries.reduce((a,s)=>a+total(s),0);
  for(const s of [...entries].reverse()){if(s===active)continue;if((s.endAt??s.lastSeenAt)<cutoff||entries.length>maxEntries||bytes>maxBytes){entries=entries.filter(x=>x!==s);bytes-=total(s);pendingDeletes.push(s.id);}}
  // A single long running event may exceed its quota; remove its oldest finalized clips.
  if(bytes>maxBytes&&active?.recording){while(active.recording.segments.length&&bytes>maxBytes){const p=active.recording.segments.shift();bytes-=p.bytes;deleteClips.push(videoPath(active.id,p.index));}}
  try{save();}catch(e){entries=before;active=entries.find(x=>x.state==='active')||null;pendingDeletes=beforePending;throw e;}
  for(const f of [...deletePhotos,...deleteClips])try{fs.unlinkSync(f);}catch(e){if(e.code!=='ENOENT')throw e;}
  if(pendingDeletes.length)cleanPending();lastPrune=now();
 }

 try{
  const root=fs.realpathSync(c.root);dir=path.join(root,'data',c.demo?'demo-presence':'presence');index=path.join(dir,'index.json');lock=path.join(dir,'writer.lock');
  if(enabled||fs.existsSync(dir)){
   directory(path.join(root,'data'));directory(dir);
   try{const fd=fs.openSync(lock,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify({pid:process.pid}));}finally{fs.closeSync(fd);}ownsLock=true;}
   catch(e){if(e.code!=='EEXIST')throw e;const pid=JSON.parse(read(lock,1024)).pid;if(!Number.isInteger(pid)||pid<1)throw Error('Sperrdatei ungültig.');let stale=false;try{process.kill(pid,0);}catch(e){stale=e.code==='ESRCH';}if(!stale)throw Error('Journal bereits geöffnet.');fs.unlinkSync(lock);const fd=fs.openSync(lock,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify({pid:process.pid}));}finally{fs.closeSync(fd);}ownsLock=true;}
   if(fs.existsSync(index)){
    const loaded=JSON.parse(read(index,33554432));if(![1,2].includes(loaded.version)||!Array.isArray(loaded.entries)||loaded.entries.length>2000||!loaded.entries.every(s=>valid(s)&&Object.keys(s).every(k=>['id','startAt','confirmedAt','lastSeenAt','endAt','state','reason','maxPersons','photos','recording'].includes(k))&&s.photos.every(p=>Object.keys(p).every(k=>['id','status','at','bytes'].includes(k))))||new Set(loaded.entries.map(s=>s.id)).size!==loaded.entries.length)throw Error('Journal beschädigt.');entries=loaded.entries;pendingDeletes=loaded.pendingDeletes||[];if(!Array.isArray(pendingDeletes)||pendingDeletes.length>2000||pendingDeletes.some(id=>!uuid.test(id)))throw Error('Löschjournal beschädigt.');
    if(loaded.loggingEnabled!==undefined){if(typeof loaded.loggingEnabled!=='boolean')throw Error('Journal-Einstellung beschädigt.');enabled=permitted&&loaded.loggingEnabled;}
    for(const s of entries){
     if(s.recording){if(!Array.isArray(s.recording.segments)||s.recording.segments.length>6000||!s.recording.segments.every(p=>Number.isInteger(p.index)&&p.index>=0&&p.index<12000&&stamp(p.fromAt)&&stamp(p.toAt)&&p.toAt>p.fromAt&&p.toAt-p.fromAt<=62000&&Number.isInteger(p.bytes)&&p.bytes>0&&p.bytes<=134217728&&typeof p.audio==='boolean'&&Number.isInteger(p.frames)&&p.frames>0))throw Error('Aufnahmeindex beschädigt.');if(!['disabled','legacy'].includes(s.recording.state))s.recording.state=s.recording.segments.length?'ready':'unavailable';s.recording.message=null;}else s.recording={state:'legacy',audio:'disabled',message:null,segments:[]};
     if(s.state==='active'){s.state='interrupted';s.reason='restart';s.endAt=s.lastSeenAt;}for(const p of s.photos){if(p.status==='pending')p.status='unavailable';if(p.status==='saved'){try{const st=fs.lstatSync(file(s.id,p.id));if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size!==p.bytes)throw Error();}catch{p.status='unavailable';p.bytes=0;p.at=null;}}}}
   }
   // Only our UUID-named orphan images / incomplete atomic writes are removed.
   const referenced=new Set(entries.flatMap(s=>s.photos.filter(p=>p.status==='saved').map(p=>s.id+'-'+p.id+'.jpg')));
   for(const name of fs.readdirSync(dir))if((/^[a-f0-9-]{36}-(tablet|usb)\.jpg$/.test(name)&&!referenced.has(name))||/^(index\.json|[a-f0-9-]{36}-(tablet|usb)\.jpg)\.[a-f0-9-]{36}\.tmp$/.test(name))fs.unlinkSync(path.join(dir,name));
   const recordDir=path.join(dir,'recordings');directory(recordDir);
   for(const name of fs.readdirSync(recordDir)){if(!uuid.test(name))continue;const sub=path.join(recordDir,name);if(fs.lstatSync(sub).isSymbolicLink())throw Error('Unsicherer Aufnahmeordner.');const session=entries.find(x=>x.id===name);if(!session){pendingDeletes.push(name);continue;}const known=new Set(session.recording.segments.map(p=>String(p.index).padStart(6,'0')+'.mp4'));for(const f of fs.readdirSync(sub))if(/^\d{6}(?:\.part)?\.mp4$/.test(f)&&!known.has(f))fs.unlinkSync(path.join(sub,f));session.recording.segments=session.recording.segments.filter(p=>{try{const st=fs.lstatSync(videoPath(name,p.index));return st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size===p.bytes;}catch{return false;}});}
   ready=true;if(pendingDeletes.length)cleanPending();prune();save();
  }
 }catch{error='Anwesenheitsjournal nicht verfügbar. data/presence, writer.lock und Schreibrechte prüfen; vorhandene Dateien bleiben erhalten.';ready=false;release();}
 function capture(s,frames){for(const p of s.photos){if(p.status==='saved')continue;const image=frames.find(f=>f.id===p.id);if(!image||!Buffer.isBuffer(image.jpeg)||!stamp(image.at)||now()-image.at>3500||image.at>now()+1000||image.jpeg.length>2097152||!jpegDimensions(image.jpeg))continue;
   try{atomic(file(s.id,p.id),image.jpeg);p.status='saved';p.at=image.at;p.bytes=image.jpeg.length;}catch{error=errorText;p.status='unavailable';}
  }if(now()-s.confirmedAt>=10000)for(const p of s.photos)if(p.status==='pending')p.status='unavailable';}
 function observe({kind,at=now(),confirmed=false,persons=1,frames=[]}={}){
  if(closed||!enabled||!ready)return;
  try{
   const time=now();if(!stamp(time)||!stamp(at))return;
   if(lastObservation!==null&&(time<lastObservation||time-lastObservation>15000)){stop(time<lastObservation?'clock-change':'camera-gap',active?.lastSeenAt);candidateAt=null;quality='unknown';}
   lastObservation=time;
   if(active&&time-active.lastSeenAt>45000){stop('camera-gap',active.lastSeenAt);candidateAt=null;}
   if(kind==='present'){
    if(candidateAt===null)candidateAt=at;
    emptySince=null;negative=0;
    if(!active&&confirmed&&!suppressed){active={id:crypto.randomUUID(),startAt:Math.min(candidateAt,at),confirmedAt:at,lastSeenAt:at,endAt:null,state:'active',reason:null,recording:{state:recorder?'starting':'unavailable',audio:'disabled',message:recorder?null:'Aufnahmehelfer nicht aktiv.',segments:[]},maxPersons:Math.max(1,Math.min(100,Math.floor(persons)||1)),photos:ids.map(id=>({id,status:'pending',at:null,bytes:0}))};entries.unshift(active);capture(active,frames);save();recorder?.begin(active);prune();}
    if(active){dirty=true;active.lastSeenAt=Math.max(active.lastSeenAt,at);active.maxPersons=Math.max(active.maxPersons,Math.max(1,Math.min(100,Math.floor(persons)||1)));quality='present';if(time-active.confirmedAt<=11000)capture(active,frames);}
   }else if(kind==='empty'){
    candidateAt=null;if(emptySince===null)emptySince=at;negative++;quality='checking';
    if(negative>=3&&time-emptySince>=(c.presenceEmptySeconds||10)*1000){suppressed=false;if(active){stop('empty',emptySince);save();}}
   }else{candidateAt=null;emptySince=null;negative=0;quality=kind==='held'?'held':'unknown';}
   if(active&&time-active.confirmedAt>10000)for(const p of active.photos)if(p.status==='pending'){p.status='unavailable';dirty=true;}
   if(dirty&&(!active||time-lastSave>=5000))save();if(time-lastPrune>=60000)prune();
  }catch{error=errorText;}
 }
 function snapshot(){if(ready&&!closed)try{if(now()-lastPrune>=60000)prune();}catch{error=errorText;}
  return {version:1,generatedAt:now(),enabled,configurable:permitted&&ready&&!closed&&c.presenceEnabled!==false,changing,collecting:enabled&&ready&&c.presenceEnabled!==false,demo:!!c.demo,error,retentionDays,maxEntries,maxMiB:maxBytes/1048576,retentionHours:48,recordingFPS:c.presenceRecordFPS||5,audioEnabled:!!c.presenceRecordAudio,bytes:entries.reduce((a,s)=>a+total(s),0),entries:entries.map(s=>{const status=s.state!=='active'?s.state:quality==='present'&&now()-s.lastSeenAt<=6500?'active':'uncertain';return {...s,recording:s.recording?{...s.recording,segments:s.recording.segments.map(p=>({...p,url:`/api/presence/journal/${s.id}/clip/${p.index}.mp4`}))}:null,status,durationMS:Math.max(0,(s.endAt??s.lastSeenAt)-s.startAt),photos:s.photos.map(p=>({...p,url:p.status==='saved'?`/api/presence/journal/${s.id}/${p.id}.jpg`:null}))};})};
 }
 function image(id,camera){if(!uuid.test(id)||!ids.includes(camera))throw new ServiceError('Journalbild nicht gefunden.',404);const p=entries.find(s=>s.id===id)?.photos.find(p=>p.id===camera);if(!ready||p?.status!=='saved')throw new ServiceError('Für diese Perspektive ist kein Bild gespeichert.',404);try{const bytes=read(file(id,camera),2097152);if(bytes.length!==p.bytes||!jpegDimensions(bytes))throw Error();return {jpeg:bytes,at:p.at};}catch{throw new ServiceError('Journalbild nicht mehr verfügbar.',404);}}
 function recordState(id,value){const s=entries.find(s=>s.id===id);if(!ready||!s)return;const allowed=['disabled','starting','recording','finishing','ready','unavailable'];if(!allowed.includes(value.state))return;Object.assign(s.recording,value);try{save();}catch{error=errorText;}}
 function recordSegment(id,p){const s=entries.find(s=>s.id===id);if(!ready||!s)return;if(s.recording.segments.some(x=>x.index===p.index))return;s.recording.segments.push(p);s.recording.segments.sort((a,b)=>a.fromAt-b.fromAt);try{save();prune();}catch{error=errorText;}}
 function video(id,n){if(!uuid.test(id)||!Number.isInteger(n)||n<0||n>12000)throw new ServiceError('Aufnahme nicht gefunden.',404);const p=entries.find(s=>s.id===id)?.recording?.segments.find(p=>p.index===n);if(!ready||!p)throw new ServiceError('Aufnahme nicht mehr verfügbar.',404);try{const f=videoPath(id,n),fd=fs.openSync(f,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW),st=fs.fstatSync(fd);if(!st.isFile()||st.nlink!==1||st.size!==p.bytes){fs.closeSync(fd);throw Error();}return {fd,size:st.size};}catch{throw new ServiceError('Aufnahmedatei nicht verfügbar.',404);}}
 async function remove(id){if(!uuid.test(id))throw new ServiceError('Ungültiges Ereignis.',400);if(!ready)throw new ServiceError('Journal nicht beschreibbar.',503);const s=entries.find(s=>s.id===id);if(!s)throw new ServiceError('Ereignis bereits entfernt.',404);const oldEntries=entries,oldActive=active,oldSuppressed=suppressed,oldPending=[...pendingDeletes];if(s===active){suppressed=true;active=null;emptySince=null;negative=0;candidateAt=null;}entries=entries.filter(x=>x!==s);pendingDeletes.push(id);try{save();}catch{entries=oldEntries;active=oldActive;suppressed=oldSuppressed;pendingDeletes=oldPending;throw new ServiceError('Löschen konnte nicht gespeichert werden. Schreibrechte prüfen.',503);}try{await recorder?.cancel(id);cleanPending();return {message:'Ereignis und alle zugehörigen Dateien gelöscht.'};}catch{error='Ereignis ist ausgeblendet; Dateien konnten noch nicht vollständig entfernt werden. Schreibrechte prüfen. Bereinigung wird wiederholt.';throw new ServiceError(error,503);}}

 async function setEnabled(value){
  if(typeof value!=='boolean')throw new ServiceError('Protokollierung ein oder aus wählen.',400);
  if(!permitted||c.presenceEnabled===false)throw new ServiceError('Auf dem Mac mini PRESENCE_ENABLED und PRESENCE_LOG_ENABLED freigeben und die App neu starten.',403);
  if(!ready||closed)throw new ServiceError('Journal nicht beschreibbar. Datenordner und Schreibrechte prüfen.',503);
  if(changing)throw new ServiceError('Aufnahme wird gerade beendet. Kurz warten.',409);
  if(enabled===value)return snapshot();
  const previous={enabled,entries:structuredClone(entries),activeID:active?.id,candidateAt,lastObservation,quality,suppressed,emptySince,negative};
  const ending=!value?active:null;enabled=value;
  if(ending){active=null;ending.endAt=ending.lastSeenAt;ending.state='interrupted';ending.reason='disabled';for(const p of ending.photos)if(p.status==='pending')p.status='unavailable';}
  candidateAt=null;lastObservation=null;quality='unknown';suppressed=false;emptySince=null;negative=0;
  try{save();}catch{enabled=previous.enabled;entries=previous.entries;active=entries.find(s=>s.id===previous.activeID)||null;({candidateAt,lastObservation,quality,suppressed,emptySince,negative}=previous);throw new ServiceError('Einstellung konnte nicht gespeichert werden. Schreibrechte prüfen.',503);}
  changing=true;
  try{if(ending)await recorder?.stop(ending.id);}finally{changing=false;}
  return snapshot();
 }
 return {observe,snapshot,image,video,remove,setEnabled,recordState,recordSegment,start(){if(timer||closed||!ready)return;recorder?.start();timer=setInterval(()=>{try{if(active&&now()-active.lastSeenAt>45000){stop('camera-gap',active.lastSeenAt);save();}prune();}catch{error=errorText;}},10000).unref();},close(){if(closed)return;closed=true;clearInterval(timer);if(ready)try{stop('shutdown',active?.lastSeenAt);save();}catch{error=errorText;}closing=Promise.resolve(recorder?.close()).finally(release);if(!recorder)release();},finished(){return closing;}};
}
