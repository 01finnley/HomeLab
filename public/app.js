'use strict';
const $=id=>document.getElementById(id);
const icons={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',server:'M4 3h16v7H4z M4 14h16v7H4z M7 6h.01 M7 17h.01 M11 6h6 M11 17h6',layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3l1-1h4l1 1 1 3 3 1 2 2v4l-2 2-3 1-1 3-1 1h-4l-1-1-1-3-3-1-2-2V9l2-2 3-1z',shield:'m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5z m-4 10 3 3 5-6',refresh:'M20 7v5h-5 M4 17v-5h5 M5 7a8 8 0 0 1 13-2l2 3 M4 16l2 3a8 8 0 0 0 13-2',power:'M12 2v10 M6 5a9 9 0 1 0 12 0',temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0 M12 8v9',bolt:'m13 2-9 12h7l-1 8 10-12h-7z',cpu:'M6 6h12v12H6z M9 9h6v6H9z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4',memory:'M3 7h18v10H3z M7 10v4 M11 10v4 M15 10v4 M19 10v4 M6 17v3 M10 17v3 M14 17v3 M18 17v3',arrow:'M5 12h14 m-5-5 5 5-5 5',fan:'M12 12c-8-4-7-10-2-10 4 0 4 5 2 10 M12 12c4-8 10-7 10-2 0 4-5 4-10 2 M12 12c8 4 7 10 2 10-4 0-4-5-2-10 M12 12c-4 8-10 7-10 2 0-4 5-4 10-2',external:'M14 3h7v7 m-10 3 10-10 M10 3H3v18h18v-7'};
Object.assign(icons,{close:'M6 6l12 12 M18 6 6 18',star:'m12 3 3 6 6 1-4.5 4.5 1 6.5L12 18l-5.5 3 1-6.5L3 10l6-1z',search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',terminal:'m6 8 4 4-4 4 M13 16h5 M3 4h18v16H3z',network:'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',download:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',copy:'M8 8h13v13H8z M3 16V3h13',check:'m5 12 4 4 10-10'});
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]||icons.server}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=n=>Number.isFinite(n)?new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(n):'—';
const bytes=n=>Number.isFinite(n)?`${fmt(n/1024**3)} GB`:'—';
const percent=n=>Number.isFinite(n)?`${fmt(n*100)} %`:'—';
const uptime=n=>Number.isFinite(n)?`${Math.floor(n/86400)}d ${Math.floor(n%86400/3600)}h`:'—';
const time=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const tag=(text,kind='')=>`<span class="tag ${kind}">${esc(text)}</span>`;
const readPrefs=()=>{try{const saved=JSON.parse(localStorage.getItem('idrac.preferences.v02')||'{}');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};}catch{return {};}};
let prefs=readPrefs();let appearance=prefs.appearance==='solid'?'solid':'glass';
document.documentElement.dataset.appearance=appearance;
let favorites=new Set(Array.isArray(prefs.favorites)?prefs.favorites:[]);
const savePrefs=()=>{try{localStorage.setItem('idrac.preferences.v02',JSON.stringify({favorites:[...favorites],appearance}));}catch{}};
let search='',sort='name',selected=null,guestData=null,guestError='',detailTab='summary',guestLoading=false,guestRequest=0;
const guestKey=g=>`${g.node}/${g.type}/${g.vmid}`;
let config=null,data=null,tab='overview',filter='all',fetching=false,requestFailed=false,confirmation=null,executing=false,actionPending=false,task=null,taskTimer=null,auditRows=[],toastTimer,confirmTimer;
const pages={overview:['Alles im Blick.','Hardware und virtuelle Maschinen, an einem Ort.','Übersicht'],hardware:['Nah an der Hardware.','Power, Sensoren und Systemereignisse über iDRAC7.','Hardware & iDRAC'],proxmox:['Deine Dienste.','Virtuelle Maschinen und Container. Mit einem Klick im Detail.','Dienste'],activity:['Jede Aktion nachvollziehbar.','Lokales Aktionsprotokoll und iDRAC-Systemereignisse.','Aktivitäten'],settings:['Verbunden. Und geschützt.','Deine Verbindungen und serverseitigen Schutzmechanismen.','Verbindungen']};
async function api(path,body){
  let res;
  try{res=await fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','X-CSRF-Token':config.csrf}:{},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(config?.requestTimeout||70000)});}
  catch(err){throw new Error(err.name==='TimeoutError'?'Antwort dauert zu lange. Verbindung und Gerätestatus prüfen.':'Backend nicht erreichbar. Mac mini und Netzwerk prüfen.');}
  let json;try{json=await res.json();}catch{throw new Error('Backend liefert keine gültige Antwort. Seite neu laden.');}if(!res.ok)throw new Error(json.error||`HTTP ${res.status}`);return json;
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

function consoleURL(g){const url=new URL(config.pveURL+'/');url.search=new URLSearchParams({console:g.type==='qemu'?'kvm':'lxc',novnc:'1',vmid:String(g.vmid),node:g.node,resize:'scale',vmname:g.name||guestData?.status?.name||''});return url.href;}
function managementURL(g){return config.pveURL+'/#v1:0:='+g.type+'%2F'+g.vmid;}
function serviceLinks(g){return (config.services||[]).filter(s=>s.vmid===g.vmid&&(!s.node||s.node===g.node)&&(!s.type||s.type===g.type));}
function guestActions(g){const running=g.status==='running';return ['start','shutdown','reboot'].map(a=>`<button class="button small ${a==='start'?'':'secondary'}" data-guest="${esc(JSON.stringify({kind:'guest',node:g.node,type:g.type,vmid:g.vmid,action:a}))}" ${!config.pveActions||actionPending||requestFailed||g.template||g.lock||(a==='start'?g.status!=='stopped':!running)?'disabled':''}>${{start:'Starten',shutdown:'Herunterfahren',reboot:'Neustarten'}[a]}</button>`).join('');}
function guestCard(g,actions=false){
 const running=g.status==='running',ratio=g.maxmem?g.mem/g.maxmem:0,key=guestKey(g),favorite=favorites.has(key);
 return `<article class="guest-card"><button class="favorite ${favorite?'is-favorite':''}" data-favorite="${esc(key)}" aria-label="${esc(g.name||g.vmid)} ${favorite?'aus Favoriten entfernen':'als Favorit speichern'}" aria-pressed="${favorite}">${icon('star')}</button><button class="guest-open" data-open="${esc(key)}" aria-label="Details für ${esc(g.name||`Gast ${g.vmid}`)} öffnen"><div class="guest-symbol">${icon(g.type==='qemu'?'layers':'terminal')}</div><div class="guest-heading"><div><div class="guest-name">${esc(g.name||`Gast ${g.vmid}`)}</div><div class="guest-meta">${g.type==='qemu'?'VM':'LXC'} ${esc(g.vmid)} · ${esc(g.node)}</div></div></div><div class="guest-status">${tag(g.template?'Vorlage':running?'Läuft':g.status==='stopped'?'Gestoppt':g.status,running?'good':'')}${g.lock?tag('Gesperrt','warn'):''}<span>Details ${icon('arrow')}</span></div><div class="guest-metrics"><span>CPU <strong>${percent(g.cpu)}</strong></span><span>RAM <strong>${bytes(g.mem)}</strong></span></div><progress value="${Number.isFinite(ratio)?Math.max(0,Math.min(ratio,1)):0}" max="1" aria-label="Speicherauslastung"></progress><div class="guest-meta">${uptime(g.uptime)} Uptime · ${g.maxcpu||'—'} vCPU · ${bytes(g.maxmem)}</div></button>${actions?`<div class="guest-actions">${guestActions(g)}</div>`:''}</article>`;
}
function guestsPanel(overview=false){
 const guests=pve()?.guests||[];
 let shown=guests.filter(g=>!overview||(!favorites.size||favorites.has(guestKey(g))));
 if(!overview)shown=shown.filter(g=>(filter==='all'||filter===g.type||filter===g.status||(filter==='favorites'&&favorites.has(guestKey(g))))&&`${g.name||''} ${g.vmid} ${g.node}`.toLowerCase().includes(search.toLowerCase()));
 shown.sort((a,b)=>sort==='cpu'?(b.cpu||0)-(a.cpu||0):sort==='memory'?(b.mem||0)-(a.mem||0):String(a.name||a.vmid).localeCompare(String(b.name||b.vmid),'de'));
 if(overview)shown=shown.slice(0,4);
 return `<article class="panel spaced guest-panel"><div class="panel-head"><div><h2>${overview&&favorites.size?'Deine Favoriten':'Virtuelle Maschinen & Container'}</h2><p>${guests.filter(g=>g.status==='running').length} aktiv · ${guests.length} gesamt</p></div>${overview?'<button class="link-button" data-tab="proxmox">Alle Dienste →</button>':tag(config.pveActions?'Steuerung aktiv':'Lesemodus',config.pveActions?'good':'')}</div>${!overview?`<div class="service-toolbar"><div class="search-box">${icon('search')}<input id="guest-search" placeholder="Name, ID oder Node suchen" aria-label="Dienste durchsuchen" value="${esc(search)}"></div><select id="guest-sort" aria-label="Dienste sortieren">${[['name','Name'],['cpu','CPU-Auslastung'],['memory','RAM-Nutzung']].map(([v,t])=>`<option value="${v}" ${sort===v?'selected':''}>${t}</option>`).join('')}</select></div><div class="filter-bar" aria-label="Gäste filtern">${[['all','Alle'],['favorites','Favoriten'],['qemu','VMs'],['lxc','Container'],['running','Aktiv'],['stopped','Gestoppt']].map(([f,label])=>`<button class="filter ${filter===f?'active':''}" data-filter="${f}" aria-pressed="${filter===f}">${label}</button>`).join('')}<span class="result-count">${shown.length} ${shown.length===1?'Ergebnis':'Ergebnisse'}</span></div>`:''}${shown.length?`<div class="guest-grid">${shown.map(g=>guestCard(g,!overview)).join('')}</div>`:empty(pve()?'Keine passenden Dienste':'Proxmox nicht verfügbar',pve()?guests.length?'Suche oder Filter ändern.':'Token-Rechte für Benutzer und Token prüfen: PVEAuditor auf / mit Vererbung.':data?.proxmox.error||'Verbindung wird geprüft.')}</article>`;
}
function sensorsPanel(){const sensors=idrac()?.sensors||[];return `<article class="panel spaced"><div class="panel-head"><div><h2>Hardware-Sensoren</h2><p>Rohwerte und Status direkt von iDRAC7</p></div>${tag(`${sensors.length} Sensoren`)}</div>${sensors.length?`<div class="table-wrap"><table><thead><tr><th>SENSOR</th><th>MESSWERT</th><th>STATUS</th></tr></thead><tbody>${sensors.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.reading)} <span class="muted">${esc(s.unit)}</span></td><td>${tag(s.status||'n/a',s.status==='ok'?'good':['ns','na','n/a'].includes(s.status)?'':'bad')}</td></tr>`).join('')}</tbody></table></div>`:empty('Keine Sensordaten',data?.idrac.error||'Sensoren momentan nicht verfügbar.')}</article>`;}
function eventsPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Systemereignisse</h2><p>Die letzten 20 Einträge im iDRAC System Event Log</p></div>${icon('clock')}</div>${idrac()?.events.length?idrac().events.map(line=>`<div class="event-line">${esc(line)}</div>`).join(''):empty('Keine Systemereignisse',data?.idrac.error||'Keine Einträge verfügbar.')}</article>`;}
function nodesPanel(){const pv=pve();return `<article class="panel spaced"><div class="panel-head"><div><h2>Proxmox Nodes</h2><p>Host-Status und Ressourcen</p></div><a class="button small secondary" href="${esc(config.pveURL)}" target="_blank" rel="noopener noreferrer">Web-Konsole ${icon('external')}</a></div>${pv?.nodes.length?pv.nodes.map(n=>{const d=pv.nodeDetails.find(x=>x.node===n.node);return `<div class="connection"><div class="connection-icon">${icon('server')}</div><div class="connection-body"><h3>${esc(n.node)}</h3><p>${esc(d?.pveversion||'Proxmox VE')} · Uptime ${uptime(n.uptime)}</p></div>${tag(n.status,n.status==='online'?'good':'bad')}</div><div class="list-row"><span>CPU / RAM</span><span>${percent(n.cpu)} / ${bytes(n.mem)} von ${bytes(n.maxmem)}</span></div><div class="list-row"><span>Load Average</span><span>${esc(d?.loadavg?.join(' / ')||'—')}</span></div>${d?.error?`<p class="status-error">${esc(d.error)}</p>`:''}`;}).join(''):empty('Node nicht verfügbar',data?.proxmox.error||'Token-Berechtigungen prüfen.')}</article>`;}
function storagePanel(){const storage=pve()?.storage||[];return `<article class="panel spaced"><div class="panel-head"><div><h2>Storage</h2><p>Sichtbar mit den Rechten deines Tokens</p></div>${icon('memory')}</div>${storage.length?storage.map(s=>`<div class="list-row"><span>${esc(s.storage)} <small>· ${esc(s.node)}</small></span><span>${bytes(s.disk)} / ${bytes(s.maxdisk)}</span></div><progress value="${s.maxdisk?Math.min(1,Math.max(0,s.disk/s.maxdisk||0)):0}" max="1" aria-label="${esc(s.storage)} Auslastung"></progress>`).join(''):empty('Kein Storage sichtbar','Datastore.Audit und Token-ACLs prüfen.')}</article>`;}
function auditPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Aktionsprotokoll</h2><p>Letzte 40 Einträge · lokal auf deinem Mac</p></div><button id="load-audit" class="link-button">Neu laden ↻</button></div>${auditRows.length?`<div class="table-wrap"><table><thead><tr><th>ZEIT</th><th>AKTION / ZIEL</th><th>ERGEBNIS</th></tr></thead><tbody>${auditRows.map(a=>`<tr><td>${esc(new Date(a.time).toLocaleString('de-DE'))}<br><small class="muted">${esc(a.ip)}</small></td><td>${esc(a.target.action)} · ${a.target.kind==='idrac'?'R720':`${esc(a.target.type)} ${esc(a.target.vmid)} / ${esc(a.target.node)}`}${a.demo?' · DEMO':''}</td><td>${tag({'requested':'Angefordert','accepted':'Angenommen','failed-or-unknown':'Fehler / unklar'}[a.result]||a.result,a.result==='accepted'?'good':a.result==='requested'?'':'bad')}</td></tr>`).join('')}</tbody></table></div>`:empty('Noch keine Aktionen','Bestätigte Aktionen erscheinen hier. „Angenommen“ bedeutet noch nicht abgeschlossen.')}</article>`;}
function settingsPanel(){return `<article class="panel spaced appearance-panel"><div><div class="eyebrow">DEINE OBERFLÄCHE</div><h2>Liquid Glass</h2><p id="appearance-note" class="settings-note">Dunkle Glasflächen mit feinen Lichtkanten. Systemeinstellungen für reduzierte Transparenz und Bewegung werden berücksichtigt.</p></div><label class="appearance-control">Darstellung<select id="appearance-select" aria-label="Darstellung wählen" aria-describedby="appearance-note"><option value="glass" ${appearance==='glass'?'selected':''}>Liquid Glass</option><option value="solid" ${appearance==='solid'?'selected':''}>Weniger Transparenz</option></select></label></article><div class="split-panel spaced"><article class="panel"><h2 class="settings-title">iDRAC7 / IPMI</h2><div class="list-row"><span>Ziel</span><span>${esc(config.idracHost)}</span></div><div class="list-row"><span>Protokoll</span><span>IPMI v2 · lanplus</span></div><div class="list-row"><span>Power-Aktionen</span>${tag(config.actions?'Freigegeben':'Gesperrt',config.actions?'good':'')}</div><div class="list-row"><span>Harte Power-Aktionen</span>${tag(config.hardPower?'Freigegeben':'Gesperrt',config.hardPower?'warn':'good')}</div><p class="settings-note">Passwort und ipmitool-Pfad werden ausschließlich auf dem Mac konfiguriert. Änderungen an .env benötigen einen Neustart.</p><a class="button secondary small" href="https://${esc(config.idracHost)}" target="_blank" rel="noopener noreferrer">iDRAC-Konsole öffnen ${icon('external')}</a></article><article class="panel"><h2 class="settings-title">Proxmox VE / API</h2><div class="list-row"><span>Ziel</span><span>${esc(config.pveURL)}</span></div><div class="list-row"><span>Authentifizierung</span><span>Serverseitiger API-Token</span></div><div class="list-row"><span>Gast-Aktionen</span>${tag(config.pveActions?'Freigegeben':'Gesperrt',config.pveActions?'good':'')}</div><div class="list-row"><span>TLS-Zertifikat</span>${tag(config.insecureTLS?'Prüfung deaktiviert':'Prüfung aktiv',config.insecureTLS?'warn':'good')}</div><p class="settings-note">Token-ACLs begrenzen die sichtbaren Ressourcen und erlaubten Aktionen. Empfohlen: eigene Service-Identität mit minimalen Rechten und verifiziertem CA-Zertifikat.</p></article></div><article class="panel"><h2 class="settings-title">Dein privater Kontrollraum</h2><p class="settings-note">Kein zusätzlicher UI-Login. Jeder zugelassene Teilnehmer im Management-LAN/VPN kann dieses Dashboard bedienen. Netzwerkzugriff deshalb auf vertrauenswürdige Geräte begrenzen. Keine Portfreigabe ins Internet.</p><div class="list-row"><span>Zugangsdaten</span><span>Serverseitig in .env / Secret-Dateien</span></div><div class="list-row"><span>Schutz vor Fremdseiten</span><span>Host, Origin, CSRF-Token</span></div><div class="list-row"><span>Aktionen</span><span>Einmalige Bestätigung + 10 s Sperre</span></div><div class="list-row"><span>Abfrageintervall</span><span>${config.poll} Sekunden</span></div><p class="settings-note">Auf iPhone und iPad: die freigegebene IP deines Mac mini mit Port 3100 öffnen. Konfigurationsbeispiele und TLS-/VPN-Hinweise stehen in README.md.</p><a class="button secondary" href="/api/diagnostics" download>Diagnose herunterladen ${icon('download')}</a><p class="metric-note">Enthält Statuswerte und lokale Netzwerkdaten, keine Zugangsdaten.</p></article><article class="panel spaced"><h2>Als Web-App verwenden</h2><p class="settings-note">Auf iPhone/iPad: Safari → Teilen → Zum Home-Bildschirm. Auf unterstützten Desktop-Browsern kannst du die App über das Browsermenü installieren. Für die automatisch angebotene Installation ist HTTPS oder localhost erforderlich. Der Mac mini und die Netzwerkverbindung bleiben erforderlich.</p><h3>Deine Service-Links</h3><p class="settings-note">Direktlinks zu Home Assistant, AdGuard und anderen Gast-Webdiensten erscheinen in deren Detailansicht. Hinterlege die tatsächlichen Adressen in services.json; eine Vorlage liegt im Projekt.</p></article>`;}
function taskPanel(){if(!task)return '';return `<div class="task-status" role="status"><button id="dismiss-task" class="button small secondary" ${task.status==='running'?'disabled':''}>Schließen</button><strong>Proxmox-Auftrag</strong><br>${esc(task.status==='running'?'Wird ausgeführt …':task.status==='error'?'Statusabfrage fehlgeschlagen; Proxmox-Aufgaben prüfen.':task.exitstatus==='OK'?'Erfolgreich abgeschlossen.':`Beendet: ${task.exitstatus||'Ergebnis unbekannt'}`)}<br><small>${esc(task.upid)}</small></div>`;}

function healthPanel(){
 const sensors=idrac()?.sensors||[],bad=sensors.filter(s=>!['ok','ns','na','n/a',''].includes(s.status));
 return `<article class="panel spaced health-panel"><div class="health-icon ${bad.length?'amber':''}">${icon('shield')}</div><div><h3>${!idrac()?'Hardware-Status unbekannt':bad.length?`${bad.length} Sensorwarnung${bad.length===1?'':'en'}`:'Hardware im Blick'}</h3><p>${!idrac()?'iDRAC-Verbindung prüfen.':bad.length?bad.map(s=>s.name+': '+s.status).map(esc).join(' · '):`${sensors.filter(s=>s.status==='ok').length} Sensoren melden OK · diskrete Werte in der Hardwareansicht prüfen.`}</p></div><button class="button small secondary" data-tab="hardware">Hardware ${icon('arrow')}</button></article>`;
}
function restoreFocus(id,start,end){if(id&&$(id)){const el=$(id);el.focus({preventScroll:true});if(typeof el.setSelectionRange==='function'&&start!==null)el.setSelectionRange(start,end);}}
function render(){
  if(!config||!data)return;
  const focused=document.activeElement,focusID=focused?.id,start=focused?.selectionStart,end=focused?.selectionEnd;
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
  if(tab==='overview')$('view').innerHTML=hero()+metrics()+`<div class="grid-two">${chart()}${connections()}</div>`+healthPanel()+guestsPanel(true);
  if(tab==='hardware')$('view').innerHTML=hero()+`<div class="split-panel spaced"><article class="panel"><h2>Power-Steuerung</h2><p class="settings-note">„Herunterfahren“ sendet ein ACPI-Soft-Shutdown. Das Betriebssystem muss darauf reagieren. Ob alle Gäste sauber stoppen, hängt von Proxmox und der Gastkonfiguration ab.</p><div class="notice">Kein automatischer Fallback auf hartes Ausschalten. Bei fehlender Reaktion zuerst Betriebssystem und Gäste prüfen.</div><div class="hero-buttons">${['reset','cycle','off'].map(a=>`<button class="button danger small" data-power="${a}" ${!config.actions||!config.hardPower||actionPending||requestFailed?'disabled':''}>${{reset:'Hard Reset',cycle:'Power Cycle',off:'Hart ausschalten'}[a]}</button>`).join('')}</div><p class="metric-note">Separates Opt-in: ALLOW_HARD_POWER=true</p></article><article class="panel"><h2>Controller-Informationen</h2><p class="settings-note">Management-Controller des PowerEdge R720</p><pre class="code">${esc(idrac()?.details||'Noch keine Controller-Daten verfügbar.')}</pre></article></div>`+sensorsPanel()+eventsPanel();
  if(tab==='proxmox')$('view').innerHTML=taskPanel()+guestsPanel()+metrics()+`<div class="split-panel">${nodesPanel()}${storagePanel()}</div>`;
  if(tab==='activity')$('view').innerHTML=taskPanel()+auditPanel()+eventsPanel();
  if(tab==='settings')$('view').innerHTML=settingsPanel();
  if(tab==='overview')requestAnimationFrame(drawChart);
  restoreFocus(focusID,start,end);
}
function drawChart(){
  const canvas=$('cpu-chart');if(!canvas)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;if(!w||!h)return;
  canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  const samples=data.history, left=32,right=w-9,bottom=h-12,top=12;
  ctx.strokeStyle='#292929';ctx.fillStyle='#777777';ctx.font='9px -apple-system, sans-serif';
  [0,.5,1].forEach(v=>{const y=bottom-v*(bottom-top);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(`${v*100}%`,0,y+3);});
  const valid=samples.filter(s=>Number.isFinite(s.cpu));
  if(!valid.length){ctx.fillStyle='#999999';ctx.fillText('Noch keine CPU-Messwerte verfügbar',left+12,h/2);return;}
  const x=i=>samples.length===1?right:left+i*(right-left)/(samples.length-1),y=v=>bottom-Math.min(1,Math.max(0,v))*(bottom-top);
  // Null readings form gaps; do not imply successful monitoring while offline.
  ctx.strokeStyle='#b3e8c9';ctx.lineWidth=2;ctx.beginPath();let started=false;
  samples.forEach((s,i)=>{if(!Number.isFinite(s.cpu)){started=false;return;}if(started)ctx.lineTo(x(i),y(s.cpu));else ctx.moveTo(x(i),y(s.cpu));started=true;});ctx.stroke();
  samples.forEach((s,i)=>{if(Number.isFinite(s.cpu)){ctx.beginPath();ctx.arc(x(i),y(s.cpu),samples.length===1?3:1.8,0,Math.PI*2);ctx.fillStyle='#b3e8c9';ctx.fill();}});
  $('chart-start').textContent=samples.length===1?'Erster Messpunkt · Verlauf entsteht automatisch':time(samples[0].time);
}
async function refresh(){
  if(fetching||!config)return;fetching=true;$('refresh').disabled=true;$('refresh').classList.add('spin');
  try{data=await api('/api/status');requestFailed=false;render();if(selected)loadGuest(false);}
  catch(err){requestFailed=true;toast(err.message,true);if(data){render();if(selected)renderGuest();}else{$('view').innerHTML=empty('Backend nicht erreichbar',err.message);$('updated-text').textContent='Verbindung fehlgeschlagen';$('live-dot').classList.add('stale');}}
  finally{fetching=false;$('refresh').disabled=false;$('refresh').classList.remove('spin');}
}
async function loadAudit(){try{auditRows=await api('/api/audit');if(tab==='activity')render();}catch(err){toast(err.message,true);}}
async function openConfirm(target){
  if(actionPending)return;
  actionPending=true;render();if(selected)renderGuest();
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
$('confirm-dialog').addEventListener('close',()=>{confirmation=null;actionPending=false;clearTimeout(confirmTimer);render();if(selected)renderGuest();});
$('confirm-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!confirmation||executing||$('confirm-input').value!==confirmation.phrase)return;
  executing=true;$('execute').disabled=true;$('cancel').disabled=true;$('execute').textContent='Wird gesendet …';clearTimeout(confirmTimer);
  try{
    const result=await api('/api/action',{target:confirmation.target,confirmation:confirmation.id,phrase:$('confirm-input').value});
    $('confirm-dialog').close();toast(result.message);
    if(result.upid){task={upid:result.upid,node:result.node,status:'running'};tab='proxmox';pollTask();}
    await refresh();loadAudit();if(selected)loadGuest();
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
  if(b.dataset.tab){navigate(b.dataset.tab);}
  if(b.dataset.open)openGuest(b.dataset.open);
  if(b.dataset.favorite){const key=b.dataset.favorite;favorites.has(key)?favorites.delete(key):favorites.add(key);savePrefs();render();if(selected)renderGuest();}
  if(b.dataset.detail){detailTab=b.dataset.detail;renderGuest();}
  if(b.dataset.power)openConfirm({kind:'idrac',action:b.dataset.power});
  if(b.dataset.guest)openConfirm(JSON.parse(b.dataset.guest));
  if(b.dataset.filter){filter=b.dataset.filter;render();}
  if(b.id==='load-audit')loadAudit();
  if(b.id==='dismiss-task'){clearTimeout(taskTimer);task=null;render();}
});
document.addEventListener('input',e=>{if(e.target.id==='guest-search'){search=e.target.value;render();}});
document.addEventListener('change',e=>{if(e.target.id==='guest-sort'){sort=e.target.value;render();}if(e.target.id==='appearance-select'){appearance=e.target.value==='solid'?'solid':'glass';document.documentElement.dataset.appearance=appearance;savePrefs();}});
$('refresh').addEventListener('click',()=>config?refresh():initialize());
window.addEventListener('resize',()=>{drawChart();if(selected)drawGuestCharts();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});

function navigate(next){if(!pages[next])return;tab=next;if(location.hash!==`#${next}`)location.hash=next;render();if(tab==='activity')loadAudit();}
function applyRoute(){
 const hash=location.hash.slice(1);
 if(hash.startsWith('guest/')){const [,node,type,id]=hash.split('/');const g=pve()?.guests.find(g=>g.node===node&&g.type===type&&String(g.vmid)===id);if(g)openGuest(guestKey(g),false);else{tab='proxmox';render();}}
 else if(pages[hash]){tab=hash;render();if(tab==='activity')loadAudit();}
}
window.addEventListener('hashchange',()=>{if(config&&data){if(!location.hash.startsWith('#guest/')&&$('guest-dialog').open)$('guest-dialog').close();applyRoute();}});
function selectedSummary(){return pve()?.guests.find(g=>selected&&guestKey(g)===guestKey(selected));}
async function openGuest(key,updateHash=true){
 const g=pve()?.guests.find(g=>guestKey(g)===key);if(!g)return;
 if(selected&&guestKey(selected)===key&&$('guest-dialog').open)return;
 selected={node:g.node,type:g.type,vmid:g.vmid};guestData=null;guestError='';detailTab='summary';
 renderGuest();if(!$('guest-dialog').open)$('guest-dialog').showModal();
 if(updateHash)location.hash='guest/'+key;
 await loadGuest(true);
}
async function loadGuest(showLoading=false){
 if(!selected||guestLoading)return;
 const requestID=++guestRequest,identity={...selected};guestLoading=true;
 if(showLoading)renderGuest();
 try{
  const result=await api('/api/guest?'+new URLSearchParams(identity));
  if(requestID===guestRequest&&selected&&guestKey(selected)===guestKey(identity)){guestData=result;guestError='';}
 }catch(err){if(requestID===guestRequest)guestError=err.message;}
 finally{if(requestID===guestRequest){guestLoading=false;if(selected)renderGuest();}}
}
function detailList(rows){return `<div class="detail-list">${rows.map(([k,v])=>`<div class="list-row"><span>${esc(k)}</span><span>${esc(v??'—')}</span></div>`).join('')}</div>`;}
function networkDetails(){
 const details=guestData,network=details?.config?.networks||[],interfaces=details?.interfaces||[];
 return `<section class="detail-section"><div class="panel-head"><h3>Netzwerk</h3>${icon('network')}</div>${interfaces.length?interfaces.map(n=>`<div class="network-row"><strong>${esc(n.name)}</strong><span>${esc(n.mac)}</span>${n.addresses.map(a=>`<code>${esc(a.address)}/${esc(a.prefix)}</code>`).join('')}</div>`).join(''):network.length?network.map(n=>`<div class="network-row"><strong>${esc(n.name||n.device)} <small>${esc(n.bridge||'')}</small></strong><span>${esc(n.hwaddr||'')}</span>${n.ip?`<code>${esc(n.ip)}</code>`:'<span>IP nicht gemeldet</span>'}${n.ip6?`<code>${esc(n.ip6)}</code>`:''}</div>`).join(''):empty('Keine Netzwerkdaten','Für VM-Adressen den QEMU Guest Agent aktivieren und VM.GuestAgent.Audit für Benutzer und Token freigeben.')}<p class="metric-note">VM-IP-Adressen aus dem Guest Agent; Container-Adressen aus der Konfiguration. DHCP-Adressen können fehlen.</p></section>`;
}
function renderGuest(){
 if(!selected)return;
 const summary=selectedSummary(),d=guestData,g={...summary,...selected,...(d?.status||{})};
 const favorite=favorites.has(guestKey(selected));
 $('guest-title').textContent=g.name||`Gast ${selected.vmid}`;$('guest-type').textContent=selected.type==='qemu'?'VIRTUELLE MASCHINE':'LINUX CONTAINER';$('guest-subtitle').textContent=`${selected.vmid} · ${selected.node}${d?' · Aktualisiert '+time(d.timestamp):''}`;
 document.querySelectorAll('[data-detail]').forEach(b=>{b.classList.toggle('active',b.dataset.detail===detailTab);b.setAttribute('aria-pressed',b.dataset.detail===detailTab);});
 const status=d?.status?.status||summary?.status||'unknown', disabled=guestError||requestFailed;
 const header=`<div class="detail-statusbar">${tag(status==='running'?'Läuft':status==='stopped'?'Gestoppt':status,status==='running'?'good':'')}${g.template?tag('Vorlage'):''}${g.lock?tag('Gesperrt','warn'):''}<button class="button small secondary" data-favorite="${esc(guestKey(selected))}">${icon('star')}${favorite?'Favorit':'Merken'}</button><button id="refresh-guest" class="icon-button" aria-label="Gast-Details aktualisieren" ${guestLoading?'disabled':''}>${icon('refresh')}</button></div>`;
 let body='';
 if(!d&&guestLoading)body='<div class="skeleton detail-skeleton"></div><p class="muted">Gast-Details werden geladen …</p>';
 else if(!d)body=empty('Details nicht verfügbar',guestError||'Verbindung wird hergestellt.');
 else if(detailTab==='summary'){
  const st=d.status,links=serviceLinks(selected);
  body=`<div class="metrics detail-metrics">${metric('CPU',Number.isFinite(st.cpu)?fmt(st.cpu*100):'—','%',`${st.cpus||st.maxcpu||d.config.cores||'—'} vCPU`,'cpu')}${metric('Arbeitsspeicher',Number.isFinite(st.mem)?fmt(st.mem/1024**3):'—','GB',`von ${bytes(st.maxmem)}`,'memory')}${metric('Uptime',uptime(st.uptime),'','Seit letztem Start','clock')}</div><div class="detail-section"><div class="panel-head"><h3>Steuerung</h3>${tag(config.pveActions?'Freigegeben':'Lesemodus')}</div><div class="guest-actions">${guestActions({...g,status:disabled?'unknown':status})}</div><p class="metric-note">Jede Änderung braucht deine Bestätigung. ${!config.pveActions?'PVE_ACTIONS_ENABLED ist deaktiviert.':''}</p></div><div class="detail-section"><div class="panel-head"><h3>CPU · letzte Stunde</h3><span class="muted">Proxmox-Verlauf</span></div><div class="chart-wrap"><canvas id="guest-cpu-chart" role="img" aria-label="Gast-CPU-Verlauf der letzten Stunde"></canvas></div></div>${networkDetails()}<div class="detail-section"><h3>Schnellzugriff</h3><div class="quick-links"><button class="button secondary" data-detail="console">${icon('terminal')}Web-Konsole</button>${links.map(l=>config.demo?`<span class="button secondary disabled-link" title="Demo-Link, keine echte Verbindung">${esc(l.label)} · Demo</span>`:`<a class="button secondary" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ${icon('external')}</a>`).join('')}</div>${!links.length?'<p class="metric-note">Für diesen Gast sind noch keine Webdienst-Links hinterlegt.</p>':''}</div><div class="detail-section"><h3>I/O-Zähler seit Gaststart</h3>${detailList([['Netzwerk empfangen',bytes(st.netin)],['Netzwerk gesendet',bytes(st.netout)],['Datenträger gelesen',bytes(st.diskread)],['Datenträger geschrieben',bytes(st.diskwrite)]])}</div>`;
 }else if(detailTab==='config'){
  const c=d.config;
  body=`<section class="detail-section"><h3>Rechenressourcen & Start</h3>${detailList([['Typ',selected.type==='qemu'?'Virtuelle Maschine (QEMU)':'Linux Container'],['Betriebssystem',c.ostype],['CPU-Kerne',c.cores],['Sockets',c.sockets||1],['RAM',Number.isFinite(c.memory)?`${fmt(c.memory)} MiB`:'—'],['Autostart',c.onboot===undefined?'—':Number(c.onboot)?'Aktiv':'Aus'],['Löschschutz',c.protection===undefined?'—':Number(c.protection)?'Aktiv':'Aus'],['Guest Agent',selected.type==='qemu'?c.agent?'Aktiv':'Aus':'Nicht erforderlich'],['Tags',c.tags||'—']])}</section><section class="detail-section"><h3>Datenträger</h3>${c.disks.length?c.disks.map(v=>detailList([[v.device,v.volume],['Größe',v.size||'Nicht gemeldet']])).join(''):empty('Keine Datenträgerdaten','Konfiguration oder API-Rechte prüfen.')}</section>${networkDetails()}<div class="notice">Konfiguration wird hier gelesen. Änderungen nimmst du in Proxmox vor.</div><a class="button secondary" href="${esc(managementURL(g))}" target="_blank" rel="noopener noreferrer">Gast in Proxmox öffnen ${icon('external')}</a>`;
 }else if(detailTab==='snapshots'){
  body=`<section class="detail-section"><h3>Vorhandene Snapshots</h3><p class="settings-note">Lesende Ansicht. Snapshots sind kein Ersatz für ein externes Backup.</p>${d.snapshots.length?d.snapshots.map(s=>`<div class="snapshot-row">${icon('layers')}<div><strong>${esc(s.name)}</strong><p>${s.time?esc(new Date(s.time*1000).toLocaleString('de-DE')):'Zeit nicht gemeldet'} · ${Number(s.vmstate)?'mit Arbeitsspeicher':'ohne gespeicherten RAM'}</p></div></div>`).join(''):empty('Keine Snapshots sichtbar','Es gibt keine Snapshots oder die Abfrage ist mit diesen Rechten nicht verfügbar.')}</section>`;
 }else if(detailTab==='console'){
  body=`<section class="console-pane"><div class="console-illustration">${icon('terminal')}</div><h3>Direkt an deinen Gast.</h3><p>Die Web-Konsole öffnet ${selected.type==='qemu'?'die Bildschirmkonsole deiner VM':'die Konsole deines Containers'} in einem eigenen Proxmox-Tab.</p>${config.demo?'<button class="button" disabled>Konsole im Demo-Modus nicht verbunden</button>':status==='running'&&!g.template?`<a class="button" id="open-console" href="${esc(consoleURL(g))}" target="_blank" rel="noopener noreferrer">Web-Konsole öffnen ${icon('external')}</a>`:'<button class="button" disabled>Konsole nach Gaststart verfügbar</button>'}<a class="button secondary" href="${esc(managementURL(g))}" target="_blank" rel="noopener noreferrer">Gast in Proxmox öffnen ${icon('external')}</a><div class="notice">Bei Bedarf zuerst in Proxmox anmelden. Dein Proxmox-Benutzer braucht VM.Console; API-Tokens können keine interaktive Konsole freigeben.</div></section>`;
 }
 const warning=guestError?`<div class="notice error-text">${esc(guestError)}${d?' · Letzte Detailwerte sind veraltet.':''}</div>`:d?.warnings.length?`<details class="detail-warnings"><summary>Einige Zusatzdaten fehlen</summary><p>${d.warnings.map(esc).join('<br>')}</p></details>`:'';
 $('guest-body').innerHTML=header+warning+body;
 requestAnimationFrame(drawGuestCharts);
}
function drawGuestCharts(){
 const canvas=$('guest-cpu-chart');if(!canvas||!guestData)return;
 const points=guestData.rrd||[],w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;if(!w||!h)return;
 canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
 const left=32,right=w-8,top=12,bottom=h-12;ctx.font='9px -apple-system, sans-serif';ctx.strokeStyle='#292929';ctx.fillStyle='#888';
 [0,.5,1].forEach(v=>{const y=bottom-v*(bottom-top);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(v*100+'%',0,y+3);});
 if(!points.some(p=>Number.isFinite(p.cpu))){ctx.fillText('Keine Verlaufsmesswerte verfügbar',left+12,h/2);return;}
 ctx.strokeStyle='#e9e9e9';ctx.lineWidth=2;ctx.beginPath();let gap=true;
 points.forEach((p,i)=>{if(!Number.isFinite(p.cpu)){gap=true;return;}const x=points.length<2?right:left+i*(right-left)/(points.length-1),y=bottom-Math.max(0,Math.min(1,p.cpu))*(bottom-top);gap?ctx.moveTo(x,y):ctx.lineTo(x,y);gap=false;});ctx.stroke();
}
$('close-guest').addEventListener('click',()=>$('guest-dialog').close());
$('guest-dialog').addEventListener('close',()=>{selected=null;guestData=null;guestError='';guestLoading=false;guestRequest++;if(location.hash.startsWith('#guest/')){history.replaceState(null,'','#'+tab);}render();});
document.addEventListener('click',e=>{if(e.target.closest('#refresh-guest'))loadGuest();});
let pollTimer;
async function initialize(){
  try{config=await api('/api/bootstrap');$('demo-banner').hidden=!config.demo;$('mode').textContent=config.demo?'DEMO':'LAN / VPN';await refresh();applyRoute();clearInterval(pollTimer);pollTimer=setInterval(()=>{if(!document.hidden)refresh();},config.poll*1000);}
  catch(err){$('view').innerHTML=empty('Start nicht möglich',err.message);$('updated-text').textContent='Konfiguration prüfen';toast(err.message,true);}
}
initialize();
