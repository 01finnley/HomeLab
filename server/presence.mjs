import {cameraFrame,detectPerson} from './presence-camera.mjs';
import {ServiceError} from './providers.mjs';
import {createUSBCamera,fuseCameraDetections} from './presence-usb.mjs';
import {createPresenceAudio} from './presence-audio.mjs';
import {estimatedRoomPositions} from './presence-position.mjs';
export function createPresence(c,devices,{now=Date.now,frame=cameraFrame,detect=detectPerson,audio=null,usb=null,audit=()=>{},observe=()=>{},blocked=()=>false}={}){
 const enabled=c.demo||c.presenceEnabled===true,actions=enabled&&(c.demo||c.presenceActions===true)&&c.devicesEnabled&&c.devicesActions;
 const sound=audio||createPresenceAudio(c,{now}),secondary=usb||createUSBCamera(c,{now});
 let cameraReports=[];const imageHashes=new Map();
 let lastVisual=null;
 let writeFailed=false;
 let timer=null,closed=false,running=false,epoch=0,demoState='present',positive=0,negative=0,emptySince=null,dimAt=null,lastFresh=0,pausedUntil=0,fault=null;
 const owned=new Map(),retryRead=new Map(),events=[];
 let positions=[];
 const state={occupancy:'unknown',phase:'waiting',checkedAt:null,seenAt:null,confidence:null,persons:0,message:enabled?'Warte auf ein Kamerabild':'Personenerkennung in .env aktivieren'};
 const event=message=>{events.unshift({at:now(),message});events.length=Math.min(events.length,12);};
 function resetAbsence(){emptySince=null;negative=0;positive=0;dimAt=null;}
 function pause(seconds=c.presenceManualSeconds||600,message='Manuell bedient · Automatik pausiert'){
  epoch++;pausedUntil=now()+seconds*1000;owned.clear();resetAbsence();state.phase='paused';event(message);
 }
 function snapshot(){return {version:1,audio:sound.snapshot(),cameras:cameraReports.map(r=>({...r})),enabled,demo:!!c.demo,actions,intervalMS:c.presenceIntervalMS||1000,positions:state.occupancy==='present'&&now()-lastFresh<=6500?positions:[],positionEstimated:true,occupancy:state.occupancy,phase:fault?'fault':pausedUntil>now()?'paused':!actions&&enabled?'observe':state.phase,checkedAt:state.checkedAt,seenAt:state.seenAt,confidence:state.confidence,persons:state.persons,message:fault||state.message,pausedUntil:pausedUntil>now()?pausedUntil:null,absenceSeconds:emptySince===null?0:Math.max(0,Math.floor((now()-emptySince)/1000)),emptySeconds:c.presenceEmptySeconds||10,dimSeconds:c.presenceDimSeconds||3,dimLevel:c.presenceDimLevel||15,targets:c.presenceTargets||['wiz','tapo'],events:[...events]};}
 async function command(cmd,revision){
  const valid=()=>{if(closed||epoch!==revision||pausedUntil>now()||fault||blocked(cmd.id)||now()-lastFresh>8000)throw new ServiceError('Präsenzaktion verworfen: neuerer Zustand oder kein frisches Kamerabild.',409);};
  valid();try{await devices.control(cmd,{before:async value=>{valid();await audit({target:{kind:'light',...value},source:'presence',result:'requested',demo:!!c.demo});},after:(value,result)=>audit({target:{kind:'light',...value},source:'presence',result,demo:!!c.demo})});}catch(error){writeFailed=error.status!==409;throw error;}
 }
 async function apply(present,revision){
  if(!actions||fault||pausedUntil>now())return;
  const targets=(c.presenceTargets||['wiz','tapo']).filter(id=>!blocked(id));for(const id of c.presenceTargets||['wiz','tapo'])if(blocked(id))owned.delete(id);
  if(present&&targets.every(id=>{const r=owned.get(id);return r&&!r.dimmed&&!r.off||retryRead.get(id)>now();}))return;
  if(!present&&targets.every(id=>!owned.has(id)||owned.get(id).off))return;
  // Every transition reads fresh light states; human controls use the same device lock.
  const report=devices.inspect?null:await devices.snapshot({fresh:true});
  for(const id of targets){
   if(blocked(id))continue;
   if(closed||epoch!==revision||now()-lastFresh>8000)return;
   if(retryRead.get(id)>now())continue;
   const d=devices.inspect?await devices.inspect(id):report.devices.find(d=>d.id===id);
   if(closed||epoch!==revision)return;
   if(d?.availability!=='online'||!d.controllable){retryRead.set(id,now()+(d?.availability==='auth'?300000:30000));continue;}retryRead.delete(id);
   if(now()-lastFresh>8000)return;
   if(present){
    let record=owned.get(id);
    if(!record){record={brightness:d.state.brightness||c.presenceOnLevel||70,dimmed:false,off:false};owned.set(id,record);}
    if(!d.state.on||record.dimmed||record.off){await command({id,on:true,brightness:record.brightness},revision);record.dimmed=false;record.off=false;event(id+' · Licht an / Helligkeit wiederhergestellt');}
   }else{
    const record=owned.get(id);if(!record)continue;
    if(!record.dimmed&&!record.off&&d.state.on){await command({id,brightness:Math.min(record.brightness,c.presenceDimLevel||15)},revision);record.dimmed=true;event(id+' · Abwesenheit bestätigt, gedimmt');}
    else if(record.dimmed&&!record.off&&dimAt!==null&&now()-dimAt>=(c.presenceDimSeconds||3)*1000){await command({id,on:false},revision);record.off=true;event(id+' · Licht aus');}
   }
  }
 }
 function audioSupportsVisual(){
  const a=sound.snapshot(),at=now();
  // Audio never starts a lighting session and cannot prolong it indefinitely (TV/music).
  return a.enabled&&a.status==='ready'&&Number.isFinite(a.lastActivityAt)&&lastVisual!==null&&at-lastVisual<=45000&&a.lastActivityAt>=lastVisual&&at-a.lastActivityAt<=15000;
 }
 async function tick(){
  if(closed||running||!enabled)return snapshot();running=true;writeFailed=false;const revision=epoch,started=now();
  try{
   let result,frames=[];
   if(c.demo){cameraReports=['tablet','usb'].map(id=>({id,label:id==='usb'?'Logitech / USB · Demo':'Tablet · Demo',status:demoState==='unknown'?'unavailable':'ready',confidence:demoState==='present'?.98:0,message:null}));result=demoState==='unknown'?{confidence:0,persons:0,brightness:0,contrast:0}:{confidence:demoState==='present'?.98:0,persons:demoState==='present'?1:0,brightness:.45,contrast:.2,boxes:demoState==='present'?[{x:.35+Math.sin(now()/9000)*.15,y:.2,width:.22,height:.38,confidence:.98}]:[]};lastFresh=now();}
   else{
    const read=async(id,load,calibration)=>{
     try{const image=await load(),arrived=now(),at=image.at??arrived,old=imageHashes.get(id);if(!old||image.hash!==old.hash)imageHashes.set(id,{hash:image.hash,at:arrived});
      if(arrived-imageHashes.get(id).at>8000)throw new ServiceError('Kamerabild unverändert: möglicher eingefrorener Stream. Licht bleibt unverändert.',503);
      const result=await detect(c,image.jpeg);if(now()-started>10000)throw new ServiceError('Kamerabild nicht mehr aktuell.',503);
      return {id,result,jpeg:image.jpeg,positions:estimatedRoomPositions(result.boxes,calibration),at};
     }catch(error){return {id,error:error instanceof ServiceError?error:new ServiceError('Kamera oder Erkennung nicht verfügbar.',503)};}
    };
    const reads=[read('tablet',()=>frame(c),c)];
    if(c.presenceUSBEnabled)reads.push(read('usb',()=>secondary.frame(),{...c,presenceCameraX:c.presenceUSBX,presenceCameraZ:c.presenceUSBZ,presenceCameraYaw:c.presenceUSBYaw,presenceCameraHFOV:c.presenceUSBHFOV,presenceCameraVFOV:c.presenceUSBVFOV,presenceCameraMirrored:c.presenceUSBMirrored}));
    const readings=await Promise.all(reads);
    for(const r of readings)if(r.result&&now()-r.at>8000){r.error=new ServiceError('Kamerabild nicht mehr aktuell. Licht bleibt unverändert.',503);delete r.result;delete r.positions;}
    frames=readings.filter(r=>r.result).map(r=>({id:r.id,jpeg:r.jpeg,at:r.at}));
    cameraReports=readings.map(r=>({id:r.id,label:r.id==='usb'?'Logitech / USB':'Tablet',status:r.error?'unavailable':r.result.brightness<.025||r.result.contrast<.008?'unclear':'ready',confidence:r.result?.confidence??null,message:r.error?.message||null}));
    result=fuseCameraDetections(readings,c.presenceConfidence||.6);lastFresh=Math.max(...readings.filter(r=>r.result).map(r=>r.at));
   }
   if(closed||revision!==epoch)return snapshot();
   state.checkedAt=now();state.confidence=result.confidence;state.persons=result.persons;
   if(result.brightness<.025||result.contrast<.008)throw new ServiceError('Kamerabild zu dunkel oder verdeckt. Abwesenheit wird nicht angenommen.',503);
   if(result.confidence>=(c.presenceConfidence||.6)){
    negative=0;emptySince=null;positive++;state.seenAt=now();state.occupancy=positive>=2?'present':'checking';state.phase=positive>=2?'occupied':'confirming';state.message=positive>=2?'Person im Raum erkannt':'Person erkannt · wird bestätigt';
    observe({kind:'present',at:state.seenAt,confirmed:positive>=2,persons:state.persons,frames});
    if(positive>=2){lastVisual=now();positions=result.positions||estimatedRoomPositions(result.boxes,c);state.phase='occupied';dimAt=null;await apply(true,revision);}
   }else if(result.confidence>.15){observe({kind:'unknown'});resetAbsence();state.occupancy='unknown';state.phase='uncertain';state.message='Erkennung unsicher · Licht bleibt unverändert';}
   else if(audioSupportsVisual()){
    observe({kind:'held'});resetAbsence();positions=[];state.occupancy='likely';state.persons=0;state.phase='held';state.message='Tonaktivität stützt die letzte Sichtung · keine sichere Personenerkennung';
   }else{
    observe({kind:'empty',at:now()});positive=0;negative++;if(emptySince===null)emptySince=now();state.occupancy='empty';state.message='Keine Person im Bild';state.phase='countdown';
    if(negative>=3&&now()-emptySince>=(c.presenceEmptySeconds||10)*1000){state.phase=dimAt===null?'dimming':'empty';await apply(false,revision);if(dimAt===null)dimAt=now();}
   }
  }catch(error){
   if(closed||epoch!==revision)return snapshot();
   if(error instanceof ServiceError&&error.status===409){state.message='Licht gerade manuell aktualisiert · nächste Kameraprüfung abwarten';resetAbsence();}
   else if(writeFailed){fault='Lichtaktion nicht bestätigt. Automatik pausiert; Geräte prüfen und „Fortsetzen“ wählen.';epoch++;resetAbsence();event(fault);}
   else{observe({kind:'unknown'});positions=[];state.occupancy='unknown';state.phase='unavailable';state.message=error instanceof ServiceError?error.message:'Kamera oder Erkennung nicht verfügbar.';resetAbsence();}
  }finally{running=false;}
  return snapshot();
 }
 return {snapshot,tick,start(){if(!enabled||timer||closed)return;sound.start();secondary.start();const loop=async()=>{const started=Date.now();await tick();if(!closed)timer=setTimeout(loop,Math.max(100,(c.presenceIntervalMS||1000)-(Date.now()-started))).unref();};timer=setTimeout(loop,0).unref();},
  manual(){pause();},
  async control(value){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==1||!['pause','resume','demo'].includes(Object.keys(value)[0]))throw new ServiceError('Ungültige Präsenzaktion.',400);
   if(value.pause===true){pause();return snapshot();}
   if(value.resume===true){if(!enabled)throw new ServiceError('PRESENCE_ENABLED zuerst in .env aktivieren.',403);epoch++;pausedUntil=0;fault=null;owned.clear();retryRead.clear();lastVisual=null;resetAbsence();event('Automatik fortgesetzt · neue Erkennung erforderlich');return snapshot();}
   if(c.demo&&['present','empty','unknown'].includes(value.demo)){demoState=value.demo;await tick();return snapshot();}
   throw new ServiceError('Ungültige Präsenzaktion.',400);
  },close(){closed=true;epoch++;clearTimeout(timer);sound.close();secondary.close();owned.clear();}};
}
