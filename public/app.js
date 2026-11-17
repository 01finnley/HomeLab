'use strict';
const $=id=>document.getElementById(id);
const icons={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',server:'M4 3h16v7H4z M4 14h16v7H4z M7 6h.01 M7 17h.01 M11 6h6 M11 17h6',layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3l1-1h4l1 1 1 3 3 1 2 2v4l-2 2-3 1-1 3-1 1h-4l-1-1-1-3-3-1-2-2V9l2-2 3-1z',shield:'m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5z m-4 10 3 3 5-6',refresh:'M20 7v5h-5 M4 17v-5h5 M5 7a8 8 0 0 1 13-2l2 3 M4 16l2 3a8 8 0 0 0 13-2',power:'M12 2v10 M6 5a9 9 0 1 0 12 0',temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0 M12 8v9',bolt:'m13 2-9 12h7l-1 8 10-12h-7z',cpu:'M6 6h12v12H6z M9 9h6v6H9z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4',memory:'M3 7h18v10H3z M7 10v4 M11 10v4 M15 10v4 M19 10v4 M6 17v3 M10 17v3 M14 17v3 M18 17v3',arrow:'M5 12h14 m-5-5 5 5-5 5',fan:'M12 12c-8-4-7-10-2-10 4 0 4 5 2 10 M12 12c4-8 10-7 10-2 0 4-5 4-10 2 M12 12c8 4 7 10 2 10-4 0-4-5-2-10 M12 12c-4 8-10 7-10 2 0-4 5-4 10-2',external:'M14 3h7v7 m-10 3 10-10 M10 3H3v18h18v-7'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]||icons.server}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=n=>Number.isFinite(n)?new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(n):'—';
const bytes=n=>Number.isFinite(n)?`${fmt(n/1024**3)} GB`:'—';
const percent=n=>Number.isFinite(n)?`${fmt(n*100)} %`:'—';
const uptime=n=>Number.isFinite(n)?`${Math.floor(n/86400)}d ${Math.floor(n%86400/3600)}h`:'—';
const time=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const tag=(text,kind='')=>`<span class="tag ${kind}">${esc(text)}</span>`;
let config=null,data=null,tab='overview',filter='all',fetching=false,requestFailed=false,confirmation=null,executing=false,actionPending=false,task=null,taskTimer=null,auditRows=[],toastTimer,confirmTimer;
const pages={overview:['Alles im Blick.','Hardware und virtuelle Maschinen, an einem Ort.','Übersicht'],hardware:['Nah an der Hardware.','Power, Sensoren und Systemereignisse über iDRAC7.','Hardware & iDRAC'],proxmox:['Platz für deine Dienste.','Nodes, virtuelle Maschinen und Container im Überblick.','Proxmox VE'],activity:['Jede Aktion nachvollziehbar.','Lokales Aktionsprotokoll und iDRAC-Systemereignisse.','Aktivitäten'],settings:['Verbunden. Und geschützt.','Deine Verbindungen und serverseitigen Schutzmechanismen.','Verbindungen']};
async function api(path,body){
  const res=await fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','X-CSRF-Token':config.csrf}:{},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(70000)});
  const json=await res.json();if(!res.ok)throw new Error(json.error||`HTTP ${res.status}`);return json;
}
function toast(message,error=false){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').className='toast'+(error?' error':'');$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,9000);}
function empty(title,message){return `<div class="empty"><h3>${esc(title)}</h3><p>${esc(message)}</p></div>`;}
function metric(label,value,unit,note,ico,color=''){return `<article class="metric"><div class="metric-top"><span>${esc(label)}</span>${icon(ico)}</div><div class="metric-value ${color}">${esc(value)} <small>${esc(unit)}</small></div><div class="metric-note">${esc(note)}</div></article>`;}
const idrac=()=>data?.idrac.ok?data.idrac.data:null;
const pve=()=>data?.proxmox.ok?data.proxmox.data:null;
function powerButtons(){
  const power=idrac()?.power, enabled=config?.actions&&!actionPending&&!requestFailed;
  return `<button class="button" data-power="on" ${!enabled||power==='on'?'disabled':''}>${icon('power')}Einschalten</button><button class="button secondary" data-power="soft" ${!enabled||power!=='on'?'disabled':''}>${icon('power')}Herunterfahren</button>`;
}
function hero(){
  const state=idrac()?.power, on=state==='on', unknown=!['on','off'].includes(state);
  return `<article class="hero"><div><div class="badges">${tag(unknown?'Status unbekannt':on?'● Server eingeschaltet':'○ Server ausgeschaltet',unknown?'warn':on?'good':'')} ${tag('iDRAC7')}</div><div class="hero-label">DELL POWEREDGE</div><h2>R720</h2><div class="hero-sub">${esc(config.idracHost)} <span>•</span> Management-LAN</div><div class="hero-buttons">${powerButtons()}</div>${!config.actions?'<p class="metric-note">Lesemodus · Steuerung in .env freigeben</p>':''}</div><div class="rack-wrap"><div class="rack ${on?'':'off'}" aria-label="Illustration des Dell Rackservers"><div class="rack-ear">●</div><div class="rack-face"><div class="rack-label">POWEREDGE R720</div><div class="drive-bays">${'<div class="drive"></div>'.repeat(8)}</div><div class="rack-power">⏻</div></div><div class="rack-ear">●</div></div><div class="rack-caption">2U / RACK SERVER / IDRAC7</div></div></article>`;
}
function metrics(){
  const sensors=idrac()?.sensors||[],inlet=sensors.find(s=>/inlet/i.test(s.name)&&s.unit==='degrees C'), watts=sensors.find(s=>s.unit==='Watts'),nodes=pve()?.nodes||[], cpuNodes=nodes.filter(n=>Number.isFinite(n.cpu)&&n.maxcpu>0), cores=cpuNodes.reduce((s,n)=>s+n.maxcpu,0),cpu=cores?cpuNodes.reduce((s,n)=>s+n.cpu*n.maxcpu,0)/cores:null,mem=nodes.reduce((s,n)=>s+(n.mem||0),0),maxmem=nodes.reduce((s,n)=>s+(n.maxmem||0),0);
  return `<div class="metrics">${metric('Leistungsaufnahme',fmt(watts?.value),'W',watts?'Aktueller IPMI-Sensor':'Sensor nicht verfügbar','bolt','mint')}${metric('Einlasstemperatur',fmt(inlet?.value),'°C',inlet?inlet.name:'Sensor nicht verfügbar','temp')}${metric('CPU-Auslastung',cpu===null?'—':fmt(cpu*100),'%',cores?`${cores} logische Kerne · Proxmox`:'Proxmox nicht verfügbar','cpu','blue')}${metric('Arbeitsspeicher',maxmem?fmt(mem/1024**3):'—','GB',maxmem?`von ${bytes(maxmem)} · Proxmox`:'Proxmox nicht verfügbar','memory')}</div>`;
}
function connections(){return `<article class="panel"><div class="panel-head"><div><h2>Verbindungen</h2><p>Direkt im Management-Netz</p></div>${icon('shield')}</div>${[['iDRAC7',config.idracHost,data?.idrac,'server'],['Proxmox VE',config.pveURL,data?.proxmox,'layers']].map(([name,host,service,ico])=>`<div class="connection"><div class="connection-icon">${icon(ico)}</div><div class="connection-body"><h3>${name}</h3><p>${esc(host)}</p></div>${tag(service?.ok?'Verbunden':'Nicht erreichbar',service?.ok?'good':'bad')}</div>`).join('')}<div class="list-row"><span>Browser → Backend</span><span>${requestFailed?'Unterbrochen':'Verbunden'}</span></div><div class="list-row"><span>Abfrageintervall</span><span>${config.poll} Sekunden</span></div></article>`;}
function chart(){return `<article class="panel"><div class="panel-head"><div><h2>CPU im Verlauf</h2><p>Live seit dem Start dieses Backends · max. 60 Messpunkte</p></div><span class="legend">Proxmox CPU</span></div><div class="chart-wrap"><canvas id="cpu-chart" role="img" aria-label="CPU-Auslastung im Zeitverlauf"></canvas></div><div class="chart-caption"><span id="chart-start">Warte auf Messwerte</span><span>Jetzt · 0–100 %</span></div></article>`;}
function guestCard(g,actions=false){const running=g.status==='running', memRatio=g.maxmem?g.mem/g.maxmem:0;return `<article class="guest-card"><div class="guest-heading"><div><div class="guest-name">${esc(g.name||`Gast ${g.vmid}`)}</div><div class="guest-meta">${g.type==='qemu'?'VM':'LXC'} ${esc(g.vmid)} <span>·</span> ${esc(g.node)}</div></div>${tag(running?'Läuft':g.status==='stopped'?'Gestoppt':g.status,running?'good':'')}</div><div class="guest-metrics"><span>CPU ${percent(g.cpu)}</span><span>${bytes(g.mem)} / ${bytes(g.maxmem)}</span></div><progress value="${Number.isFinite(memRatio)?Math.max(0,Math.min(memRatio,1)):0}" max="1" aria-label="Speicherauslastung"></progress><div class="guest-meta">Uptime ${uptime(g.uptime)}</div>${actions?`<div class="guest-actions">${['start','shutdown','reboot'].map(a=>`<button class="button small ${a==='start'?'':'secondary'}" data-guest="${esc(JSON.stringify({kind:'guest',node:g.node,type:g.type,vmid:g.vmid,action:a}))}" ${!config.pveActions||actionPending||requestFailed||(a==='start'?g.status!=='stopped':!running)?'disabled':''}>${{start:'Starten',shutdown:'Herunterfahren',reboot:'Neustarten'}[a]}</button>`).join('')}</div>`:''}</article>`;}
function guestsPanel(overview=false){
  const guests=pve()?.guests||[], shown=overview?guests.slice(0,4):guests.filter(g=>filter==='all'||filter===g.type||filter===g.status);
  return `<article class="panel spaced"><div class="panel-head"><div><h2>Virtuelle Maschinen & Container</h2><p>${guests.filter(g=>g.status==='running').length} aktiv · ${guests.length} gesamt</p></div>${overview?'<button class="link-button" data-tab="proxmox">Alle ansehen →</button>':tag(config.pveActions?'Steuerung aktiv':'Lesemodus',config.pveActions?'good':'')}</div>${!overview?`<div class="filter-bar" aria-label="Gäste filtern">${[['all','Alle'],['qemu','VMs'],['lxc','Container'],['running','Aktiv'],['stopped','Gestoppt']].map(([f,label])=>`<button class="filter ${filter===f?'active':''}" data-filter="${f}" aria-pressed="${filter===f}">${label}</button>`).join('')}</div>`:''}${shown.length?`<div class="guest-grid">${shown.map(g=>guestCard(g,!overview)).join('')}</div>`:empty(pve()?'Keine Gäste gefunden':'Proxmox nicht verfügbar',pve()?'Filter oder API-Berechtigungen prüfen.':data?.proxmox.error||'Verbindung wird geprüft.')}</article>`;
}
function sensorsPanel(){const sensors=idrac()?.sensors||[];return `<article class="panel spaced"><div class="panel-head"><div><h2>Hardware-Sensoren</h2><p>Rohwerte und Status direkt von iDRAC7</p></div>${tag(`${sensors.length} Sensoren`)}</div>${sensors.length?`<div class="table-wrap"><table><thead><tr><th>SENSOR</th><th>MESSWERT</th><th>STATUS</th></tr></thead><tbody>${sensors.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.reading)} <span class="muted">${esc(s.unit)}</span></td><td>${tag(s.status||'n/a',s.status==='ok'?'good':['ns','na','n/a'].includes(s.status)?'':'bad')}</td></tr>`).join('')}</tbody></table></div>`:empty('Keine Sensordaten',data?.idrac.error||'Sensoren momentan nicht verfügbar.')}</article>`;}
function eventsPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Systemereignisse</h2><p>Die letzten 20 Einträge im iDRAC System Event Log</p></div>${icon('clock')}</div>${idrac()?.events.length?idrac().events.map(line=>`<div class="event-line">${esc(line)}</div>`).join(''):empty('Keine Systemereignisse',data?.idrac.error||'Keine Einträge verfügbar.')}</article>`;}
function nodesPanel(){const pv=pve();return `<article class="panel spaced"><div class="panel-head"><div><h2>Proxmox Nodes</h2><p>Host-Status und Ressourcen</p></div><a class="button small secondary" href="${esc(config.pveURL)}" target="_blank" rel="noopener noreferrer">Web-Konsole ${icon('external')}</a></div>${pv?.nodes.length?pv.nodes.map(n=>{const d=pv.nodeDetails.find(x=>x.node===n.node);return `<div class="connection"><div class="connection-icon">${icon('server')}</div><div class="connection-body"><h3>${esc(n.node)}</h3><p>${esc(d?.pveversion||'Proxmox VE')} · Uptime ${uptime(n.uptime)}</p></div>${tag(n.status,n.status==='online'?'good':'bad')}</div><div class="list-row"><span>CPU / RAM</span><span>${percent(n.cpu)} / ${bytes(n.mem)} von ${bytes(n.maxmem)}</span></div><div class="list-row"><span>Load Average</span><span>${esc(d?.loadavg?.join(' / ')||'—')}</span></div>${d?.error?`<p class="status-error">${esc(d.error)}</p>`:''}`;}).join(''):empty('Node nicht verfügbar',data?.proxmox.error||'Token-Berechtigungen prüfen.')}</article>`;}
function storagePanel(){const storage=pve()?.storage||[];return `<article class="panel spaced"><div class="panel-head"><div><h2>Storage</h2><p>Sichtbar mit den Rechten deines Tokens</p></div>${icon('memory')}</div>${storage.length?storage.map(s=>`<div class="list-row"><span>${esc(s.storage)} <small>· ${esc(s.node)}</small></span><span>${bytes(s.disk)} / ${bytes(s.maxdisk)}</span></div><progress value="${s.maxdisk?Math.min(1,Math.max(0,s.disk/s.maxdisk||0)):0}" max="1" aria-label="${esc(s.storage)} Auslastung"></progress>`).join(''):empty('Kein Storage sichtbar','Datastore.Audit und Token-ACLs prüfen.')}</article>`;}
function auditPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Aktionsprotokoll</h2><p>Letzte 40 Einträge · lokal auf deinem Mac</p></div><button id="load-audit" class="link-button">Neu laden ↻</button></div>${auditRows.length?`<div class="table-wrap"><table><thead><tr><th>ZEIT</th><th>AKTION / ZIEL</th><th>ERGEBNIS</th></tr></thead><tbody>${auditRows.map(a=>`<tr><td>${esc(new Date(a.time).toLocaleString('de-DE'))}<br><small class="muted">${esc(a.ip)}</small></td><td>${esc(a.target.action)} · ${a.target.kind==='idrac'?'R720':`${esc(a.target.type)} ${esc(a.target.vmid)} / ${esc(a.target.node)}`}${a.demo?' · DEMO':''}</td><td>${tag({'requested':'Angefordert','accepted':'Angenommen','failed-or-unknown':'Fehler / unklar'}[a.result]||a.result,a.result==='accepted'?'good':a.result==='requested'?'':'bad')}</td></tr>`).join('')}</tbody></table></div>`:empty('Noch keine Aktionen','Bestätigte Aktionen erscheinen hier. „Angenommen“ bedeutet noch nicht abgeschlossen.')}</article>`;}
function settingsPanel(){return `<div class="split-panel spaced"><article class="panel"><h2 class="settings-title">iDRAC7 / IPMI</h2><div class="list-row"><span>Ziel</span><span>${esc(config.idracHost)}</span></div><div class="list-row"><span>Protokoll</span><span>IPMI v2 · lanplus</span></div><div class="list-row"><span>Power-Aktionen</span>${tag(config.actions?'Freigegeben':'Gesperrt',config.actions?'good':'')}</div><div class="list-row"><span>Harte Power-Aktionen</span>${tag(config.hardPower?'Freigegeben':'Gesperrt',config.hardPower?'warn':'good')}</div><p class="settings-note">Passwort und ipmitool-Pfad werden ausschließlich auf dem Mac konfiguriert. Änderungen an .env benötigen einen Neustart.</p><a class="button secondary small" href="https://${esc(config.idracHost)}" target="_blank" rel="noopener noreferrer">iDRAC-Konsole öffnen ${icon('external')}</a></article><article class="panel"><h2 class="settings-title">Proxmox VE / API</h2><div class="list-row"><span>Ziel</span><span>${esc(config.pveURL)}</span></div><div class="list-row"><span>Authentifizierung</span><span>Serverseitiger API-Token</span></div><div class="list-row"><span>Gast-Aktionen</span>${tag(config.pveActions?'Freigegeben':'Gesperrt',config.pveActions?'good':'')}</div><div class="list-row"><span>TLS-Zertifikat</span>${tag(config.insecureTLS?'Prüfung deaktiviert':'Prüfung aktiv',config.insecureTLS?'warn':'good')}</div><p class="settings-note">Token-ACLs begrenzen die sichtbaren Ressourcen und erlaubten Aktionen. Empfohlen: eigene Service-Identität mit minimalen Rechten und verifiziertem CA-Zertifikat.</p></article></div><article class="panel"><h2 class="settings-title">Dein privater Kontrollraum</h2><p class="settings-note">Kein zusätzlicher UI-Login. Jeder zugelassene Teilnehmer im Management-LAN/VPN kann dieses Dashboard bedienen. Netzwerkzugriff deshalb auf vertrauenswürdige Geräte begrenzen. Keine Portfreigabe ins Internet.</p><div class="list-row"><span>Zugangsdaten</span><span>Serverseitig in .env / Secret-Dateien</span></div><div class="list-row"><span>Schutz vor Fremdseiten</span><span>Host, Origin, CSRF-Token</span></div><div class="list-row"><span>Aktionen</span><span>Einmalige Bestätigung + 10 s Sperre</span></div><div class="list-row"><span>Abfrageintervall</span><span>${config.poll} Sekunden</span></div><p class="settings-note">Auf iPhone und iPad: die freigegebene IP deines Mac mini mit Port 3100 öffnen. Konfigurationsbeispiele und TLS-/VPN-Hinweise stehen in README.md.</p></article>`;}
function taskPanel(){if(!task)return '';return `<div class="task-status" role="status"><button id="dismiss-task" class="button small secondary" ${task.status==='running'?'disabled':''}>Schließen</button><strong>Proxmox-Auftrag</strong><br>${esc(task.status==='running'?'Wird ausgeführt …':task.status==='error'?'Statusabfrage fehlgeschlagen; Proxmox-Aufgaben prüfen.':task.exitstatus==='OK'?'Erfolgreich abgeschlossen.':`Beendet: ${task.exitstatus||'Ergebnis unbekannt'}`)}<br><small>${esc(task.upid)}</small></div>`;}
function render(){
  if(!config||!data)return;
  const [title,desc,name]=pages[tab];$('page-title').textContent=title;$('page-description').textContent=desc;$('breadcrumb').textContent=name;
  document.querySelectorAll('.nav-item').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  const warnings=[];
  if(requestFailed)warnings.push('Backend-Verbindung unterbrochen. Angezeigte Werte sind veraltet; Aktionen gesperrt.');
  if(!data.idrac.ok)warnings.push(data.idrac.error);
  if(!data.proxmox.ok)warnings.push(data.proxmox.error);
  if(idrac()?.warnings.length)warnings.push(...idrac().warnings);
  if(config.insecureTLS)warnings.push('Proxmox: TLS-Zertifikatsprüfung deaktiviert. CA-Datei empfohlen.');
  $('connection-banner').hidden=!warnings.length;$('connection-banner').textContent=warnings.join(' · ');
  $('updated-text').textContent=(requestFailed?'Veraltet · ':'Aktualisiert ')+time(data.timestamp);$('live-dot').classList.toggle('stale',requestFailed||!data.idrac.ok||!data.proxmox.ok);
  if(tab==='overview')$('view').innerHTML=hero()+metrics()+`<div class="grid-two">${chart()}${connections()}</div>`+guestsPanel(true);
  if(tab==='hardware')$('view').innerHTML=hero()+`<div class="split-panel spaced"><article class="panel"><h2>Power-Steuerung</h2><p class="settings-note">„Herunterfahren“ sendet ein ACPI-Soft-Shutdown. Das Betriebssystem muss darauf reagieren. Ob alle Gäste sauber stoppen, hängt von Proxmox und der Gastkonfiguration ab.</p><div class="notice">Kein automatischer Fallback auf hartes Ausschalten. Bei fehlender Reaktion zuerst Betriebssystem und Gäste prüfen.</div><div class="hero-buttons">${['reset','cycle','off'].map(a=>`<button class="button danger small" data-power="${a}" ${!config.actions||!config.hardPower||actionPending||requestFailed?'disabled':''}>${{reset:'Hard Reset',cycle:'Power Cycle',off:'Hart ausschalten'}[a]}</button>`).join('')}</div><p class="metric-note">Separates Opt-in: ALLOW_HARD_POWER=true</p></article><article class="panel"><h2>Controller-Informationen</h2><p class="settings-note">Management-Controller des PowerEdge R720</p><pre class="code">${esc(idrac()?.details||'Noch keine Controller-Daten verfügbar.')}</pre></article></div>`+sensorsPanel()+eventsPanel();
  if(tab==='proxmox')$('view').innerHTML=taskPanel()+metrics()+nodesPanel()+guestsPanel()+storagePanel();
  if(tab==='activity')$('view').innerHTML=taskPanel()+auditPanel()+eventsPanel();
  if(tab==='settings')$('view').innerHTML=settingsPanel();
  if(tab==='overview')requestAnimationFrame(drawChart);
}
function drawChart(){
  const canvas=$('cpu-chart');if(!canvas)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;if(!w||!h)return;
  canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  const samples=data.history, left=32,right=w-9,bottom=h-12,top=12;
  ctx.strokeStyle='#2a3645';ctx.fillStyle='#71849a';ctx.font='9px -apple-system, sans-serif';
  [0,.5,1].forEach(v=>{const y=bottom-v*(bottom-top);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(`${v*100}%`,0,y+3);});
  const valid=samples.filter(s=>Number.isFinite(s.cpu));
  if(!valid.length){ctx.fillStyle='#8e9bab';ctx.fillText('Noch keine CPU-Messwerte verfügbar',left+12,h/2);return;}
  const x=i=>samples.length===1?right:left+i*(right-left)/(samples.length-1),y=v=>bottom-Math.min(1,Math.max(0,v))*(bottom-top);
  // Null readings form gaps; do not imply successful monitoring while offline.
  ctx.strokeStyle='#83e7c8';ctx.lineWidth=2;ctx.beginPath();let started=false;
  samples.forEach((s,i)=>{if(!Number.isFinite(s.cpu)){started=false;return;}if(started)ctx.lineTo(x(i),y(s.cpu));else ctx.moveTo(x(i),y(s.cpu));started=true;});ctx.stroke();
  samples.forEach((s,i)=>{if(Number.isFinite(s.cpu)){ctx.beginPath();ctx.arc(x(i),y(s.cpu),samples.length===1?3:1.8,0,Math.PI*2);ctx.fillStyle='#83e7c8';ctx.fill();}});
  $('chart-start').textContent=samples.length===1?'Erster Messpunkt · Verlauf entsteht automatisch':time(samples[0].time);
}
async function refresh(){
  if(fetching||!config)return;fetching=true;$('refresh').disabled=true;$('refresh').classList.add('spin');
  try{data=await api('/api/status');requestFailed=false;render();}
  catch(err){requestFailed=true;toast(err.message,true);if(data)render();else{$('view').innerHTML=empty('Backend nicht erreichbar',err.message);$('updated-text').textContent='Verbindung fehlgeschlagen';$('live-dot').classList.add('stale');}}
  finally{fetching=false;$('refresh').disabled=false;$('refresh').classList.remove('spin');}
}
async function loadAudit(){try{auditRows=await api('/api/audit');if(tab==='activity')render();}catch(err){toast(err.message,true);}}
async function openConfirm(target){
  if(actionPending)return;
  actionPending=true;render();
  try{
    const ch=await api('/api/confirm',{target});confirmation={...ch,target};
    const actionLabel={on:'Server einschalten',soft:'Server herunterfahren',off:'Server hart ausschalten',reset:'Server hart zurücksetzen',cycle:'Server aus- und einschalten',start:'Gast starten',shutdown:'Gast herunterfahren',reboot:'Gast neu starten'}[target.action];
    $('dialog-title').textContent=actionLabel;$('dialog-description').textContent=target.kind==='idrac'?`Dell PowerEdge R720 · ${config.idracHost}`:`${target.type==='qemu'?'VM':'Container'} ${target.vmid} · Node ${target.node}`;
    $('dialog-warning').textContent=config.demo?'Demo: Diese Aktion wird nur simuliert.':target.kind==='idrac'&&['off','reset','cycle'].includes(target.action)?'Harte Power-Aktion: laufende Gäste und Host werden abrupt unterbrochen. Ungespeicherte Daten können verloren gehen.':target.kind==='idrac'&&target.action==='soft'?'ACPI-Shutdown des gesamten Hosts. Alle darauf laufenden Dienste werden unterbrochen. Shutdown-Reihenfolge in Proxmox prüfen.':target.action==='shutdown'||target.action==='reboot'?'Dienste dieses Gasts werden unterbrochen. Die Aktion wird als Proxmox-Auftrag ausgeführt.':'Die Aktion wird unmittelbar an das Ziel übermittelt.';
    $('confirm-phrase').textContent=ch.phrase;$('confirm-input').value='';$('dialog-error').textContent='';$('execute').disabled=true;$('execute').textContent='Jetzt ausführen';$('confirm-dialog').showModal();$('confirm-input').focus();
    clearTimeout(confirmTimer);confirmTimer=setTimeout(()=>{if(!executing&&confirmation){confirmation=null;$('execute').disabled=true;$('dialog-error').textContent='Bestätigung abgelaufen. Dialog schließen und erneut öffnen.';}},60000);
  }catch(err){toast(err.message,true);actionPending=false;render();}
}
$('confirm-input').addEventListener('input',()=>{$('execute').disabled=executing||!confirmation||$('confirm-input').value!==confirmation.phrase;});
$('cancel').addEventListener('click',()=>{if(!executing)$('confirm-dialog').close();});
$('confirm-dialog').addEventListener('cancel',e=>{if(executing)e.preventDefault();});
$('confirm-dialog').addEventListener('close',()=>{confirmation=null;actionPending=false;clearTimeout(confirmTimer);render();});
$('confirm-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!confirmation||executing||$('confirm-input').value!==confirmation.phrase)return;
  executing=true;$('execute').disabled=true;$('cancel').disabled=true;$('execute').textContent='Wird gesendet …';clearTimeout(confirmTimer);
  try{
    const result=await api('/api/action',{target:confirmation.target,confirmation:confirmation.id,phrase:$('confirm-input').value});
    $('confirm-dialog').close();toast(result.message);
    if(result.upid){task={upid:result.upid,node:result.node,status:'running'};tab='proxmox';pollTask();}
    await refresh();loadAudit();
  }catch(err){confirmation=null;$('dialog-error').textContent=err.message+' Bei Verbindungsfehlern ist das Ergebnis unklar: Status prüfen, nicht blind erneut senden.';$('execute').textContent='Erneut öffnen erforderlich';}
  finally{executing=false;$('cancel').disabled=false;$('execute').disabled=true;}
});
async function pollTask(){
  clearTimeout(taskTimer);if(!task||task.status!=='running')return;
  try{const result=await api(`/api/task?node=${encodeURIComponent(task.node)}&upid=${encodeURIComponent(task.upid)}`);task={...task,...result};if(result.status==='stopped'){toast(result.exitstatus==='OK'?'Proxmox-Auftrag erfolgreich abgeschlossen.':`Proxmox-Auftrag beendet: ${result.exitstatus}`,result.exitstatus!=='OK');refresh();}}
  catch(err){task.status='error';toast(err.message,true);}
  if(tab==='proxmox'||tab==='activity')render();
  if(task.status==='running')taskTimer=setTimeout(pollTask,2500);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.tab){tab=b.dataset.tab;render();if(tab==='activity')loadAudit();}
  if(b.dataset.power)openConfirm({kind:'idrac',action:b.dataset.power});
  if(b.dataset.guest)openConfirm(JSON.parse(b.dataset.guest));
  if(b.dataset.filter){filter=b.dataset.filter;render();}
  if(b.id==='load-audit')loadAudit();
  if(b.id==='dismiss-task'){clearTimeout(taskTimer);task=null;render();}
});
$('refresh').addEventListener('click',()=>config?refresh():initialize());
window.addEventListener('resize',drawChart);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
let pollTimer;
async function initialize(){
  try{config=await api('/api/bootstrap');$('demo-banner').hidden=!config.demo;$('mode').textContent=config.demo?'DEMO':'LAN / VPN';await refresh();clearInterval(pollTimer);pollTimer=setInterval(()=>{if(!document.hidden)refresh();},config.poll*1000);}
  catch(err){$('view').innerHTML=empty('Start nicht möglich',err.message);$('updated-text').textContent='Konfiguration prüfen';toast(err.message,true);}
}
initialize();
