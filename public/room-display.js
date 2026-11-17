import {createShowDisplay} from './show-display.mjs';
import {LiveScene} from './live-scene.mjs';
import {deviceNodes,validateDevices} from './devices-data.mjs';
import {placeNodeLabel} from './live-data.mjs';
import {roomPresenceModel} from './room-tour.mjs';
const isShow=location.pathname.replace(/\/$/,'')==='/show';
const $=id=>document.getElementById(id),root=$('room-display'),controls=$('room-controls'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let show=null,activeSlide='room',report=null,presence=null,failedDevices=false,stopped=false,presenceTimer=null,devicesTimer=null,clockTimer=null,idleTimer=null,noticeTimer=null,wake=null,keyboard=false,paused=reduced.matches,fog=true,presenceFailed=false;
try{fog=localStorage.getItem('idrac.room.fog')!=='off';}catch{}
function notice(text){$('room-notice').textContent=text;$('room-notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('room-notice').hidden=true,5500);}
const labels=new Map();for(const [id,name,detail] of [['wiz','Fußleisten','WiZ'],['tapo','Deckenlicht','Tapo L530'],['hue','Wolkendecke','Hue'],['lsc','Leinwand-Panels','LSC · 6 Panels']]){const el=document.createElement('div');el.className='room-device-label';const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=name;small.textContent=detail;el.append(strong,small);$('room-labels').append(el);labels.set(id,el);}
const scene=new LiveScene($('room-canvas'),{onNotice:notice,onInteract:showControls,onPick:()=>{},onFrame:nodes=>{
 if(activeSlide!=='room')return;
 const rect=scene.canvas.getBoundingClientRect(),placed=[],entries=nodes.slice().sort((a,b)=>(b.deviceID===scene.roomTourFocus)-(a.deviceID===scene.roomTourFocus)),width=innerWidth,height=innerHeight;
 const bounds={left:width<700?22:40,right:width-(width<700?22:40),top:height<540?110:width<700?155:185,bottom:height-(height<540?95:width<700?175:140)};
 for(const n of entries){const el=labels.get(n.deviceID);if(!el)continue;const p=n.screen,absolute=p?{...p,x:p.x+rect.left,y:p.y+rect.top}:null;
  // The featured device is named generously; other lights remain visually part of the room.
  const featured=n.deviceID===scene.roomTourFocus,box=featured&&absolute?.visible?placeNodeLabel(absolute,{width:el.offsetWidth,height:el.offsetHeight},bounds,placed):null;
  el.style.opacity=box?'1':'0';if(box){placed.push(box);el.style.transform=`translate(${box.x}px,${box.y}px)`;}
 }
}});
scene.setOptions({view:'devices',scene:'neural',palette:'mono',quality:'auto',speed:'slow',presentation:'room',roomMode:'room',roomCeiling:true,roomTour:true});scene.setPaused(paused);root.dataset.renderer=scene.canvas.dataset.renderer;
if(isShow){
 document.title='Showmodus · OBSERVER';root.dataset.mode='show';root.setAttribute('aria-label','Automatische Raum-Show');controls.setAttribute('aria-label','Showmodus steuern');
 $('room-mode-link').href='/room';$('room-mode-link').setAttribute('aria-label','Zum Raumkino');$('room-mode-link').innerHTML='▷ <span>Raumkino</span>';
 show=createShowDisplay({onSlide:id=>{activeSlide=id;root.dataset.slide=id;$('room-labels').hidden=id!=='room';scene.setVisible(!document.hidden&&id==='room');},onInteraction:()=>showControls(),getRoom:()=>({devices:report,presence,failedDevices,presenceFailed})});show.pause(paused);
}
function showControls(event){if(stopped)return;if(event?.type==='keydown')keyboard=true;else if(event?.type==='pointerdown')keyboard=false;root.dataset.idle='false';controls.dataset.idle='false';clearTimeout(idleTimer);idleTimer=setTimeout(()=>{if($('show-settings').open)return;if(controls.contains(document.activeElement)){if(keyboard)return;document.activeElement.blur();}root.dataset.idle='true';controls.dataset.idle='true';},4500);}
function updateClock(){const parts=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(new Date());const val=t=>parts.find(p=>p.type===t)?.value||'00';const time=$('room-time');time.replaceChildren(document.createTextNode(val('hour')+':'+val('minute')));const seconds=document.createElement('span');seconds.textContent=val('second');time.append(seconds);time.dateTime=new Date().toISOString();time.setAttribute('aria-label','Uhrzeit '+val('hour')+':'+val('minute')+':'+val('second'));if(isShow)$('show-date').textContent=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',weekday:'long',day:'numeric',month:'long'}).format(new Date());}
function renderPresence(){const m=roomPresenceModel(presenceFailed?null:presence);if($('room-occupancy').textContent!==m.label)$('room-occupancy').textContent=m.label;document.querySelector('.room-presence').dataset.state=m.state;$('room-presence-note').textContent=[m.demo?'Demo · simulierte Anwesenheit':'',m.estimated&&fog?'Position grob geschätzt':m.state==='likely'?'Ton stützt letzte Sichtung':''].filter(Boolean).join(' · ');scene.setRoomPresence(fog?m.positions:[]);show?.update();}
async function get(url){const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(5000)});const r=await response.json();if(!response.ok)throw Error('Daten nicht erreichbar');return r;}
async function pollPresence(){if(stopped||document.hidden)return;try{presence=await get('/api/presence');presenceFailed=false;}catch{presenceFailed=true;}renderPresence();if(!stopped&&!document.hidden)presenceTimer=setTimeout(pollPresence,1000);}
async function pollDevices(){if(stopped||document.hidden)return;try{report=validateDevices(await get('/api/devices'));failedDevices=false;}catch{failedDevices=true;}
 scene.setData(deviceNodes(report,{failed:failedDevices}));show?.update();if(!stopped&&!document.hidden)devicesTimer=setTimeout(pollDevices,10000);
}
async function keepAwake(){if(!('wakeLock' in navigator)||document.hidden||wake)return;try{wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null,{once:true});}catch{}}
function renderControls(){$('room-play').textContent=paused?'▷':'Ⅱ';$('room-play').setAttribute('aria-label',isShow?(paused?'Show fortsetzen':'Show pausieren'):(paused?'Kamerafahrt starten':'Kamerafahrt pausieren'));$('room-play').setAttribute('aria-pressed',String(!paused));$('room-fog').setAttribute('aria-pressed',String(fog));}
$('room-play').addEventListener('click',()=>{paused=!paused;scene.setPaused(paused);show?.pause(paused);renderControls();});
$('room-fog').addEventListener('click',()=>{fog=!fog;try{localStorage.setItem('idrac.room.fog',fog?'on':'off');}catch{}renderControls();renderPresence();});
$('room-fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(root.requestFullscreen)await root.requestFullscreen();else notice('Für randlose Anzeige den Vollbild-/Kioskmodus von WallPanel verwenden.');}catch{notice('Vollbild im Browser nicht verfügbar. WallPanel kann die Anzeige randlos öffnen.');}keepAwake();});
for(const type of ['pointerdown','pointermove','keydown'])document.addEventListener(type,showControls,{passive:true});
document.addEventListener('pointerdown',keepAwake,{passive:true});
document.addEventListener('keydown',e=>{if($('show-settings').open)return;if(e.code==='Space'&&!['BUTTON','A','INPUT','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();$('room-play').click();}if(e.key.toLowerCase()==='f')$('room-fullscreen').click();if(e.key==='Escape')showControls();});
document.addEventListener('visibilitychange',()=>{scene.setVisible(!document.hidden&&activeSlide==='room');show?.setVisible(!document.hidden);clearTimeout(presenceTimer);clearTimeout(devicesTimer);if(!document.hidden&&!stopped){pollPresence();pollDevices();keepAwake();}});
window.addEventListener('pagehide',event=>{if(event.persisted){show?.setVisible(false);scene.setVisible(false);clearTimeout(presenceTimer);clearTimeout(devicesTimer);wake?.release().catch(()=>{});return;}stopped=true;show?.close();clearTimeout(clockTimer);clearTimeout(presenceTimer);clearTimeout(devicesTimer);clearTimeout(idleTimer);clearTimeout(noticeTimer);wake?.release().catch(()=>{});scene.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted&&!stopped){show?.setVisible(true);scene.setVisible(activeSlide==='room');pollPresence();pollDevices();updateClock();keepAwake();showControls();}});
updateClock();clockTimer=setInterval(()=>{updateClock();renderPresence();},1000);renderControls();showControls();pollPresence();pollDevices();
