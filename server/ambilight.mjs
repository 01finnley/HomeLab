import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {ServiceError} from './providers.mjs';import {createColourSampler} from './ambilight-sampler.mjs';
import {ambilightSettings,colourTarget,smoothColour,validScreen,PHOTO_SCREEN} from '../public/ambilight-model.mjs';
function privateDirectory(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});const s=fs.lstatSync(dir);if(!s.isDirectory()||s.isSymbolicLink())throw Error('directory');}
export function createAmbilight(c,devices,cameras,{now=Date.now,sampler=createColourSampler(c),automatic=true,audit=()=>{}}={}){
 let settings=ambilightSettings(),calibrated=false,storageError=null,active=false,closed=false,phase='off',message='Leinwand auswählen, speichern und Ambilight einschalten.',lease=null,prior=null,epoch=0,task=null,startup=null,stopping=null,timer=null,detecting=false;
 let colour=null,sampleColour=null,lastSampleAt=null,lastWriteAt=null,lastFrameAt=null,latencyMS=null,lastSource=null,smoothedAt=null,lastSent=null;
 const file=path.join(c.root,'data',c.demo?'demo-ambilight.json':'ambilight.json');
 try{if(fs.existsSync(file)){const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>16384||st.nlink!==1)throw Error();const saved=JSON.parse(fs.readFileSync(fd,'utf8'));if(saved.version!==1||typeof saved.calibrated!=='boolean')throw Error();settings=ambilightSettings(saved.settings);calibrated=saved.calibrated;fs.fchmodSync(fd,0o600);}finally{fs.closeSync(fd);}}}catch{storageError='Ambilight-Einstellungen nicht lesbar. data/ambilight.json und Schreibrechte prüfen.';}
 function save(next){let fd;const temp=file+'.'+crypto.randomUUID()+'.tmp';try{privateDirectory(path.dirname(file));fd=fs.openSync(temp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify({version:1,calibrated:true,settings:next}));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temp,file);}catch{throw new ServiceError('Kalibrierung konnte nicht gespeichert werden. Rechte für data/ prüfen.',503);}finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(temp);}catch{}}}
 function unavailable(){return storageError||(!c.demo&&c.ambilightEnabled===false?'Ambilight ist in .env deaktiviert.':!c.demo&&(!c.devicesEnabled||!c.devicesActions)?'WiZ-Lichtsteuerung in .env freigeben.':!c.demo&&(!c.cameraViewing||!c.presenceUSBEnabled)?'Logitech und Kameraansicht auf dem Mac mini aktivieren.':!sampler.available()?'Auf dem Mac mini einmal npm run ambilight:setup ausführen.':null);}
 function cameraReady(){try{const image=cameras.frame('usb');return Number.isFinite(image.at)&&now()-image.at<=1500&&image.at<=now()+1000;}catch{return false;}}
 function snapshot(){return {cameraReady:cameraReady(),version:1,generatedAt:now(),demo:!!c.demo,available:!unavailable(),active,phase,message:unavailable()||message,settings:structuredClone(settings),calibrated,target:'wiz',source:'usb',fps:c.ambilightFPS||4,colour:colour?{rgb:[...colour.rgb],brightness:colour.brightness}:null,sample:sampleColour?{rgb:[...sampleColour.rgb],luma:sampleColour.luma}:null,lastSampleAt,lastWriteAt,latencyMS,changing:!!startup||!!stopping};}
 function frame(){const image=cameras.frame('usb');if(!image||!Number.isFinite(image.at)||now()-image.at>1500||image.at>now()+1000)throw new ServiceError('Logitech-Bild ist veraltet. Kamera prüfen und Ambilight erneut starten.',503);return image;}
 async function analyse(image,detect=false){
  if(c.demo){const t=now()/7000,rgb=[Math.round(100+85*Math.sin(t)),Math.round(115+75*Math.sin(t+2)),Math.round(135+85*Math.sin(t+4))];return {rgb,luma:.3,coverage:.95,width:960,height:540,candidates:detect?[{confidence:.82,roi:PHOTO_SCREEN.map(p=>({...p}))}]:[]};}
  return sampler.sample(image,settings.roi,{detect});
 }
 function checkFormat(sample){if(settings.frameAspect&&Math.abs(sample.width/sample.height/settings.frameAspect-1)>.06)throw new ServiceError('Logitech-Bildformat geändert. Leinwand neu kalibrieren.',409);}
 const valid=revision=>!closed&&active&&epoch===revision&&lease!==null;
 function schedule(started=now()){clearTimeout(timer);if(automatic&&active&&!closed)timer=setTimeout(tick,Math.max(20,1000/(c.ambilightFPS||4)-(now()-started))).unref();}
 async function outputSample(sample,image,revision){
  if(!valid(revision))return;if(now()-image.at>1500)throw new ServiceError('Farbbild nicht mehr aktuell. Ambilight angehalten.',503);checkFormat(sample);
  const target=colourTarget(sample,settings),at=now();sampleColour=sample;lastSampleAt=at;latencyMS=Math.max(0,at-image.at);
  const next=smoothColour(colour,target,smoothedAt===null?1000/(c.ambilightFPS||4):at-smoothedAt,settings.smoothingMS);smoothedAt=at;colour=next;
  if(lastSent&&Math.max(...next.rgb.map((n,i)=>Math.abs(n-lastSent.rgb[i])))<4&&Math.abs(next.brightness-lastSent.brightness)<2&&at-(lastWriteAt||0)<5000)return;
  await devices.streamWiz(lease,next,{guard:()=>valid(revision)&&now()-image.at<=1500});
  if(valid(revision)){lastWriteAt=now();lastSent={rgb:[...next.rgb],brightness:next.brightness};message=sample.luma<.008?(settings.followBrightness?'Dunkle Szene · WiZ wird sanft gedimmt.':'Dunkle Szene · Lichtfarbe wird ruhig gehalten.'):'Leinwandfarbe wird auf WiZ übertragen.';}
 }
 function tick(){
  if(closed||!active||task)return task||Promise.resolve();const revision=epoch,started=now();
  task=Promise.resolve().then(async()=>{try{
   const image=frame();if(lastFrameAt===image.at)return;lastFrameAt=image.at;
   const signature=image.hash;if(!c.demo&&signature&&lastSource?.signature===signature){if(now()-lastSource.at>8000)throw new ServiceError('Logitech-Bild möglicherweise eingefroren. Ambilight angehalten.',503);}else lastSource={signature,at:now()};
   const result=await analyse(image);await outputSample(result,image,revision);
  }catch(error){if(!valid(revision))return;if(error.status===409&&/gerade aktualisiert/.test(error.message))return;const text=error instanceof ServiceError?error.message:'Farbauswertung fehlgeschlagen. Ambilight erneut starten.';queueMicrotask(()=>stop({fault:text}));}
  }).finally(()=>{task=null;schedule(started);});return task;
 }
 function start(){
  if(closed)throw new ServiceError('Ambilight beendet.',503);if(startup||stopping||detecting)throw new ServiceError('Ambilight wird gerade umgeschaltet.',409);if(active)return Promise.resolve(snapshot());
  const error=unavailable();if(error)throw new ServiceError(error,503);if(!calibrated)throw new ServiceError('Zuerst die Leinwand-Ecken speichern.',409);const revision=++epoch;
  startup=(async()=>{try{
   await devices.inspect('wiz');if(epoch!==revision||closed)throw new ServiceError('Ambilight-Start abgebrochen.',409);
   let image=frame(),result=await analyse(image);if(now()-image.at>1000&&epoch===revision&&!closed){image=frame();result=await analyse(image);}checkFormat(result);if(epoch!==revision||closed||now()-image.at>1500)throw new ServiceError('Ambilight-Start abgebrochen oder Kamerabild veraltet.',409);
   await audit({source:'ambilight',target:{kind:'light',id:'wiz',action:'start'},result:'requested',demo:!!c.demo});
   if(epoch!==revision||closed)throw new ServiceError('Ambilight-Start abgebrochen.',409);
   const claim=devices.claimWiz();lease=claim.token;prior=claim.state;active=true;phase='active';lastFrameAt=image.at;lastSource={signature:image.hash,at:now()};lastSent=null;smoothedAt=null;colour={rgb:prior.rgb?.some(n=>n>0)?prior.rgb:result.rgb.some(n=>n>0)?result.rgb:[255,255,255],brightness:prior.on?Math.min(settings.maxBrightness,prior.brightness||settings.maxBrightness):1};
   await outputSample(result,image,revision);if(!valid(revision))throw new ServiceError('Ambilight-Start abgebrochen.',409);schedule();return snapshot();
  }catch(error){if(epoch===revision){active=false;phase='fault';message=error.message||'Ambilight konnte nicht starten.';if(lease){try{await devices.streamWiz(lease,prior,{restore:true});}catch{}devices.releaseWiz(lease);lease=null;}sampler.idle();}throw error;}
  finally{startup=null;}})();return startup;
 }
 function stop({restore=true,fault=null,reason='manual'}={}){
  if(stopping)return stopping;epoch++;active=false;clearTimeout(timer);sampler.idle();
  stopping=(async()=>{await startup?.catch(()=>{});await task?.catch(()=>{});const token=lease,previous=prior;
   try{if(token&&restore&&previous)await devices.streamWiz(token,previous,{restore:true,guard:()=>!closed&&lease===token});}
   catch{fault=(fault?fault+' ':'')+'Vorheriger WiZ-Zustand konnte nicht bestätigt werden.';}
   finally{if(token)devices.releaseWiz(token);lease=null;prior=null;lastSource=null;phase=fault?'fault':'off';message=fault||(reason==='device-manual'?'Manuelle WiZ-Bedienung hat Ambilight beendet.':'Ambilight aus · vorheriger WiZ-Zustand wiederhergestellt.');try{if(token)await audit({source:'ambilight',target:{kind:'light',id:'wiz',action:'stop'},result:fault?'failed-or-unknown':'accepted',demo:!!c.demo});}catch{}}
   return snapshot();
  })().finally(()=>stopping=null);return stopping;
 }
 return {snapshot,tick,stopForManual(){return stop({restore:false,reason:'device-manual'});},blocked(id){return id==='wiz'&&lease!==null;},
  async control(value){if(!value||Array.isArray(value)||Object.keys(value).length!==1||typeof value.enabled!=='boolean')throw new ServiceError('Ambilight ein oder aus wählen.',400);return value.enabled?start():stop();},
  async configure(value){if(active||startup||stopping||detecting)throw new ServiceError('Ambilight vor dem Kalibrieren ausschalten.',409);if(storageError)throw new ServiceError(storageError,503);let next;try{next=ambilightSettings(value);}catch(e){throw new ServiceError(e.message,400);}save(next);settings=next;calibrated=true;message='Leinwand gespeichert. Ambilight kann jetzt starten.';return snapshot();},
  async detect(){if(active||startup||stopping||detecting)throw new ServiceError('Ambilight vor dem Erkennen ausschalten.',409);const error=unavailable();if(error)throw new ServiceError(error,503);const image=frame();detecting=true;try{const result=await analyse(image,true);return {version:1,width:result.width,height:result.height,candidates:(Array.isArray(result.candidates)?result.candidates:[]).filter(r=>validScreen(r.roi)&&Number.isFinite(r.confidence)&&r.confidence>=0&&r.confidence<=1).slice(0,6)};}finally{detecting=false;sampler.idle();}},
  async close(){if(closed)return;await stop({reason:'shutdown'});closed=true;sampler.close();}
 };
}
