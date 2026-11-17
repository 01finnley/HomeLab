export function createPresencePanel({getCSRF,notice}){
 const $=id=>document.getElementById(id);let timer=null,visible=false,pending=false,report=null;
 const phases={waiting:'Startet',held:'Ton stützt letzte Sichtung',confirming:'Person wird bestätigt',occupied:'Lichtautomatik aktiv',countdown:'Abwesenheit wird geprüft',dimming:'Lichter werden gedimmt',empty:'Abwesenheit bestätigt',unavailable:'Kamera prüfen',uncertain:'Bild unklar',paused:'Manuell pausiert',fault:'Geräte prüfen',observe:'Nur beobachten'};
 function render(){const r=report;if(!r)return;
  const title=!r.enabled?'Präsenz einrichten':r.occupancy==='present'?'Person im Raum':r.occupancy==='likely'?'Anwesenheit vermutet':r.occupancy==='checking'?'Person erkannt …':r.occupancy==='empty'?'Keine Person erkannt':'Präsenz unbekannt';
  $('presence-summary').textContent=title;$('presence-open').dataset.state=r.phase;$('presence-open').setAttribute('aria-label',title+' · Präsenz öffnen');
  $('presence-state').textContent=title;$('presence-phase').textContent=phases[r.phase]||'Bereit';$('presence-message').textContent=r.message;
  $('presence-confidence').textContent=r.confidence===null?'—':Math.round(r.confidence*100)+' %';$('presence-seen').textContent=r.seenAt?new Date(r.seenAt).toLocaleTimeString('de-DE'):'Noch keine Person bestätigt';
  $('presence-cameras').textContent=(r.cameras||[]).map(c=>c.label+': '+(c.status==='ready'?'Bild aktuell':c.status==='unclear'?'Bild unklar':'Verbindung prüfen')).join(' · ');
  const a=r.audio;$('presence-audio').textContent=!a?.enabled?'Mikrofon optional · deaktiviert':a.status==='ready'?`Mikrofon aktiv · ${a.db} dBFS · nur Pegel`:a.status==='calibrating'?'Mikrofon wird eingemessen …':a.status==='permission'?'Mikrofonfreigabe auf dem Mac mini erforderlich':'Mikrofoneingang prüfen · Kamera arbeitet weiter';
  $('presence-rule').textContent=`${r.emptySeconds} s ohne Person → ${r.dimLevel} % · ${r.dimSeconds} s später aus`;
  $('presence-mode').textContent=r.demo?'DEMO · KEINE ECHTE KAMERA':!r.enabled?'Setup auf dem Mac mini erforderlich':r.actions?'LOKAL AUF DEM MAC · LICHTSTEUERUNG FREIGEGEBEN':'BEOBACHTUNG · LICHTSTEUERUNG DEAKTIVIERT';
  $('presence-pause').disabled=pending||!r.enabled||r.phase==='paused';$('presence-resume').disabled=pending||!r.enabled;
  $('presence-pause-note').textContent=r.pausedUntil?'Pausiert bis '+new Date(r.pausedUntil).toLocaleTimeString('de-DE'):'Manuelle Lichtänderungen pausieren die Automatik. Bei Kamerafehlern bleibt das Licht unverändert.';
  $('presence-demo').hidden=!r.demo;for(const b of document.querySelectorAll('[data-presence-demo]'))b.disabled=pending;
  const list=$('presence-events');list.replaceChildren();for(const e of r.events||[]){const li=document.createElement('li');li.textContent=new Date(e.at).toLocaleTimeString('de-DE')+' · '+e.message;list.append(li);}
 }
 async function refresh(){if(pending)return;pending=true;try{const res=await fetch('/api/presence',{cache:'no-store',signal:AbortSignal.timeout(6000)});const r=await res.json();if(!res.ok)throw Error(r.error||'Präsenzstatus nicht erreichbar.');report=r;render();}catch{$('presence-summary').textContent='Präsenzstatus nicht erreichbar';$('presence-message').textContent='Verbindung zum Mac mini prüfen.';}finally{pending=false;render();}}
 async function send(value){if(pending)return;pending=true;render();try{const csrf=await getCSRF(),res=await fetch('/api/presence',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(value),signal:AbortSignal.timeout(6000)});const r=await res.json();if(!res.ok)throw Error(r.error||'Präsenzaktion fehlgeschlagen.');report=r;}catch(e){notice(e.message);}finally{pending=false;render();}}
 $('presence-open').addEventListener('click',()=>{$('presence-dialog').showModal();refresh();});
 $('presence-pause').addEventListener('click',()=>send({pause:true}));$('presence-resume').addEventListener('click',()=>send({resume:true}));
 for(const b of document.querySelectorAll('[data-presence-demo]'))b.addEventListener('click',()=>send({demo:b.dataset.presenceDemo}));
 return {setVisible(value){visible=value;clearTimeout(timer);if(!visible)return;const loop=async()=>{await refresh();if(visible)timer=setTimeout(loop,2500);};loop();}};
}
