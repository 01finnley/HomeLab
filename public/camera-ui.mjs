import {cameraDefinitions,validateCameras,cameraStatus,playbackDelay} from './camera-model.mjs';
import {placeNodeLabel} from './live-data.mjs';
export function createCameraPanel({changed=()=>{},notice=()=>{}}={}){
 const $=id=>document.getElementById(id),dialog=$('camera-dialog'),stage=$('camera-image'),portals=new Map();
 let report=null,received=0,timer=null,active=false,room=true,selected='tablet',delay=0,paused=false,pauseAt=null,dead=false,loading=false,previews=innerWidth>=700,tab='lights',lastFailed=false;
 const current=()=>report?.cameras.find(c=>c.id===selected),serverNow=()=>Number.isFinite(report?.generatedAt)?report.generatedAt+(Date.now()-received):Date.now();
 const setImage=(img,url)=>{if(img.getAttribute('src')===url)return;img.removeAttribute('data-failed');if(url)img.src=url;else img.removeAttribute('src');};
 for(const d of cameraDefinitions){
  const button=document.createElement('button');button.className='camera-select';button.type='button';button.setAttribute('aria-label',d.label+' öffnen');button.innerHTML='<i aria-hidden="true">▣</i><span><strong></strong><small></small></span><b aria-hidden="true">↗</b>';button.querySelector('strong').textContent=d.label;button.addEventListener('click',()=>open(d.id));$('camera-list').append(button);
  const portal=document.createElement('button');portal.className='camera-portal';portal.type='button';portal.setAttribute('aria-label',d.label+' Livebild öffnen');const img=document.createElement('img');img.alt='Live-Vorschau '+d.label;const label=document.createElement('span');label.className='camera-portal-label';const title=document.createElement('span'),badge=document.createElement('small');title.textContent=d.short;label.append(title,badge);portal.append(img,label);$('camera-portals').append(portal);portal.addEventListener('click',()=>open(d.id));img.onerror=()=>img.dataset.failed='true';
  const line=document.createElementNS('http://www.w3.org/2000/svg','line'),dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('r','2.5');$('camera-portal-lines').append(line,dot);
  portals.set(d.id,{button,portal,img,badge,line,dot,shown:false});
  const choice=document.createElement('button');choice.type='button';choice.textContent=d.short;choice.addEventListener('click',()=>open(d.id));choice.dataset.camera=d.id;$('camera-choice').append(choice);
 }
 function streams(){
  const visible=active&&room&&previews&&!document.querySelector('dialog[open]')&&!document.hidden;$('camera-portals').hidden=!visible;
  for(const [id,p] of portals){const c=report?.cameras.find(c=>c.id===id),show=visible&&p.shown;setImage(p.img,show&&c?.status==='ready'&&!lastFailed?'/api/cameras/'+id+'/stream':'');p.portal.style.opacity=show?'1':'0';p.portal.style.pointerEvents=show?'auto':'none';p.portal.tabIndex=show?0:-1;p.line.style.display=show?'':'none';p.dot.style.display=show?'':'none';}
 }
 function connect(){if(!dialog.open||document.hidden||!active)return;setImage(stage,paused?'/api/cameras/'+selected+'/frame?at='+Math.round(pauseAt):'/api/cameras/'+selected+'/stream'+(delay?'?delay='+delay.toFixed(1):''));render();}
 function render(){
  const c=current(),isReady=c?.status==='ready'&&!lastFailed;
  $('camera-preview-toggle').setAttribute('aria-pressed',String(previews));
  for(const [id,p] of portals){const camera=report?.cameras.find(c=>c.id===id);p.button.querySelector('small').textContent=lastFailed?'Verbindung zum Mac prüfen':cameraStatus(camera);p.button.dataset.ready=String(camera?.status==='ready');p.portal.dataset.ready=String(camera?.status==='ready');p.badge.textContent=report?.demo?'DEMO':camera?.status==='ready'?'LIVE':'OFFLINE';}
  if(dialog.open){
   $('camera-ambilight').hidden=selected!=='usb';
   $('camera-title').textContent=cameraDefinitions.find(d=>d.id===selected).label;
   const mode=paused?'PAUSIERT':delay?'RÜCKBLICK':'LIVE';$('camera-mode').textContent=(report?.demo?'DEMO · ':'')+mode;$('camera-stamp').dataset.mode=paused?'paused':delay?'replay':'live';
   const stamp=paused?pauseAt:Math.min(serverNow(),c?.latestAt||serverNow())-delay*1000;$('camera-frame-time').textContent='≈ '+new Date(stamp).toLocaleTimeString('de-DE');
   $('camera-offset').textContent=paused?'Standbild':delay?'−'+delay.toFixed(1).replace('.',',')+' s hinter Live':'Live';$('camera-seek').value=String(-delay);$('camera-seek').disabled=!isReady;$('camera-rewind').disabled=!isReady||c.bufferSeconds<29;
   $('camera-play').textContent=paused?'▷ Weiter':'Ⅱ Pause';$('camera-play').setAttribute('aria-label',paused?'Wiedergabe fortsetzen':'Wiedergabe pausieren');$('camera-play').disabled=!isReady;
   const hasImage=stage.naturalWidth>0&&!!stage.getAttribute('src')&&!stage.dataset.failed;$('camera-empty').hidden=isReady&&hasImage;
   $('camera-empty').textContent=lastFailed?'Verbindung zum Mac mini unterbrochen.':!c?.enabled?'Diese Kamera ist noch nicht aktiviert. CAMERA_VIEW.md enthält die Einrichtung.':!isReady?cameraStatus(c):paused&&stage.dataset.failed?'Standbild abgelaufen. Zurück zu Live wechseln.':delay&&delay>(c?.bufferSeconds||0)?'Der 30-Sekunden-Puffer wird noch aufgebaut …':'Kamerabild wird verbunden …';
   $('camera-buffer-note').textContent=c?'Puffer '+c.bufferSeconds+' / 30 s · '+c.fps+' Bilder/s'+(c.limited?' · Speichergrenze':''):'Status wird geladen …';$('camera-source-note').textContent=report?.demo?'Simulierte Vorschau · keine echte Kamera':'Nur LAN / VPN · kein Audio';
   for(const b of $('camera-choice').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.camera===selected));
  }streams();
 }
 async function refresh(){if(loading||dead||!active||document.hidden)return;loading=true;try{const response=await fetch('/api/cameras',{cache:'no-store',signal:AbortSignal.timeout(4500)});if(!response.ok)throw Error('Kamerastatus nicht erreichbar');report=validateCameras(await response.json());received=Date.now();lastFailed=false;changed(report);
   for(const p of portals.values())if(p.img.dataset.failed)setImage(p.img,'');
   if(dialog.open&&!paused&&stage.dataset.failed&&current()?.status==='ready'){setImage(stage,'');connect();}
  }catch{lastFailed=true;}finally{loading=false;render();}}
 function schedule(){clearTimeout(timer);if(!active||dead||document.hidden)return;const loop=async()=>{await refresh();if(active&&!dead&&!document.hidden)timer=setTimeout(loop,2000);};loop();}
 function open(id){if(!cameraDefinitions.some(c=>c.id===id))return;selected=id;delay=0;paused=false;pauseAt=null;setImage(stage,'');if(!dialog.open)dialog.showModal();streams();connect();refresh();}
 function chooseTab(name){tab=name;const cameras=tab==='cameras';$('camera-list').hidden=!cameras;$('devices-list').hidden=cameras;$('devices-tab-lights').setAttribute('aria-selected',String(!cameras));$('devices-tab-cameras').setAttribute('aria-selected',String(cameras));$('devices-refresh').hidden=cameras;$('devices-count').hidden=cameras;}
 $('devices-tab-lights').addEventListener('click',()=>chooseTab('lights'));$('devices-tab-cameras').addEventListener('click',()=>chooseTab('cameras'));
 for(const [id,name] of [['devices-tab-lights','cameras'],['devices-tab-cameras','lights']])$(id).addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();chooseTab(name);$(name==='lights'?'devices-tab-lights':'devices-tab-cameras').focus();}});
 $('camera-preview-toggle').addEventListener('click',()=>{previews=!previews;render();});
 $('camera-seek').addEventListener('input',()=>{$('camera-offset').textContent='−'+Math.abs(Number($('camera-seek').value)).toFixed(1).replace('.',',')+' s hinter Live';});
 $('camera-seek').addEventListener('change',()=>{delay=playbackDelay(-Number($('camera-seek').value),current());paused=false;setImage(stage,'');connect();});
 $('camera-rewind').addEventListener('click',()=>{delay=30;paused=false;setImage(stage,'');connect();});
 $('camera-live').addEventListener('click',()=>{delay=0;paused=false;setImage(stage,'');connect();});
 $('camera-play').addEventListener('click',()=>{if(!paused){pauseAt=Math.round((current()?.latestAt||serverNow())-delay*1000);paused=true;}else{const age=(serverNow()-pauseAt)/1000;if(age>30){notice('Standbild liegt außerhalb des Puffers · zurück zu Live.');delay=0;}else delay=playbackDelay(age,current());paused=false;}setImage(stage,'');connect();});
 $('camera-fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(dialog.requestFullscreen)await dialog.requestFullscreen();else notice('Für Vollbild den Kioskmodus des Tablets verwenden.');}catch{notice('Vollbild wird von diesem Browser nicht unterstützt.');}});
 stage.onload=()=>render();stage.onerror=()=>{stage.dataset.failed='true';render();};dialog.addEventListener('close',()=>{if(document.fullscreenElement===dialog)document.exitFullscreen().catch(()=>{});setImage(stage,'');streams();});
 return {open,setVisible(value){active=value;if(!active){clearTimeout(timer);setImage(stage,'');streams();}else{schedule();if(dialog.open)connect();}},setRoom(value){room=value;streams();},
 position(nodes,scene){if(!active||!room||!previews||dialog.open)return;const rect=scene.canvas.getBoundingClientRect(),heading=document.querySelector('.devices-heading')?.getBoundingClientRect(),placed=heading?.width?[{x:heading.x,y:heading.y,width:heading.width,height:heading.height}]:[],small=innerWidth<700;
  for(const [id,p] of portals){const n=nodes.find(n=>n.cameraID===id),q=n?.screen,w=small?142:innerWidth<1100?158:186,h=w*.5625+39,point=q?{...q,x:q.x+rect.left+(id==='tablet'?-175:45),y:q.y+rect.top-125}:null,bounds={left:rect.left+8,right:rect.right-8,top:rect.top+8,bottom:rect.bottom-8};
   const box=point?.visible&&(!small||id===selected)?placeNodeLabel(point,{width:w,height:h},bounds,placed):null;p.shown=!!box;if(box){placed.push(box);p.portal.style.transform=`translate(${box.x}px,${box.y}px)`;const x=n.screen.x+rect.left,y=n.screen.y+rect.top;p.line.setAttribute('x1',x);p.line.setAttribute('y1',y);p.line.setAttribute('x2',box.x+w/2);p.line.setAttribute('y2',box.y+h/2);p.dot.setAttribute('cx',x);p.dot.setAttribute('cy',y);}}
  streams();
 },dispose(){dead=true;clearTimeout(timer);setImage(stage,'');for(const p of portals.values())setImage(p.img,'');}};
}
