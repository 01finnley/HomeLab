import {CITY_STORIES,createShowTimeline,showPreferences,weatherWords} from './show-model.mjs';
const $=id=>document.getElementById(id),hour=at=>new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'}).format(at),num=n=>Number.isFinite(n)?Math.round(n).toLocaleString('de-DE'):'—';
function weatherArt(kind){
 const sun='<circle cx="210" cy="130" r="45"/><path d="M210 63v-18m0 152v18m-67-85h-18m152 0h18m-132-47-13-13m107 107 13 13m-107-13-13 13m107-107 13-13"/>';
 const cloud='<path d="M119 211h140c66 0 65-83 8-88-7-66-111-68-122-4-67-14-82 92-26 92Z"/>';
 const rain='<path d="m141 241-12 22m66-22-12 22m66-22-12 22"/>';
 const shapes=kind==='sun'?sun:kind==='moon'?'<path d="M237 68a77 77 0 1 0 62 123A78 78 0 0 1 237 68Z"/>':(kind==='partly'?'<g class="weather-sun">'+sun+'</g>':'')+cloud+(['rain','storm'].includes(kind)?rain:'')+(kind==='storm'?'<path d="m207 224-17 28h22l-13 29"/>':'')+(kind==='fog'?'<path d="M106 242h173m-145 25h132"/>':'')+(kind==='snow'?'<path d="m140 239 0 20m-10-10h20m70-10v20m-10-10h20"/>':'');
 return '<svg viewBox="0 0 400 320" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle class="weather-halo" cx="200" cy="160" r="131"/>'+shapes+'</svg>';
}
export function createShowDisplay({onSlide,onInteraction,getRoom}){
 let prefs;try{prefs=showPreferences(JSON.parse(localStorage.getItem('idrac.show.v1')));}catch{prefs=showPreferences();}
 const timeline=createShowTimeline(prefs),dialog=$('show-settings');let feed=null,failed=false,closed=false,paused=false,visible=!document.hidden,loading=false,request=null,pollTimer=null,tickTimer=null,last=performance.now(),cityIndex=-1,active='room';
 const text=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v;};
 function renderWeather(){
  const w=feed?.weather,d=w?.data,c=d?.current,words=weatherWords(c?.code,c?.day),usable=c&&Date.now()-c.at<6*3600000,old=failed||w?.status==='stale'||usable&&Date.now()-c.at>2700000;
  text('weather-temperature',usable?num(c.temperature):'—');text('weather-condition',usable?words.label:w?.status==='disabled'?'Wetter ist ausgeschaltet':'Wetter gerade nicht erreichbar');
  const date=at=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin'}).format(at),day=d?.days?.find(d=>date(d.at)===date(Date.now()));
  text('weather-range',usable&&day?`Heute ${num(day.min)}° bis ${num(day.max)}°`:'');text('weather-feels',usable?num(c.feelsLike)+'°':'—');text('weather-wind',usable?num(c.wind)+' km/h':'—');text('weather-humidity',usable?num(c.humidity)+' %':'—');
  text('weather-note',w?.status==='demo'?'DEMO · Wetter simuliert':usable?(old?'Letzter verfügbarer Stand · ':'Modellstand ')+hour(c.at)+' · keine lokale Messstation':w?.status==='disabled'?'Auf dem Mac mini deaktiviert. Die anderen Ansichten laufen weiter.':'Verbindung wird automatisch erneut geprüft. Die Show läuft weiter.');
  const kind=usable?words.kind:'cloud';if($('weather-art').dataset.kind!==kind){$('weather-art').innerHTML=weatherArt(kind);$('weather-art').dataset.kind=kind;}$('slide-weather').dataset.stale=String(old||!usable);
  const hours=$('weather-hours');hours.replaceChildren();for(const h of usable?d.hours.filter(h=>h.at>=Date.now()-600000).slice(0,6):[]){const item=document.createElement('div'),time=document.createElement('time'),temperature=document.createElement('strong'),rain=document.createElement('small');time.textContent=hour(h.at);time.dateTime=new Date(h.at).toISOString();temperature.textContent=num(h.temperature)+'°';rain.textContent=h.rain===null?'—':num(h.rain)+' % Regen';item.append(time,temperature,rain);hours.append(item);}
 }
 function renderBrief(){
  const {devices,presence,failedDevices,presenceFailed}=getRoom(),fresh=devices&&!failedDevices,live=(devices?.devices||[]).filter(d=>fresh&&d.availability==='online'&&Date.now()-d.sampledAt<30000),on=live.filter(d=>d.state.on),r=presence&&!presenceFailed&&Date.now()-presence.checkedAt<6500?presence:null;
  text('brief-text',on.length?`${on.length===1?'Ein Licht ist':on.length+' Lichter sind'} gerade eingeschaltet. ${r?.occupancy==='present'?'Dein Raum ist belebt.':r?.occupancy==='empty'?'Im Moment wird niemand erkannt.':'Anwesenheit wird geprüft.'}`:live.length?'Die erreichbaren Lichter sind ausgeschaltet.':'Die Geräte werden geprüft. Unbekannte Zustände bleiben offen.');
  const list=$('brief-lights');list.replaceChildren();for(const [id,label] of [['wiz','Fußleisten'],['tapo','Deckenlicht'],['hue','Wolkendecke']]){const d=live.find(d=>d.id===id),row=document.createElement('div'),name=document.createElement('span'),state=document.createElement('strong'),swatch=document.createElement('i');name.textContent=label;state.textContent=d?(d.state.on?'An'+(Number.isFinite(d.state.brightness)?' · '+d.state.brightness+' %':''):'Aus'):id==='hue'?'Bluetooth · unbekannt':'Nicht bestätigt';swatch.style.backgroundColor=d?.state.on&&Array.isArray(d.state.rgb)?'rgb('+d.state.rgb.join(',')+')':'#56616b';row.append(swatch,name,state);list.append(row);}
  const ready=r?.cameras?.filter(c=>c.status==='ready').length;text('brief-cameras',r?`${ready||0} / ${r.cameras?.length||0} liefern Bilder`:'Status unklar');text('brief-seen',r?.seenAt?hour(r.seenAt):'Noch nicht bestätigt');
 }
 function renderSlide(changed=true){
  const {slide,index,slides}=timeline.snapshot();active=slide.id;
  for(const id of ['weather','brief','city','note'])$('slide-'+id).hidden=id!==(active.startsWith('note-')?'note':active);
  $('show-content').hidden=active==='room';text('show-current',slide.label);text('show-position-label',String(index+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0'));
  if(active==='city'){
   if(changed)cityIndex=(cityIndex+1)%CITY_STORIES.length;const c=CITY_STORIES[Math.max(0,cityIndex)];for(const [key,id] of [['label','city-label'],['title','city-title'],['text','city-text'],['mark','city-mark'],['caption','city-caption']])text(id,c[key]);$('city-source').href=c.url;text('city-source','Quelle: '+c.source+' ↗');
  }else if(active.startsWith('note-')){const card=feed?.cards.find(c=>c.id===active);if(card){text('note-label',card.label);text('note-title',card.title);text('note-text',card.text);}}
  if(changed){$('show-content').classList.remove('show-enter');void $('show-content').offsetWidth;$('show-content').classList.add('show-enter');onSlide(active);}
  renderWeather();renderBrief();
 }
 function schedule(){clearTimeout(pollTimer);if(!closed&&visible)pollTimer=setTimeout(refresh,60000);}
 async function refresh(){
  if(closed||!visible||loading)return;loading=true;request=new AbortController();const timeout=setTimeout(()=>request?.abort(),8000);
  try{const res=await fetch('/api/show',{cache:'no-store',signal:request.signal}),r=await res.json();if(!res.ok||r.version!==1||!r.weather||!Array.isArray(r.cards))throw Error();if(closed)return;
   const previous=timeline.snapshot().slide.id,changedCards=JSON.stringify(feed?.cards)!==JSON.stringify(r.cards);feed=r;failed=false;$('show-demo').hidden=r.weather.status!=='demo';if(changedCards)timeline.configure(prefs,r.cards);renderSlide(previous!==timeline.snapshot().slide.id);
  }catch{failed=true;if(!closed)renderWeather();}finally{clearTimeout(timeout);request=null;loading=false;schedule();}
 }
 function move(step){timeline.move(step);renderSlide();onInteraction();}
 function settingValues(){for(const id of ['weather','brief','city','notes'])$('show-'+id+'-enabled').checked=prefs[id];$('show-duration').value=String(prefs.seconds);}
 function save(){prefs=showPreferences({seconds:Number($('show-duration').value),...Object.fromEntries(['weather','brief','city','notes'].map(id=>[id,$('show-'+id+'-enabled').checked]))});try{localStorage.setItem('idrac.show.v1',JSON.stringify(prefs));}catch{}const previous=timeline.snapshot().slide.id;timeline.configure(prefs,feed?.cards||[]);renderSlide(previous!==timeline.snapshot().slide.id);}
 $('show-previous').addEventListener('click',()=>move(-1));$('show-next').addEventListener('click',()=>move(1));$('show-settings-open').addEventListener('click',()=>{settingValues();dialog.showModal();onInteraction();});for(const id of ['show-settings-close','show-settings-done'])$(id).addEventListener('click',()=>dialog.close());dialog.addEventListener('change',save);dialog.addEventListener('close',()=>{last=performance.now();onInteraction();});
 const key=e=>{if(dialog.open||['INPUT','SELECT','BUTTON','A'].includes(document.activeElement?.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();move(1);}if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}};document.addEventListener('keydown',key);
 tickTimer=setInterval(()=>{const current=performance.now(),dt=(current-last)/1000;last=current;if(!visible||closed)return;const changed=timeline.tick(dt,paused||dialog.open);if(changed)renderSlide();$('show-progress').style.transform='scaleX('+timeline.snapshot().progress+')';},250);
 for(const id of ['show-heading','show-date','show-position','show-previous','show-next','show-settings-open'])$(id).hidden=false;
 settingValues();renderSlide();refresh();
 return {update(){renderBrief();if(active==='weather')renderWeather();},pause(value){paused=value;},setVisible(value){visible=value;last=performance.now();clearTimeout(pollTimer);if(value)refresh();else request?.abort();},close(){closed=true;clearTimeout(pollTimer);clearInterval(tickTimer);request?.abort();document.removeEventListener('keydown',key);}};
}
