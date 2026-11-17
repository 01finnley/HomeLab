import {routeGroups,needsStatus,resolveRoute,createResource,validateStatus} from './navigation.mjs';
import {energyHTML} from './energy-ui.mjs';
import {loadInitialState} from './startup.mjs';
import {preferences,currentAlerts,summarizeHistory,historyCSV,csv,browserBackup} from './insights.mjs';
'use strict';
const $=id=>document.getElementById(id);
const icons={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',server:'M4 3h16v7H4z M4 14h16v7H4z M7 6h.01 M7 17h.01 M11 6h6 M11 17h6',layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3l1-1h4l1 1 1 3 3 1 2 2v4l-2 2-3 1-1 3-1 1h-4l-1-1-1-3-3-1-2-2V9l2-2 3-1z',shield:'m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5z m-4 10 3 3 5-6',refresh:'M20 7v5h-5 M4 17v-5h5 M5 7a8 8 0 0 1 13-2l2 3 M4 16l2 3a8 8 0 0 0 13-2',power:'M12 2v10 M6 5a9 9 0 1 0 12 0',temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0 M12 8v9',bolt:'m13 2-9 12h7l-1 8 10-12h-7z',cpu:'M6 6h12v12H6z M9 9h6v6H9z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4',memory:'M3 7h18v10H3z M7 10v4 M11 10v4 M15 10v4 M19 10v4 M6 17v3 M10 17v3 M14 17v3 M18 17v3',arrow:'M5 12h14 m-5-5 5 5-5 5',fan:'M12 12c-8-4-7-10-2-10 4 0 4 5 2 10 M12 12c4-8 10-7 10-2 0 4-5 4-10 2 M12 12c8 4 7 10 2 10-4 0-4-5-2-10 M12 12c-4 8-10 7-10 2 0-4 5-4 10-2',external:'M14 3h7v7 m-10 3 10-10 M10 3H3v18h18v-7'};
Object.assign(icons,{home:'m3 10 9-7 9 7 M5 9v12h5v-7h4v7h5V9',pulse:'M2 12h4l3-8 5 16 3-8h5',bell:'M5 17h14l-2-4V8a5 5 0 0 0-10 0v5z M10 21h4',pause:'M8 5v14 M16 5v14',play:'m7 4 14 8-14 8z',expand:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',note:'M4 3h16v18H4z M8 8h8 M8 12h8 M8 16h5',close:'M6 6l12 12 M18 6 6 18',star:'m12 3 3 6 6 1-4.5 4.5 1 6.5L12 18l-5.5 3 1-6.5L3 10l6-1z',search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',terminal:'m6 8 4 4-4 4 M13 16h5 M3 4h18v16H3z',network:'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',download:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',copy:'M8 8h13v13H8z M3 16V3h13',check:'m5 12 4 4 10-10'});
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
const savePrefs=()=>{try{localStorage.setItem('idrac.preferences.v02',JSON.stringify({...prefs,accent,motion,favorites:[...favorites],appearance,layout,limits,notes}));}catch{toast('Browser-Speicher nicht verfügbar. Einstellungen bleiben nur bis zum Schließen erhalten.',true);}};
let accent=['mint','ice','amber'].includes(prefs.accent)?prefs.accent:'ice',motion=prefs.motion==='quiet'?'quiet':'ambient';
document.documentElement.dataset.accent=accent;document.documentElement.dataset.motion=motion;
let energyReport=null,energyError='',energyBusy=false,energyRange='month',energyMetric='kwh',energyPriceDraft=null,energyFrom='',energyTo='',energyRows=31,energyRequest=0,energyHover=0;
let layout=prefs.layout==='list'?'list':'grid',limits=preferences(prefs.limits),notes={};
for(const [k,v] of Object.entries(prefs.notes||{}).slice(0,300))if(/^[A-Za-z0-9._-]+\/(qemu|lxc)\/\d+$/.test(k)&&typeof v?.text==='string')notes[k]={text:v.text.slice(0,4000),updated:typeof v.updated==='string'?v.updated:''};
let preferenceDrafts={},noteDrafts={},monitorRange='all',sensorFilter='all',sensorSearch='',paused=false,ready=false,booting=false,changeEvents=[],commandIndex=0,commandEntries=[];
let search='',sort='name',selected=null,guestData=null,guestError='',detailTab='summary',guestLoading=false,guestRequest=0;
const guestKey=g=>`${g.node}/${g.type}/${g.vmid}`;
let statusPromise=null,statusError='',auditPromise=null,auditLoaded=false,auditError='',activeRouteKey=null,routeSequence=0;
const statusResource=createResource(async()=>validateStatus(await api('/api/status')),{ttl:()=>config?.poll*1000||15000});
let config=null,data=null,tab='home',filter='all',fetching=false,requestFailed=false,confirmation=null,executing=false,actionPending=false,task=null,taskTimer=null,auditRows=[],toastTimer,confirmTimer;
const pages={home:['Dein Kontrollraum.','Ein klarer Einstieg. Alle Funktionen an ihrem Platz.','Home'],energy:['Dein Server. Deine Energie.','Automatisch erfasst. Dauerhaft gespeichert. Übersichtlich berechnet.','Energie'],monitor:['Mehr als ein Moment.','Ressourcen, Energie und Hinweise. Alles an einem Ort.','Monitor'],overview:['Alles im Blick.','Hardware und virtuelle Maschinen, an einem Ort.','Übersicht'],hardware:['Nah an der Hardware.','Power, Sensoren und Systemereignisse über iDRAC7.','Hardware & iDRAC'],proxmox:['Deine Dienste.','Virtuelle Maschinen und Container. Mit einem Klick im Detail.','Dienste'],activity:['Jede Aktion nachvollziehbar.','Lokales Aktionsprotokoll und iDRAC-Systemereignisse.','Aktivitäten'],settings:['Verbunden. Und geschützt.','Deine Verbindungen und serverseitigen Schutzmechanismen.','Einstellungen']};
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
  const power=idrac()?.power, enabled=config?.actions&&!actionPending&&!requestFailed&&!paused&&!statusStale();
  return `<button class="button" data-power="on" ${!enabled||power==='on'?'disabled':''}>${icon('power')}Einschalten</button><button class="button secondary" data-power="soft" ${!enabled||power!=='on'?'disabled':''}>${icon('power')}Herunterfahren</button>`;
}
function hero(){
  const state=idrac()?.power, on=state==='on', unknown=!['on','off'].includes(state);
  return `<article class="hero"><div><div class="badges">${tag(unknown?'Status unbekannt':on?'● Server eingeschaltet':'○ Server ausgeschaltet',unknown?'warn':on?'good':'')} ${tag('iDRAC7')}</div><div class="hero-label">DELL POWEREDGE</div><h2>R720</h2><div class="hero-sub">${esc(config.idracHost)} <span>•</span> Management-LAN</div><div class="hero-buttons">${powerButtons()}</div>${!config.actions?'<p class="metric-note">Lesemodus · Steuerung in .env freigeben</p>':''}</div><div class="rack-wrap"><div class="rack ${on?'':'off'}" aria-label="Illustration des Dell Rackservers"><div class="rack-ear">●</div><div class="rack-face"><div class="rack-label">POWEREDGE R720</div><div class="drive-bays">${'<div class="drive"></div>'.repeat(8)}</div><div class="rack-power">⏻</div></div><div class="rack-ear">●</div></div><div class="rack-caption">2U / RACK SERVER / IDRAC7</div></div></article>`;
}
function metrics(){
  const sensors=idrac()?.sensors||[],inlet=sensors.find(s=>/inlet/i.test(s.name)&&s.unit==='degrees C'), watts=sensors.find(s=>s.name===data.history.at(-1)?.powerSensor),nodes=pve()?.nodes||[], cpuNodes=nodes.filter(n=>Number.isFinite(n.cpu)&&n.maxcpu>0), cores=cpuNodes.reduce((s,n)=>s+n.maxcpu,0),cpu=cores?cpuNodes.reduce((s,n)=>s+n.cpu*n.maxcpu,0)/cores:null,mem=nodes.reduce((s,n)=>s+(n.mem||0),0),maxmem=nodes.reduce((s,n)=>s+(n.maxmem||0),0);
  return `<div class="metrics">${metric('Leistungsaufnahme',fmt(watts?.value),'W',watts?'Aktueller IPMI-Sensor':data.history.at(-1)?.powerNotice||'Sensor nicht verfügbar','bolt','mint')}${metric('Einlasstemperatur',fmt(inlet?.value),'°C',inlet?inlet.name:'Sensor nicht verfügbar','temp')}${metric('CPU-Auslastung',cpu===null?'—':fmt(cpu*100),'%',cores?`${cores} logische Kerne · Proxmox`:'Proxmox nicht verfügbar','cpu','blue')}${metric('Arbeitsspeicher',maxmem?fmt(mem/1024**3):'—','GB',maxmem?`von ${bytes(maxmem)} · Proxmox`:'Proxmox nicht verfügbar','memory')}</div>`;
}
function connections(){return `<article class="panel"><div class="panel-head"><div><h2>Verbindungen</h2><p>Direkt im Management-Netz</p></div>${icon('shield')}</div>${[['iDRAC7',config.idracHost,data?.idrac,'server'],['Proxmox VE',config.pveURL,data?.proxmox,'layers']].map(([name,host,service,ico])=>`<div class="connection"><div class="connection-icon">${icon(ico)}</div><div class="connection-body"><h3>${name}</h3><p>${esc(host)}</p></div>${tag(service?.ok?'Verbunden':'Nicht erreichbar',service?.ok?'good':'bad')}</div>`).join('')}<div class="list-row"><span>Browser → Backend</span><span>${requestFailed?'Unterbrochen':'Verbunden'}</span></div><div class="list-row"><span>Abfrageintervall</span><span>${config.poll} Sekunden</span></div></article>`;}
function chart(){return `<article class="panel"><div class="panel-head"><div><h2>CPU im Verlauf</h2><p>Live seit dem Start dieses Backends · max. 240 Messpunkte</p></div><span class="legend">Proxmox CPU</span></div><div class="chart-wrap"><canvas id="cpu-chart" role="img" aria-label="CPU-Auslastung im Zeitverlauf"></canvas></div><div class="chart-caption"><span id="chart-start">Warte auf Messwerte</span><span>Jetzt · 0–100 %</span></div></article>`;}

function consoleURL(g){const url=new URL(config.pveURL+'/');url.search=new URLSearchParams({console:g.type==='qemu'?'kvm':'lxc',novnc:'1',vmid:String(g.vmid),node:g.node,resize:'scale',vmname:g.name||guestData?.status?.name||''});return url.href;}
function managementURL(g){return config.pveURL+'/#v1:0:='+g.type+'%2F'+g.vmid;}
function serviceLinks(g){return (config.services||[]).filter(s=>s.vmid===g.vmid&&(!s.node||s.node===g.node)&&(!s.type||s.type===g.type));}
function guestActions(g){const running=g.status==='running';return ['start','shutdown','reboot'].map(a=>`<button class="button small ${a==='start'?'':'secondary'}" data-guest="${esc(JSON.stringify({kind:'guest',node:g.node,type:g.type,vmid:g.vmid,action:a}))}" ${!config.pveActions||actionPending||requestFailed||paused||statusStale()||g.template||g.lock||(a==='start'?g.status!=='stopped':!running)?'disabled':''}>${{start:'Starten',shutdown:'Herunterfahren',reboot:'Neustarten'}[a]}</button>`).join('');}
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
 return `<article class="panel spaced guest-panel"><div class="panel-head"><div><h2>${overview&&favorites.size?'Deine Favoriten':'Virtuelle Maschinen & Container'}</h2><p>${guests.filter(g=>g.status==='running').length} aktiv · ${guests.length} gesamt</p></div>${overview?'<button class="link-button" data-tab="proxmox">Alle Dienste →</button>':tag(config.pveActions?'Steuerung aktiv':'Lesemodus',config.pveActions?'good':'')}</div>${!overview?`<div class="service-toolbar"><div class="search-box">${icon('search')}<input id="guest-search" placeholder="Name, ID oder Node suchen" aria-label="Dienste durchsuchen" value="${esc(search)}"></div><select id="guest-sort" aria-label="Dienste sortieren">${[['name','Name'],['cpu','CPU-Auslastung'],['memory','RAM-Nutzung']].map(([v,t])=>`<option value="${v}" ${sort===v?'selected':''}>${t}</option>`).join('')}</select><div class="view-switch" aria-label="Dienste-Darstellung"><button class="icon-button ${layout==='grid'?'selected':''}" data-layout="grid" aria-label="Kachelansicht" aria-pressed="${layout==='grid'}">${icon('grid')}</button><button class="icon-button ${layout==='list'?'selected':''}" data-layout="list" aria-label="Listenansicht" aria-pressed="${layout==='list'}">${icon('list')}</button></div></div><div class="filter-bar" aria-label="Gäste filtern">${[['all','Alle'],['favorites','Favoriten'],['qemu','VMs'],['lxc','Container'],['running','Aktiv'],['stopped','Gestoppt']].map(([f,label])=>`<button class="filter ${filter===f?'active':''}" data-filter="${f}" aria-pressed="${filter===f}">${label}</button>`).join('')}<span class="result-count">${shown.length} ${shown.length===1?'Ergebnis':'Ergebnisse'}</span></div>`:''}${shown.length?`<div class="guest-grid ${!overview&&layout==='list'?'guest-list':''}">${shown.map(g=>guestCard(g,!overview)).join('')}</div>`:empty(pve()?'Keine passenden Dienste':'Proxmox nicht verfügbar',pve()?guests.length?'Suche oder Filter ändern.':'Token-Rechte für Benutzer und Token prüfen: PVEAuditor auf / mit Vererbung.':data?.proxmox.error||'Verbindung wird geprüft.')}</article>`;
}
function sensorsPanel(){
 const sensors=idrac()?.sensors||[],shown=sensors.filter(s=>s.name.toLowerCase().includes(sensorSearch.toLowerCase())&&(sensorFilter==='all'||sensorFilter==='warning'&&!['ok','ns','na','n/a',''].includes(s.status)||sensorFilter==='temperature'&&s.unit==='degrees C'||sensorFilter==='fans'&&s.unit==='RPM'||sensorFilter==='power'&&s.unit==='Watts'));
 return `<article class="panel spaced"><div class="panel-head"><div><h2>Hardware-Sensoren</h2><p>Live von iDRAC · ${shown.length} von ${sensors.length} Sensoren</p></div><button class="button small secondary" data-tool="export-sensors">${icon('download')}CSV</button></div><div class="service-toolbar"><div class="search-box">${icon('search')}<input id="sensor-search" value="${esc(sensorSearch)}" placeholder="Sensor suchen …" aria-label="Hardware-Sensoren suchen"></div></div><div class="filter-bar">${[['all','Alle'],['warning','Warnungen'],['temperature','Temperatur'],['fans','Lüfter'],['power','Leistung']].map(([v,t])=>`<button class="filter ${sensorFilter===v?'active':''}" data-sensor-filter="${v}" aria-pressed="${sensorFilter===v}">${t}</button>`).join('')}</div>${shown.length?`<div class="table-wrap"><table><thead><tr><th>SENSOR</th><th>MESSWERT</th><th>STATUS</th></tr></thead><tbody>${shown.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.reading)} <span class="muted">${esc(s.unit)}</span></td><td>${tag(s.status||'n/a',s.status==='ok'?'good':['ns','na','n/a'].includes(s.status)?'':'bad')}</td></tr>`).join('')}</tbody></table></div>`:empty(sensors.length?'Kein Treffer':'Keine Sensordaten',sensors.length?'Suche oder Filter ändern.':data?.idrac.error||'Sensoren momentan nicht verfügbar.')}</article>`;
}
function eventsPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Systemereignisse</h2><p>Die letzten 20 Einträge im iDRAC System Event Log</p></div>${icon('clock')}</div>${idrac()?.events.length?idrac().events.map(line=>`<div class="event-line">${esc(line)}</div>`).join(''):empty('Keine Systemereignisse',data?.idrac.error||'Keine Einträge verfügbar.')}</article>`;}
function nodesPanel(){const pv=pve();return `<article class="panel spaced"><div class="panel-head"><div><h2>Proxmox Nodes</h2><p>Host-Status und Ressourcen</p></div><a class="button small secondary" href="${esc(config.pveURL)}" target="_blank" rel="noopener noreferrer">Web-Konsole ${icon('external')}</a></div>${pv?.nodes.length?pv.nodes.map(n=>{const d=pv.nodeDetails.find(x=>x.node===n.node);return `<div class="connection"><div class="connection-icon">${icon('server')}</div><div class="connection-body"><h3>${esc(n.node)}</h3><p>${esc(d?.pveversion||'Proxmox VE')} · Uptime ${uptime(n.uptime)}</p></div>${tag(n.status,n.status==='online'?'good':'bad')}</div><div class="list-row"><span>CPU / RAM</span><span>${percent(n.cpu)} / ${bytes(n.mem)} von ${bytes(n.maxmem)}</span></div><div class="list-row"><span>Load Average</span><span>${esc(d?.loadavg?.join(' / ')||'—')}</span></div>${d?.error?`<p class="status-error">${esc(d.error)}</p>`:''}`;}).join(''):empty('Node nicht verfügbar',data?.proxmox.error||'Token-Berechtigungen prüfen.')}</article>`;}
function storagePanel(){const storage=pve()?.storage||[];return `<article class="panel spaced"><div class="panel-head"><div><h2>Storage</h2><p>Sichtbar mit den Rechten deines Tokens</p></div>${icon('memory')}</div>${storage.length?storage.map(s=>`<div class="list-row"><span>${esc(s.storage)} <small>· ${esc(s.node)}</small></span><span>${bytes(s.disk)} / ${bytes(s.maxdisk)}</span></div><progress value="${s.maxdisk?Math.min(1,Math.max(0,s.disk/s.maxdisk||0)):0}" max="1" aria-label="${esc(s.storage)} Auslastung"></progress>`).join(''):empty('Kein Storage sichtbar','Datastore.Audit und Token-ACLs prüfen.')}</article>`;}
function auditPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Aktionsprotokoll</h2><p>Letzte 40 Einträge · lokal auf deinem Mac</p></div><button id="load-audit" class="link-button">Neu laden ↻</button></div>${auditRows.length?`<div class="table-wrap"><table><thead><tr><th>ZEIT</th><th>AKTION / ZIEL</th><th>ERGEBNIS</th></tr></thead><tbody>${auditRows.map(a=>`<tr><td>${esc(new Date(a.time).toLocaleString('de-DE'))}<br><small class="muted">${esc(a.ip)}</small></td><td>${esc(a.target.action)} · ${a.target.kind==='idrac'?'R720':`${esc(a.target.type)} ${esc(a.target.vmid)} / ${esc(a.target.node)}`}${a.demo?' · DEMO':''}</td><td>${tag({'requested':'Angefordert','accepted':'Angenommen','failed-or-unknown':'Fehler / unklar'}[a.result]||a.result,a.result==='accepted'?'good':a.result==='requested'?'':'bad')}</td></tr>`).join('')}</tbody></table></div>`:empty('Noch keine Aktionen','Bestätigte Aktionen erscheinen hier. „Angenommen“ bedeutet noch nicht abgeschlossen.')}</article>`;}
function settingsPanel(){return designPanel()+preferencesPanel()+`<article class="panel spaced appearance-panel"><div><div class="eyebrow">DEINE OBERFLÄCHE</div><h2>Liquid Glass</h2><p id="appearance-note" class="settings-note">Dunkle Glasflächen mit feinen Lichtkanten. Systemeinstellungen für reduzierte Transparenz und Bewegung werden berücksichtigt.</p></div><label class="appearance-control">Darstellung<select id="appearance-select" aria-label="Darstellung wählen" aria-describedby="appearance-note"><option value="glass" ${appearance==='glass'?'selected':''}>Liquid Glass</option><option value="solid" ${appearance==='solid'?'selected':''}>Weniger Transparenz</option></select></label></article><div class="split-panel spaced"><article class="panel"><h2 class="settings-title">iDRAC7 / IPMI</h2><div class="list-row"><span>Ziel</span><span>${esc(config.idracHost)}</span></div><div class="list-row"><span>Protokoll</span><span>IPMI v2 · lanplus</span></div><div class="list-row"><span>Power-Aktionen</span>${tag(config.actions?'Freigegeben':'Gesperrt',config.actions?'good':'')}</div><div class="list-row"><span>Harte Power-Aktionen</span>${tag(config.hardPower?'Freigegeben':'Gesperrt',config.hardPower?'warn':'good')}</div><p class="settings-note">Passwort und ipmitool-Pfad werden ausschließlich auf dem Mac konfiguriert. Änderungen an .env benötigen einen Neustart.</p><a class="button secondary small" href="https://${esc(config.idracHost)}" target="_blank" rel="noopener noreferrer">iDRAC-Konsole öffnen ${icon('external')}</a></article><article class="panel"><h2 class="settings-title">Proxmox VE / API</h2><div class="list-row"><span>Ziel</span><span>${esc(config.pveURL)}</span></div><div class="list-row"><span>Authentifizierung</span><span>Serverseitiger API-Token</span></div><div class="list-row"><span>Gast-Aktionen</span>${tag(config.pveActions?'Freigegeben':'Gesperrt',config.pveActions?'good':'')}</div><div class="list-row"><span>TLS-Zertifikat</span>${tag(config.insecureTLS?'Prüfung deaktiviert':'Prüfung aktiv',config.insecureTLS?'warn':'good')}</div><p class="settings-note">Token-ACLs begrenzen die sichtbaren Ressourcen und erlaubten Aktionen. Empfohlen: eigene Service-Identität mit minimalen Rechten und verifiziertem CA-Zertifikat.</p></article></div><article class="panel"><h2 class="settings-title">Dein privater Kontrollraum</h2><p class="settings-note">Kein zusätzlicher UI-Login. Jeder zugelassene Teilnehmer im Management-LAN/VPN kann dieses Dashboard bedienen. Netzwerkzugriff deshalb auf vertrauenswürdige Geräte begrenzen. Keine Portfreigabe ins Internet.</p><div class="list-row"><span>Zugangsdaten</span><span>Serverseitig in .env / Secret-Dateien</span></div><div class="list-row"><span>Schutz vor Fremdseiten</span><span>Host, Origin, CSRF-Token</span></div><div class="list-row"><span>Aktionen</span><span>Einmalige Bestätigung + 10 s Sperre</span></div><div class="list-row"><span>Abfrageintervall</span><span>${config.poll} Sekunden</span></div><p class="settings-note">Auf iPhone und iPad: die freigegebene IP deines Mac mini mit Port 3100 öffnen. Konfigurationsbeispiele und TLS-/VPN-Hinweise stehen in README.md.</p><a class="button secondary" href="/api/diagnostics" download>Diagnose herunterladen ${icon('download')}</a><p class="metric-note">Enthält Statuswerte und lokale Netzwerkdaten, keine Zugangsdaten.</p></article><article class="panel spaced"><h2>Als Web-App verwenden</h2><p class="settings-note">Auf iPhone/iPad: Safari → Teilen → Zum Home-Bildschirm. Auf unterstützten Desktop-Browsern kannst du die App über das Browsermenü installieren. Für die automatisch angebotene Installation ist HTTPS oder localhost erforderlich. Der Mac mini und die Netzwerkverbindung bleiben erforderlich.</p><h3>Deine Service-Links</h3><p class="settings-note">Direktlinks zu Home Assistant, AdGuard und anderen Gast-Webdiensten erscheinen in deren Detailansicht. Hinterlege die tatsächlichen Adressen in services.json; eine Vorlage liegt im Projekt.</p></article>`;}
function taskPanel(){if(!task)return '';return `<div class="task-status" role="status"><button id="dismiss-task" class="button small secondary" ${task.status==='running'?'disabled':''}>Schließen</button><strong>Proxmox-Auftrag</strong><br>${esc(task.status==='running'?'Wird ausgeführt …':task.status==='error'?'Statusabfrage fehlgeschlagen; Proxmox-Aufgaben prüfen.':task.exitstatus==='OK'?'Erfolgreich abgeschlossen.':`Beendet: ${task.exitstatus||'Ergebnis unbekannt'}`)}<br><small>${esc(task.upid)}</small></div>`;}

function healthPanel(){
 const sensors=idrac()?.sensors||[],bad=sensors.filter(s=>!['ok','ns','na','n/a',''].includes(s.status));
 return `<article class="panel spaced health-panel"><div class="health-icon ${bad.length?'amber':''}">${icon('shield')}</div><div><h3>${!idrac()?'Hardware-Status unbekannt':bad.length?`${bad.length} Sensorwarnung${bad.length===1?'':'en'}`:'Hardware im Blick'}</h3><p>${!idrac()?'iDRAC-Verbindung prüfen.':bad.length?bad.map(s=>s.name+': '+s.status).map(esc).join(' · '):`${sensors.filter(s=>s.status==='ok').length} Sensoren melden OK · diskrete Werte in der Hardwareansicht prüfen.`}</p></div><button class="button small secondary" data-tab="hardware">Hardware ${icon('arrow')}</button></article>`;
}
function restoreFocus(id,start,end){if(id&&$(id)){const el=$(id);el.focus({preventScroll:true});if(typeof el.setSelectionRange==='function'&&start!==null)el.setSelectionRange(start,end);}}
function render(){
  if(!config)return;
  document.querySelector('.page-heading').hidden=tab==='home';
  const focused=document.activeElement,focusID=focused?.id,start=focused?.selectionStart,end=focused?.selectionEnd;
  const [title,desc,name]=pages[tab];$('page-title').textContent=title;$('page-description').textContent=desc;$('breadcrumb').textContent=name;
  document.querySelectorAll('.nav-item').forEach(b=>{const active=b.dataset.group===routeGroups[tab];b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  sectionTabs();
  const warnings=[];
  if(needsStatus(tab)&&data){
   if(requestFailed)warnings.push('Verbindung unterbrochen. Letzte Werte sind veraltet; Steuerung gesperrt.');
   else if(statusStale())warnings.push('Letzte Messwerte werden angezeigt. Die Steuerung wartet auf aktuelle Daten.');
   if(!data.idrac.ok)warnings.push(data.idrac.error);
   if(!data.proxmox.ok)warnings.push(data.proxmox.error);
   if(idrac()?.warnings.length)warnings.push(...idrac().warnings);
  }
  if(config.insecureTLS&&tab==='settings')warnings.push('Proxmox: TLS-Zertifikatsprüfung deaktiviert. CA-Datei empfohlen.');
  $('connection-banner').hidden=!warnings.length;$('connection-banner').textContent=warnings.join(' · ');
  const stamp=tab==='energy'?energyReport?.lastAt:needsStatus(tab)?data?.timestamp:null;
  $('updated-text').textContent=stamp?(requestFailed&&needsStatus(tab)?'Letzter Stand · ':'Aktualisiert ')+time(stamp):tab==='home'?'Bereit für dich':tab==='settings'?'Lokale Konfiguration':statusError?'Verbindung prüfen':'Daten in dieser Kategorie';
  $('live-dot').classList.toggle('stale',needsStatus(tab)&&(!data||requestFailed||statusStale()));
  $('refresh').hidden=['home','settings'].includes(tab);
  renderTools();updateAlertCount();
  const pendingStatus=needsStatus(tab)&&!data;
  if(tab==='home')$('view').innerHTML=homeMenu();
  if(pendingStatus&&tab!=='activity')$('view').innerHTML=categoryLoading();
  if(tab==='energy')$('view').innerHTML=energyHTML(energyReport,{icon,range:energyRange,metric:energyMetric,priceDraft:energyPriceDraft,from:energyFrom,to:energyTo,busy:energyBusy,error:energyError,rows:energyRows});
  if(tab==='monitor'&&!pendingStatus)$('view').innerHTML=monitorPanel();
  if(tab==='overview'&&!pendingStatus)$('view').innerHTML=hero()+energyTeaser()+metrics()+`<div class="grid-two">${chart()}${connections()}</div>`+healthPanel()+guestsPanel(true);
  if(tab==='hardware'&&!pendingStatus)$('view').innerHTML=hero()+`<div class="split-panel spaced"><article class="panel"><h2>Power-Steuerung</h2><p class="settings-note">„Herunterfahren“ sendet ein ACPI-Soft-Shutdown. Das Betriebssystem muss darauf reagieren. Ob alle Gäste sauber stoppen, hängt von Proxmox und der Gastkonfiguration ab.</p><div class="notice">Kein automatischer Fallback auf hartes Ausschalten. Bei fehlender Reaktion zuerst Betriebssystem und Gäste prüfen.</div><div class="hero-buttons">${['reset','cycle','off'].map(a=>`<button class="button danger small" data-power="${a}" ${!config.actions||!config.hardPower||actionPending||requestFailed||paused||statusStale()?'disabled':''}>${{reset:'Hard Reset',cycle:'Power Cycle',off:'Hart ausschalten'}[a]}</button>`).join('')}</div><p class="metric-note">Separates Opt-in: ALLOW_HARD_POWER=true</p></article><article class="panel"><h2>Controller-Informationen</h2><p class="settings-note">Management-Controller des PowerEdge R720</p><pre class="code">${esc(idrac()?.details||'Noch keine Controller-Daten verfügbar.')}</pre></article></div>`+sensorsPanel()+eventsPanel();
  if(tab==='proxmox'&&!pendingStatus)$('view').innerHTML=taskPanel()+guestsPanel()+metrics()+`<div class="split-panel">${nodesPanel()}${storagePanel()}</div>`;
  if(tab==='activity')$('view').innerHTML=taskPanel()+changesPanel()+(auditLoaded?auditPanel():`<article class="panel spaced"><h2>Aktionsprotokoll</h2><p class="settings-note">${auditError?esc(auditError):'Protokoll wird geladen …'}</p><button class="button secondary small" id="load-audit">Neu laden</button></article>`)+(data?eventsPanel():categoryLoading('Systemereignisse'));
  if(tab==='settings')$('view').innerHTML=settingsPanel();
  if(tab==='overview'&&data)requestAnimationFrame(drawChart);
  if(tab==='monitor')requestAnimationFrame(drawMonitorCharts);
  if(tab==='energy')requestAnimationFrame(drawEnergyChart);
  if($('alerts-dialog').open)renderAlerts();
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
  const first=samples[0].time,last=samples.at(-1).time,x=i=>first===last?right:left+(samples[i].time-first)/(last-first)*(right-left),y=v=>bottom-Math.min(1,Math.max(0,v))*(bottom-top);
  // Null readings form gaps; do not imply successful monitoring while offline.
  ctx.strokeStyle='#ededed';ctx.lineWidth=2;ctx.beginPath();let started=false,previousTime=null;
  samples.forEach((s,i)=>{if(!Number.isFinite(s.cpu)){started=false;previousTime=null;return;}if(previousTime!==null&&s.time-previousTime>config.poll*2500)started=false;previousTime=s.time;if(started)ctx.lineTo(x(i),y(s.cpu));else ctx.moveTo(x(i),y(s.cpu));started=true;});ctx.stroke();
  samples.forEach((s,i)=>{if(Number.isFinite(s.cpu)){ctx.beginPath();ctx.arc(x(i),y(s.cpu),samples.length===1?3:1.8,0,Math.PI*2);ctx.fillStyle='#ededed';ctx.fill();}});
  $('chart-start').textContent=samples.length===1?'Erster Messpunkt · Verlauf entsteht automatisch':time(samples[0].time);
}
async function refresh(force=true){
 if(!config)return;
 if(statusPromise)return statusPromise;
 fetching=true;$('refresh').disabled=true;$('refresh').classList.add('spin');render();
 statusPromise=(async()=>{
  try{const next=await statusResource.load({force});trackChanges(data,next);data=next;requestFailed=false;statusError='';render();if(selected)loadGuest(false);if($('search-dialog').open)renderCommands();return next;}
  catch(err){requestFailed=true;statusError=err.message;render();if(selected)renderGuest();if($('alerts-dialog').open)renderAlerts();if($('search-dialog').open)renderCommands();return null;}
  finally{fetching=false;statusPromise=null;$('refresh').disabled=false;$('refresh').classList.remove('spin');if(!data&&needsStatus(tab))render();}
 })();return statusPromise;
}
async function loadAudit(){
 if(auditPromise)return auditPromise;
 auditPromise=(async()=>{try{auditRows=await api('/api/audit');auditLoaded=true;auditError='';}catch(err){auditError=err.message;}finally{auditPromise=null;if(tab==='activity')render();}})();return auditPromise;
}
async function openConfirm(target){
  if(actionPending||!ready)return;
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
$('refresh').addEventListener('click',()=>config?refreshCurrent():initialize());
window.addEventListener('resize',()=>{drawChart();drawMonitorCharts();drawEnergyChart();if(selected)drawGuestCharts();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ready&&!paused)refreshCurrent(false);});

function navigate(next){
 if(!pages[next])return;
 if(location.hash==='#'+next)applyRoute(true);else{location.hash=next;applyRoute();}
}
function applyRoute(force=false){
 const key=location.hash||'#home';if(key===activeRouteKey&&!force)return;
 activeRouteKey=key;const sequence=++routeSequence,route=resolveRoute(key);tab=route.tab;
 if(!route.guest&&$('guest-dialog').open)$('guest-dialog').close();
 window.scrollTo(0,0);render();
 if(needsStatus(tab))refresh(false).then(()=>{
  if(sequence!==routeSequence||!route.guest)return;
  const g=pve()?.guests.find(g=>guestKey(g)===guestKey(route.guest));
  if(g)openGuest(guestKey(g),false);else if(data)toast('Gast nicht gefunden oder mit diesen Rechten nicht sichtbar.',true);
 });
 if(tab==='energy')loadEnergy();
 if(tab==='activity')loadAudit();
}
window.addEventListener('hashchange',()=>{if(ready&&config)applyRoute();});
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
 return `<section class="detail-section"><div class="panel-head"><h3>Netzwerk</h3>${icon('network')}</div>${interfaces.length?interfaces.map(n=>`<div class="network-row"><strong>${esc(n.name)}</strong><span>${esc(n.mac)}</span>${n.addresses.map(a=>`<code>${esc(a.address)}/${esc(a.prefix)}</code><button class="copy-ip icon-button" data-copy="${esc(a.address)}" aria-label="Adresse ${esc(a.address)} kopieren">${icon('copy')}</button>`).join('')}</div>`).join(''):network.length?network.map(n=>`<div class="network-row"><strong>${esc(n.name||n.device)} <small>${esc(n.bridge||'')}</small></strong><span>${esc(n.hwaddr||'')}</span>${n.ip?`<code>${esc(n.ip)}</code>`:'<span>IP nicht gemeldet</span>'}${n.ip6?`<code>${esc(n.ip6)}</code>`:''}</div>`).join(''):empty('Keine Netzwerkdaten','Für VM-Adressen den QEMU Guest Agent aktivieren und VM.GuestAgent.Audit für Benutzer und Token freigeben.')}<p class="metric-note">VM-IP-Adressen aus dem Guest Agent; Container-Adressen aus der Konfiguration. DHCP-Adressen können fehlen.</p></section>`;
}
function renderGuest(){
 if(!selected)return;
 if(document.activeElement?.id==='guest-note'&&detailTab==='notes')return;
 const summary=selectedSummary(),d=guestData,g={...summary,...selected,...(d?.status||{})};
 const favorite=favorites.has(guestKey(selected));
 $('guest-title').textContent=g.name||`Gast ${selected.vmid}`;$('guest-type').textContent=selected.type==='qemu'?'VIRTUELLE MASCHINE':'LINUX CONTAINER';$('guest-subtitle').textContent=`${selected.vmid} · ${selected.node}${d?' · Aktualisiert '+time(d.timestamp):''}`;
 document.querySelectorAll('[data-detail]').forEach(b=>{b.classList.toggle('active',b.dataset.detail===detailTab);b.setAttribute('aria-pressed',b.dataset.detail===detailTab);});
 const status=d?.status?.status||summary?.status||'unknown', disabled=guestError||requestFailed;
 const header=`<div class="detail-statusbar">${tag(status==='running'?'Läuft':status==='stopped'?'Gestoppt':status,status==='running'?'good':'')}${g.template?tag('Vorlage'):''}${g.lock?tag('Gesperrt','warn'):''}<button class="button small secondary" data-favorite="${esc(guestKey(selected))}">${icon('star')}${favorite?'Favorit':'Merken'}</button><button id="refresh-guest" class="icon-button" aria-label="Gast-Details aktualisieren" ${guestLoading?'disabled':''}>${icon('refresh')}</button></div>`;
 let body='';
 if(detailTab==='notes')body=notesPanel(selected);
 else if(!d&&guestLoading)body='<div class="skeleton detail-skeleton"></div><p class="muted">Gast-Details werden geladen …</p>';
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
 if(booting)return;booting=true;ready=false;clearInterval(pollTimer);
 $('app-shell').hidden=true;$('app-shell').inert=true;$('startup').hidden=false;$('startup').classList.remove('failed');$('startup').setAttribute('aria-busy','true');$('startup-error').hidden=true;$('startup-retry').hidden=true;
 const phases={connect:'Dein Workspace wird verbunden …',interface:'Die Oberfläche wird vorbereitet …',ready:'Dein Workspace ist bereit.'};
 try{
  const initial=await loadInitialState({bootstrap:()=>api('/api/bootstrap'),assets:async()=>{await document.fonts.ready;const image=new Image();image.src='/favicon.svg';await image.decode();},phase:key=>{$('startup-message').textContent=phases[key];document.querySelectorAll('.startup-steps span').forEach(el=>el.classList.toggle('active',el.id==='boot-'+key));}});
  config=initial.config;$('demo-banner').hidden=!config.demo;$('mode').textContent=config.demo?'DEMO':'LAN / VPN';
  tab=resolveRoute(location.hash).tab;render();$('app-shell').classList.add('preparing');$('app-shell').hidden=false;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  ready=true;$('app-shell').classList.remove('preparing');$('app-shell').inert=false;$('startup').hidden=true;$('startup').setAttribute('aria-busy','false');
  applyRoute(true);
  pollTimer=setInterval(()=>{if(!document.hidden&&ready&&!paused)refreshCurrent(false);},config.poll*1000);
 }catch(err){$('app-shell').hidden=true;$('startup').classList.add('failed');$('startup').setAttribute('aria-busy','false');$('startup-message').textContent='Dein Workspace konnte nicht starten.';$('startup-error').textContent=err.message;$('startup-error').hidden=false;$('startup-retry').hidden=false;}
 finally{booting=false;}
}
$('startup-retry').addEventListener('click',initialize);

function activeAlerts(){if(!data)return [];return currentAlerts(data,limits,{stale:requestFailed,paused});}
function updateAlertCount(){const alerts=activeAlerts(),count=$('alert-count');count.textContent=alerts.length>9?'9+':alerts.length;count.hidden=!alerts.length;$('open-alerts').setAttribute('aria-label',data?`Hinweiszentrum öffnen · ${alerts.length} ${alerts.length===1?'Hinweis':'Hinweise'}`:'Hinweiszentrum öffnen · Status bei Bedarf laden');}
function renderTools(){
 $('workspace-tools').hidden=['home','settings'].includes(tab);
 if(['home','settings'].includes(tab))return;
 const running=(pve()?.guests||[]).filter(g=>g.status==='running').length,partial=!!data&&(!data.idrac.ok||!data.proxmox.ok);
 const energyView=tab==='energy',label=paused?'Abfrage pausiert':energyView?(energyError?'Energieverbindung prüfen':energyReport?'Energiejournal':'Journal wird geladen'):!data?'Dein Bereich':requestFailed?'Verbindung unterbrochen':partial?'Teilweise verbunden':'Live verbunden';
 const note=energyView?'Aufzeichnung auf dem Mac':data?running+' Dienste aktiv':'Daten in dieser Kategorie';
 $('workspace-tools').innerHTML=`<div class="workspace-pulse"><span class="live-dot ${paused||requestFailed||partial?'stale':''}"></span><span>${label}</span><span class="tool-divider"></span><span>${note}</span></div><div class="tool-actions"><button class="tool-button ${paused?'is-paused':''}" data-tool="pause" aria-label="Automatische Abfrage ${paused?'fortsetzen':'pausieren'}" aria-pressed="${paused}">${icon(paused?'play':'pause')}<span>${paused?'Fortsetzen':'Live'}</span></button><button class="tool-button" data-tool="export-history" aria-label="Messverlauf als CSV exportieren">${icon('download')}<span>Export</span></button><button class="tool-button fullscreen-control" data-tool="fullscreen" aria-label="Vollbild umschalten">${icon('expand')}</button></div>`;
}
function rangeSamples(){const history=data?.history||[];if(monitorRange==='all'||!history.length)return history;return history.filter(s=>s.time>=history.at(-1).time-Number(monitorRange)*60000);}
function monitorChart(key,title,description,value,unit,ico){return `<article class="panel monitor-chart"><div class="panel-head"><div><h2>${title}</h2><p>${description}</p></div>${icon(ico)}</div><div class="monitor-value">${esc(value)} <small>${unit}</small></div><div class="chart-wrap"><canvas id="monitor-${key}" role="img" aria-label="${esc(title)} im Messverlauf"></canvas></div></article>`;}
function monitorPanel(){
 const samples=rangeSamples(),last=samples.at(-1)||{},summary=summarizeHistory(samples,config.poll),alerts=activeAlerts();
 return `<a class="live-room-entry compact" href="/live" target="_blank" rel="noopener noreferrer"><span class="live-room-mark">✳</span><span><small>OBSERVER / LIVE</small><strong>Auf deinem zweiten Monitor.</strong><em>Den Live-Raum öffnen</em></span><span class="live-room-arrow">↗</span></a><div class="monitor-heading"><div class="filter-bar" aria-label="Zeitraum wählen">${[['15','15 Minuten'],['60','1 Stunde'],['all','Alle Messpunkte']].map(([key,label])=>`<button class="filter ${monitorRange===key?'active':''}" data-range="${key}" aria-pressed="${monitorRange===key}">${label}</button>`).join('')}</div>${tag(samples.length+' Messpunkte')}</div><div class="monitor-grid">${monitorChart('cpu','Proxmox CPU','Gewichtet nach logischen Kernen',Number.isFinite(last.cpu)?fmt(last.cpu*100):'—','%','cpu')}${monitorChart('memory','Arbeitsspeicher','Belegter Anteil am Node-RAM',Number.isFinite(last.memory)?fmt(last.memory*100):'—','%','memory')}${monitorChart('power','Leistungsaufnahme','Aktueller IPMI-Leistungssensor',fmt(last.power),'W','bolt')}${monitorChart('temperature','Einlasstemperatur','Umgebungsluft am Server',fmt(last.temperature),'°C','temp')}</div><div class="split-panel spaced"><article class="panel energy-panel"><div class="panel-head"><div><div class="eyebrow">ENERGIE IM MESSZEITRAUM</div><h2>Ein Gefühl für den Verbrauch.</h2></div>${icon('bolt')}</div><div class="energy-main">${summary.kwh===null?'—':new Intl.NumberFormat('de-DE',{maximumFractionDigits:4}).format(summary.kwh)}<small> kWh erfasst</small></div>${detailList([['Abgedeckte Messzeit',summary.seconds?fmt(summary.seconds/60)+' Minuten':'Noch keine zusammenhängenden Messungen'],['Mittlere Leistung',summary.averagePower===null?'—':fmt(summary.averagePower)+' W'],['Live-Schätzung mit aktuellem Preis',summary.kwh===null||data.energy?.tariff==null?'—':new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:4}).format(summary.kwh*(data.energy?.tariff??0))],['Dein Strompreis',data.energy?.tariff==null?'Unter Energie festlegen':new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:4}).format(data.energy.tariff)+' €/kWh']])}<p class="metric-note">Näherung aus benachbarten Leistungsmessungen. Lücken werden ausgelassen. Kein Stromzähler und keine Tageshochrechnung.</p><button class="link-button" data-tab="energy">Zum automatischen Energiejournal →</button></article><article class="panel"><div class="panel-head"><div><h2>Aktuelle Hinweise</h2><p>${alerts.length?'Werte und Verbindungen, die Aufmerksamkeit brauchen.':'Keine aktuellen Schwellwert- oder Verbindungshinweise.'}</p></div>${tag(alerts.length,alerts.length?'warn':'good')}</div>${alerts.slice(0,4).map(alertRow).join('')||`<div class="all-clear">${icon('shield')}<h3>Alles ruhig.</h3><p>Die verfügbaren Messwerte liegen unter deinen Hinweisschwellen.</p></div>`}<button class="button small secondary" data-tool="alerts">Hinweiszentrum öffnen ${icon('arrow')}</button></article></div><article class="panel spaced"><div class="panel-head"><div><h2>Dein Messfenster</h2><p>Bis zu 240 Messpunkte im Backend-Speicher. Ein Neustart beginnt einen neuen Verlauf.</p></div><button class="button secondary small" data-tool="export-history">${icon('download')}CSV exportieren</button></div><div class="monitor-stats">${[['CPU-Spitze',summary.cpu.max===null?'—':fmt(summary.cpu.max*100)+' %'],['RAM-Spitze',summary.memory.max===null?'—':fmt(summary.memory.max*100)+' %'],['Leistungsspitze',summary.power.max===null?'—':fmt(summary.power.max)+' W'],['Höchste Einlasstemperatur',summary.temperature.max===null?'—':fmt(summary.temperature.max)+' °C']].map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div><p class="metric-note">Verlauf und Energie richten sich nach dem gewählten Zeitraum. Neue Messungen entstehen bei Anfragen, höchstens einmal je ${config.poll} Sekunden. Der kurze Live-Verlauf wird automatisch aktualisiert. Dauerhafte Verbrauchswerte findest du unter Energie. Fehlende Werte bleiben Lücken.</p></article>`;
}
function drawMonitorCharts(){
 if(tab!=='monitor'||!data)return;
 const samples=rangeSamples();
 for(const key of ['cpu','memory','power','temperature']){
  const canvas=$('monitor-'+key);if(!canvas)continue;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)continue;const dpr=window.devicePixelRatio||1;
  canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  const left=34,right=w-8,top=12,bottom=h-22,ratio=['cpu','memory'].includes(key),v=samples.map(p=>p[key]).filter(Number.isFinite),max=ratio?1:Math.max(1,...v)*1.15;
  ctx.strokeStyle='#ffffff12';ctx.fillStyle='#a4a4a4';ctx.font='10px -apple-system, sans-serif';
  [0,.5,1].forEach(t=>{const y=bottom-t*(bottom-top);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(fmt(t*max*(ratio?100:1)),0,y+3);});
  if(!v.length){ctx.fillText('Noch keine Messwerte',left+8,h/2);continue;}
  const first=samples[0].time,last=samples.at(-1).time,x=s=>first===last?right:left+(s.time-first)/(last-first)*(right-left),y=value=>bottom-Math.max(0,Math.min(value/max,1))*(bottom-top);
  ctx.strokeStyle=({cpu:'#ededed',memory:'#c4c4c4',power:'#dcdcdc',temperature:'#b8b8b8'})[key];ctx.lineWidth=2;ctx.lineJoin='round';ctx.beginPath();let gap=true,previous=null;
  samples.forEach(s=>{if(!Number.isFinite(s[key])){gap=true;previous=null;return;}if(previous&&s.time-previous.time>config.poll*2500)gap=true;if(gap)ctx.moveTo(x(s),y(s[key]));else ctx.lineTo(x(s),y(s[key]));gap=false;previous=s;});ctx.stroke();
  samples.forEach(s=>{if(Number.isFinite(s[key])){ctx.beginPath();ctx.arc(x(s),y(s[key]),2,0,Math.PI*2);ctx.fillStyle=ctx.strokeStyle;ctx.fill();}});
  ctx.fillStyle='#a4a4a4';ctx.fillText(time(first).slice(0,5),left,h-3);ctx.textAlign='right';ctx.fillText(time(last).slice(0,5),right,h-3);
 }
}
function alertRow(a){return `<button class="alert-row ${a.severity}" data-alert-route="${a.route}"><span class="alert-symbol">${icon(a.severity==='info'?'note':'shield')}</span><span><strong>${esc(a.title)}</strong><small>${esc(a.description)}</small></span>${icon('arrow')}</button>`;}
function renderAlerts(){const alerts=activeAlerts();$('alerts-body').innerHTML=!data?`<p class="settings-note">${statusError?esc(statusError):'Hinweise werden hier geladen. Deine Navigation bleibt verfügbar.'}</p><button class="button small secondary" data-tool="retry-status">Erneut abfragen</button>`:`<p class="settings-note">Aktuelle Momentaufnahme · ${data?time(data.timestamp):'—'}. Hinweise werden bei geöffnetem Workspace aktualisiert.</p>${alerts.map(alertRow).join('')||`<div class="all-clear">${icon('shield')}<h3>Alles ruhig.</h3><p>Keine aktuellen Hinweise aus den verfügbaren Daten.</p></div>`}<p class="metric-note">Schwellwerte sind Orientierungshilfen. iDRAC-Sensorwarnungen werden unabhängig davon angezeigt.</p><button class="button secondary small" data-alert-route="settings">Hinweisschwellen einstellen ${icon('settings')}</button>`;}
function openAlerts(){if(!ready)return;if(!data)refresh(false);renderAlerts();if(!$('alerts-dialog').open)$('alerts-dialog').showModal();}
function preferencesPanel(){return `<article class="panel spaced"><div class="panel-head"><div><div class="eyebrow">DEINE EINSTELLUNGEN</div><h2>Passend zu deinem Server.</h2><p>Diese Einstellungen und VM-Notizen bleiben in diesem Browser.</p></div>${icon('settings')}</div><form id="preferences-form"><div class="preference-grid">${[['cpu','CPU-Hinweis','%',1,100,1],['memory','RAM-Hinweis','%',1,100,1],['storage','Storage-Hinweis','%',1,100,1],['temperature','Einlasstemperatur','°C',10,80,1]].map(([key,label,unit,min,max,step])=>`<label>${label}<span class="input-unit"><input id="limit-${key}" name="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${esc(preferenceDrafts[key]??limits[key])}" required><span>${unit}</span></span></label>`).join('')}</div><div class="preferences-actions"><button class="button small" type="submit">Einstellungen speichern ${icon('check')}</button><button class="button small secondary" type="button" data-tool="export-preferences">Notizen & Einstellungen sichern ${icon('download')}</button><label class="button small secondary file-label">Sicherung einlesen<input id="import-preferences" type="file" accept=".json,application/json" aria-label="Einstellungen aus Sicherung einlesen"></label></div><p class="metric-note">Die Sicherung enthält deine Notizen, Favoriten und Oberflächen-Einstellungen. Keine .env oder Zugangsdaten. Beim Einlesen werden vorhandene Browser-Einstellungen ersetzt.</p></form></article>`;}
function notesPanel(g){const key=guestKey(g),note=notes[key],text=noteDrafts[key]??note?.text??'';return `<section class="detail-section"><div class="panel-head"><div><h3>Deine Notizen</h3><p>Für ${esc(selectedSummary()?.name||g.vmid)} · nur in diesem Browser</p></div>${icon('note')}</div><label for="guest-note" class="sr-only">Notiz für diesen Gast</label><textarea id="guest-note" maxlength="4000" placeholder="Wofür läuft dieser Dienst? Wartungshinweise, offene Aufgaben …">${esc(text)}</textarea><div class="note-footer"><span id="note-counter">${text.length} / 4000</span><span>${note?.updated?'Gespeichert '+esc(new Date(note.updated).toLocaleString('de-DE')):'Noch nicht gespeichert'}</span></div><button class="button small" id="save-note">Notiz speichern ${icon('check')}</button><p class="metric-note">Keine Passwörter oder Tokens eintragen. Die Notizen werden nicht an Proxmox oder den Mac übertragen. Unter Verbindungen kannst du eine Sicherung herunterladen.</p></section>`;}
function trackChanges(previous,next){
 if(!previous)return;const add=(title,detail)=>changeEvents.unshift({time:next.timestamp,title,detail});
 for(const [key,label] of [['idrac','iDRAC'],['proxmox','Proxmox']])if(previous[key].ok!==next[key].ok)add(label+' '+(next[key].ok?'wieder verbunden':'nicht erreichbar'),next[key].ok?'Verbindung wiederhergestellt':next[key].error);
 if(previous.idrac.ok&&next.idrac.ok&&previous.idrac.data.power!==next.idrac.data.power)add('Server-Power geändert',previous.idrac.data.power+' → '+next.idrac.data.power);
 if(previous.proxmox.ok&&next.proxmox.ok){const before=new Map(previous.proxmox.data.guests.map(g=>[guestKey(g),g]));for(const g of next.proxmox.data.guests){const old=before.get(guestKey(g));if(old&&old.status!==g.status)add((g.name||g.vmid)+' · Status geändert',old.status+' → '+g.status);}}
 changeEvents=changeEvents.slice(0,50);
}
function changesPanel(){return `<article class="panel spaced"><div class="panel-head"><div><h2>Beobachtete Änderungen</h2><p>Statuswechsel seit dem Öffnen dieser Seite · maximal 50 Einträge</p></div>${icon('pulse')}</div>${changeEvents.length?changeEvents.map(e=>`<div class="change-row"><span class="change-dot"></span><div><strong>${esc(e.title)}</strong><p>${esc(e.detail)}</p></div><time>${time(e.time)}</time></div>`).join(''):empty('Noch keine Statuswechsel','Verbindungs-, Server- und Gast-Statuswechsel erscheinen während der Nutzung hier. Kein vollständiges Proxmox-Ereignisprotokoll.')}</article>`;}
function downloadText(filename,content,type='text/csv;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function runTool(tool){
 if(!ready)return;
 if(tool==='pause'){paused=!paused;render();toast(paused?'Oberfläche pausiert. Steuerung gesperrt; die Energieaufzeichnung läuft im Hintergrund weiter.':'Automatische Abfrage fortgesetzt.');if(!paused)refreshCurrent();}
 if(tool==='alerts')openAlerts();
 if(tool==='export-history'&&tab==='energy'){exportEnergyCSV();return;}
 if(tool==='export-history'&&!data){toast('Zuerst die Messwerte in einer Kategorie laden.');return;}
 if(tool==='export-history'){downloadText('idrac-verlauf.csv',historyCSV(tab==='monitor'?rangeSamples():data.history));toast('Messverlauf exportiert.');}
 if(tool==='export-sensors'){downloadText('idrac-sensoren.csv',csv([['Sensor','Messwert','Einheit','Status'],...(idrac()?.sensors||[]).map(s=>[s.name,s.reading,s.unit,s.status])]));toast('Sensordaten exportiert.');}
 if(tool==='export-preferences'){downloadText('idrac-browser-sicherung.json',JSON.stringify({format:'idrac-browser-v1',exportedAt:new Date().toISOString(),appearance,accent,motion,layout,limits,favorites:[...favorites],notes},null,2),'application/json');toast('Browser-Einstellungen und Notizen gesichert.');}
 if(tool==='refresh')refreshCurrent();
 if(tool==='retry-status')refresh();
 if(tool==='fullscreen'){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Vollbild nutzt du auf diesem Gerät über „Zum Home-Bildschirm“.');}catch{toast('Vollbild ist in diesem Browser nicht verfügbar.');}}
}
function openSearch(){if(!ready)return;$('command-search').value='';commandIndex=0;renderCommands();$('search-dialog').showModal();$('command-search').focus();if(!data)refresh(false);}
function renderCommands(){
 const query=$('command-search').value.trim().toLowerCase();
 const all=[...Object.entries(pages).map(([key,p])=>({label:p[2],detail:p[1],kind:'page',key,icon:key==='monitor'?'pulse':key==='proxmox'?'layers':'grid'})),...(pve()?.guests||[]).map(g=>({label:g.name||'Gast '+g.vmid,detail:`${g.type==='qemu'?'VM':'LXC'} ${g.vmid} · ${g.node} · ${g.status}`,kind:'guest',key:guestKey(g),icon:g.type==='qemu'?'layers':'terminal'})),...[['refresh','Status aktualisieren','Neue Daten anfragen','refresh'],['pause',paused?'Live-Abfrage fortsetzen':'Live-Abfrage pausieren','Automatische Aktualisierung umschalten','pause'],['alerts','Hinweiszentrum','Verbindungen und Schwellenwerte prüfen','bell'],['export-history','Verlauf exportieren','Messwerte als CSV herunterladen','download'],['fullscreen','Vollbild','Mehr Platz für deinen Workspace','expand']].map(([key,label,detail,ico])=>({key,label,detail,kind:'tool',icon:ico}))];
 commandEntries=all.filter(e=>(e.label+' '+e.detail).toLowerCase().includes(query)).slice(0,24);commandIndex=Math.max(0,Math.min(commandIndex,commandEntries.length-1));
 $('command-results').innerHTML=commandEntries.map((e,i)=>`<button class="command-result ${i===commandIndex?'is-active':''}" data-command="${i}" id="command-${i}">${icon(e.icon)}<span><strong>${esc(e.label)}</strong><small>${esc(e.detail)}</small></span>${icon('arrow')}</button>`).join('')||empty('Kein Treffer','Probiere einen Namen, eine VM-ID oder „Export“.');
 if(!data)$('command-results').insertAdjacentHTML('beforeend',`<p class="settings-note search-state">${statusError?esc(statusError):'Gastnamen werden hier geladen. Seiten und Werkzeuge kannst du schon öffnen.'}</p>`);
}
function executeCommand(index){const entry=commandEntries[index];if(!entry)return;$('search-dialog').close();if(entry.kind==='page')navigate(entry.key);if(entry.kind==='guest')openGuest(entry.key);if(entry.kind==='tool')runTool(entry.key);}
$('open-search').addEventListener('click',openSearch);$('open-alerts').addEventListener('click',openAlerts);
$('command-search').addEventListener('input',()=>{commandIndex=0;renderCommands();});
$('search-dialog').addEventListener('keydown',e=>{
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();commandIndex=Math.max(0,Math.min(commandEntries.length-1,commandIndex+(e.key==='ArrowDown'?1:-1)));renderCommands();$('command-'+commandIndex)?.focus();}
 if(e.key==='Enter'&&e.target.id==='command-search'){e.preventDefault();executeCommand(commandIndex);}
});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('search-dialog').open)$('search-dialog').close();else openSearch();}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.copy)copyAddress(b.dataset.copy,b);
 if(b.dataset.close)$(b.dataset.close).close();
 if(b.dataset.tool)runTool(b.dataset.tool);
 if(b.dataset.layout){layout=b.dataset.layout;savePrefs();render();}
 if(b.dataset.range){monitorRange=b.dataset.range;render();}
 if(b.dataset.sensorFilter){sensorFilter=b.dataset.sensorFilter;render();}
 if(b.dataset.alertRoute){$('alerts-dialog').close();navigate(b.dataset.alertRoute);}
 if(b.dataset.command!==undefined)executeCommand(Number(b.dataset.command));
 if(b.id==='save-note'&&selected){const key=guestKey(selected);if($('guest-note').value.trim())notes[key]={text:$('guest-note').value.slice(0,4000),updated:new Date().toISOString()};else delete notes[key];delete noteDrafts[key];savePrefs();renderGuest();toast('Notiz in diesem Browser gespeichert.');}
});
document.addEventListener('input',e=>{
 if(e.target.closest('#preferences-form')&&e.target.name)preferenceDrafts[e.target.name]=e.target.value;
 if(e.target.id==='sensor-search'){sensorSearch=e.target.value;render();}
 if(e.target.id==='guest-note'&&selected){noteDrafts[guestKey(selected)]=e.target.value;$('note-counter').textContent=e.target.value.length+' / 4000';}
});
document.addEventListener('submit',e=>{if(e.target.id==='preferences-form'){e.preventDefault();limits=preferences({...limits,...Object.fromEntries(new FormData(e.target))});preferenceDrafts={};savePrefs();render();toast('Einstellungen gespeichert.');}});
document.addEventListener('change',async e=>{
 if(e.target.id!=='import-preferences')return;
 try{
  const file=e.target.files?.[0];if(!file)return;if(file.size>1500000)throw new Error('Sicherung ist zu groß.');
  const backup=browserBackup(JSON.parse(await file.text()));
  limits=backup.limits;preferenceDrafts={};notes=backup.notes;noteDrafts={};favorites=new Set(backup.favorites);appearance=backup.appearance;layout=backup.layout;accent=backup.accent;motion=backup.motion;document.documentElement.dataset.accent=accent;document.documentElement.dataset.motion=motion;document.documentElement.dataset.appearance=appearance;savePrefs();render();toast('Browser-Sicherung eingelesen.');
 }catch(err){toast(err.message||'Sicherung konnte nicht gelesen werden.',true);}finally{e.target.value='';}
});
async function copyAddress(value,button){
 try{if(!navigator.clipboard?.writeText)throw new Error();await navigator.clipboard.writeText(value);toast('Adresse kopiert.');}
 catch{const address=button.previousElementSibling;if(address){const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);}toast('Adresse markiert. Über das Browsermenü kopieren.');}
}
function exportEnergyCSV(){if(!energyReport){toast('Zuerst das Energiejournal laden.');return;}const number=v=>Number.isFinite(v)?v.toFixed(6).replace('.',','):'';downloadText('idrac-verbrauch-'+energyReport.range.from+'-'+energyReport.range.to+'.csv',csv([['Tag ('+energyReport.timeZone+')','Verbrauch (kWh)','Erfasste Kosten (EUR)','Messzeit (h)','Messabdeckung (%)','Mit aktiven Gästen (kWh)','Ohne aktive Gäste (kWh)','Aktivität unbekannt (kWh)'],...energyReport.days.map(d=>[d.day,d.seconds?number(d.kwh):'',d.costedSeconds?number(d.cost):'',number(d.seconds/3600),number(d.coverage*100),number(d.activeKwh),number(d.idleKwh),number(d.unknownKwh)])]));toast('Verbrauchsliste exportiert.');}
function homeMenu(){
 return `<section class="home-welcome optical-card" data-reflection="center"><div class="home-orbit" aria-hidden="true"><span></span><span></span><span></span></div><div class="eyebrow">DEIN PRIVATER WORKSPACE</div><h1>Ein Ort.<br><span>Alles unter Kontrolle.</span></h1><p>Wähle einen Bereich. Deine Werkzeuge und Daten warten dort auf dich.</p><div class="home-device">${icon('server')}<span>PowerEdge R720</span><span class="home-dot"></span><span>iDRAC & Proxmox</span></div></section><div class="home-categories" aria-label="Hauptbereiche">${[['overview','server','Server','Hardware, Power & Live-Monitoring','01'],['proxmox','layers','Dienste','VMs, Container & Web-Konsolen','02'],['energy','bolt','Energie','Verbrauch, Kosten & Messprotokoll','03']].map(([route,ico,title,desc,n])=>`<button class="home-category" data-tab="${route}"><div class="home-category-top"><span class="home-category-icon">${icon(ico)}</span><span class="home-category-number">${n}</span></div><h3>${title}</h3><p>${desc}</p><span class="home-category-open">Öffnen ${icon('arrow')}</span></button>`).join('')}</div><a class="live-room-entry" href="/live" target="_blank" rel="noopener noreferrer"><span class="live-room-mark">✳</span><span><small>FÜR DEINEN ZWEITEN MONITOR</small><strong>Dein Server. Ein ganzes Universum.</strong><em>Observatorium mit Galaxienflug, Netzwerk-Analyse & Datei-Atlas</em></span><span class="live-room-arrow">↗</span></a><a class="live-room-entry compact" href="/editor" target="_blank" rel="noopener noreferrer"><span class="live-room-mark">⌘</span><span><small>DEIN DATEI-WORKSPACE</small><strong>Gedanken werden Code.</strong><em>Dateien & Ordner im eigenen Editor bearbeiten</em></span><span class="live-room-arrow">↗</span></a><section class="home-displays" aria-label="Daueranzeigen"><a href="/room" target="_blank" rel="noopener noreferrer"><span>▷</span><div><small>RAUMKINO</small><strong>Dein Zimmer in Bewegung.</strong><p>Die vertraute Kamerafahrt mit Uhr und Anwesenheit.</p></div><b>↗</b></a><a href="/show" target="_blank" rel="noopener noreferrer"><span>✧</span><div><small>SHOWMODUS</small><strong>Dein Tag. Im Blick.</strong><p>Raum, Wetter, Sonnenzeiten, Systeme und deine Texte im Wechsel.</p></div><b>↗</b></a></section><div class="home-workspace"><div><div class="eyebrow">DEIN WORKSPACE</div><h3>Alles Weitere. Gleich hier.</h3></div><div class="home-shortcuts">${[['monitor','pulse','Monitor','Ressourcen im Verlauf'],['activity','clock','Aktivitäten','Änderungen & Protokoll'],['settings','settings','Einstellungen','Verbindungen & Darstellung']].map(([route,ico,title,note])=>`<button data-tab="${route}">${icon(ico)}<span><strong>${title}</strong><small>${note}</small></span>${icon('arrow')}</button>`).join('')}</div></div><p class="home-footnote">${icon('shield')}Zugangsdaten und Energieaufzeichnung bleiben auf deinem Mac.</p>`;
}
function categoryLoading(label='Gerätedaten'){
 return `<article class="panel category-loader" role="status" aria-live="polite" aria-busy="${fetching}"><div class="category-loader-heading"><span class="category-loader-symbol">${icon('server')}</span><div><h2>${statusError?'Daten momentan nicht verfügbar':label+' werden geladen'}</h2><p>${statusError?esc(statusError):'Dieser Bereich wird vorbereitet. Du kannst jederzeit weiter navigieren.'}</p></div></div>${statusError?`<button class="button small secondary" data-tool="retry-status" ${fetching?'disabled':''}>${fetching?'Wird erneut versucht …':'Erneut versuchen'}</button>`:'<div class="category-skeletons" aria-hidden="true"><span class="skeleton"></span><span class="skeleton"></span><span class="skeleton"></span></div>'}</article>`;
}
function sectionTabs(){
 const group=routeGroups[tab],routes=group==='server'?[['overview','Übersicht'],['hardware','Hardware'],['monitor','Monitor']]:group==='home'&&tab!=='home'?[['home','Home'],['activity','Aktivitäten'],['settings','Einstellungen']]:[];
 $('section-tabs').hidden=!routes.length;
 $('section-tabs').innerHTML=routes.map(([route,label])=>`<button class="section-tab ${tab===route?'active':''}" data-tab="${route}" aria-pressed="${tab===route}">${label}</button>`).join('');
}
function statusStale(){return !data||Date.now()-data.timestamp>Math.max(config?.poll||15,config?.energy?.poll||30)*2500;}
function refreshCurrent(force=true){
 if(needsStatus(tab))return refresh(force);
 if(tab==='energy')return loadEnergy();
 if($('alerts-dialog').open||$('search-dialog').open)return refresh(force);
 return Promise.resolve();
}

function energyTeaser(){const e=data.energy;return `<button class="energy-teaser" data-tab="energy"><span class="energy-teaser-icon">${icon('bolt')}</span><span><strong>Energiejournal</strong><small>${e?.ok?(e.power==='off'?'Server aus · Verbrauchs- und Kostenzählung pausiert':e.power!=='on'?'Statusprüfung ausstehend · Zählung pausiert':'Zeichnet automatisch auf · auch bei geschlossener Website'):'Aufzeichnung und Verfügbarkeit ansehen'}</small></span><span class="energy-teaser-value">${e?.ok?new Intl.NumberFormat('de-DE',{maximumFractionDigits:3}).format(e.kwh)+' kWh':''}<small>heute</small></span>${icon('arrow')}</button>`;}
async function loadEnergy(renderAfter=true){
 if(!config||energyBusy)return;
 const request=++energyRequest;energyBusy=true;energyError='';
 try{
  const query=new URLSearchParams({range:energyRange});if(energyRange==='custom'){query.set('from',energyFrom);query.set('to',energyTo);}
  const result=await api('/api/energy?'+query);
  if(request!==energyRequest)return;energyReport=result;energyFrom||=result.range.from;energyTo||=result.range.to;
 }catch(err){if(request===energyRequest)energyError=err.message;}
 finally{if(request===energyRequest){energyBusy=false;if(renderAfter&&ready&&tab==='energy')render();}}
}
function reloadEnergy(clear=false){energyRequest++;energyBusy=false;if(clear)energyReport=null;loadEnergy();render();}
function designPanel(){return `<article class="panel spaced design-panel optical-card" data-reflection="center"><div class="design-preview" aria-hidden="true"><div class="design-lens"></div><span class="design-dot"></span></div><div class="design-controls"><div class="eyebrow">DEIN LOOK</div><h2>Schwarz. Weiß. Dein Glas.</h2><p class="settings-note">Lichtkanten, sanfte Reflexionen und eine Glasnuance, die zu dir passt.</p><div class="accent-options" aria-label="Lichtakzent">${[['mint','Graphit'],['ice','Silber'],['amber','Platin']].map(([v,label])=>`<button class="accent-chip ${accent===v?'active':''}" data-accent="${v}" aria-pressed="${accent===v}"><span class="accent-dot ${v}"></span>${label}</button>`).join('')}</div><label class="motion-control">Bewegung<select id="motion-select" aria-label="Glasbewegungen"><option value="ambient" ${motion==='ambient'?'selected':''}>Sanft lebendig</option><option value="quiet" ${motion==='quiet'?'selected':''}>Ruhig</option></select></label></div></article>`;}
function drawEnergyChart(){
 const canvas=$('energy-chart');if(!canvas||!energyReport)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;if(!w||!h)return;
 canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
 const rows=energyReport.chart,left=43,right=w-10,top=20,bottom=h-32;
 const value=p=>energyMetric==='watts'?(p.seconds?p.kwh*3600000/p.seconds:null):energyMetric==='cost'?(p.costedSeconds?p.cost:null):(p.seconds?p.kwh:null);
 const values=rows.map(value),valid=values.filter(Number.isFinite),max=Math.max(.000001,...valid)*1.18;
 ctx.font='10px -apple-system, sans-serif';ctx.fillStyle='#a6a6a6';ctx.strokeStyle='#ffffff12';
 [0,.5,1].forEach(t=>{const y=bottom-t*(bottom-top);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(new Intl.NumberFormat('de-DE',{maximumFractionDigits:max<.1?4:2}).format(max*t),0,y+3);});
 if(!valid.length){ctx.fillStyle='#bcbcbc';ctx.fillText(energyMetric==='cost'?'Strompreis festlegen, um Kosten aufzuzeichnen.':'Die ersten Messintervalle erscheinen hier automatisch.',left+8,h/2);return;}
 const slot=(right-left)/Math.max(1,rows.length),bar=Math.min(44,slot*.67),color=getComputedStyle(document.documentElement).getPropertyValue('--energy-accent').trim()||'#e0e0e0';
 values.forEach((v,i)=>{const x=left+i*slot+(slot-bar)/2;
  if(v===null){ctx.strokeStyle='#99999945';ctx.strokeRect(x,bottom-3,Math.max(2,bar),3);return;}
  const height=Math.max(2,v/max*(bottom-top)),gradient=ctx.createLinearGradient(0,bottom-height,0,bottom);gradient.addColorStop(0,color);gradient.addColorStop(1,color+'38');ctx.fillStyle=gradient;
  ctx.beginPath();ctx.roundRect(x,bottom-height,bar,height,[Math.min(6,bar/3),Math.min(6,bar/3),0,0]);ctx.fill();
  if(rows.length<10||i%Math.ceil(rows.length/8)===0){ctx.fillStyle='#a5a5a5';ctx.textAlign='center';const label=rows[i].label;ctx.fillText(energyReport.range.kind==='today'?label.slice(0,5):label.length===7?label.slice(5,7)+'.'+label.slice(2,4):label.slice(8,10)+'.'+label.slice(5,7),left+i*slot+slot/2,h-8);ctx.textAlign='left';}
 });
 const show=index=>{index=Math.max(0,Math.min(rows.length-1,index));energyHover=index;const p=rows[index],v=value(p),unit=energyMetric==='kwh'?'kWh':energyMetric==='cost'?'€':'W';$('energy-chart-readout').textContent=p.label+' · '+(v===null?'Keine erfassten Werte':new Intl.NumberFormat('de-DE',{maximumFractionDigits:4}).format(v)+' '+unit)+' · '+new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(p.seconds/3600)+' h Messzeit';};
 canvas.onpointermove=e=>{const x=e.clientX-canvas.getBoundingClientRect().left;show(Math.floor((x-left)/slot));};
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(energyHover+(e.key==='ArrowRight'?1:-1));}};
}

document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.energyRange){energyRange=b.dataset.energyRange;energyRows=31;reloadEnergy(true);}
 if(b.dataset.energyTool==='retry')reloadEnergy();
 if(b.dataset.energyTool==='more-days'){energyRows+=62;render();}
 if(b.dataset.energyTool==='csv')exportEnergyCSV();
 if(b.dataset.accent){accent=b.dataset.accent;document.documentElement.dataset.accent=accent;savePrefs();render();}
});
document.addEventListener('input',e=>{
 if(e.target.id==='energy-price')energyPriceDraft=e.target.value;
 if(e.target.id==='energy-from')energyFrom=e.target.value;
 if(e.target.id==='energy-to')energyTo=e.target.value;
});
document.addEventListener('change',e=>{
 if(e.target.id==='energy-chart-metric'){energyMetric=e.target.value;drawEnergyChart();}
 if(e.target.id==='motion-select'){motion=e.target.value==='quiet'?'quiet':'ambient';document.documentElement.dataset.motion=motion;savePrefs();}
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='energy-range-form'){e.preventDefault();energyFrom=$('energy-from').value;energyTo=$('energy-to').value;reloadEnergy(true);}
 if(e.target.id==='energy-tariff-form'){
  e.preventDefault();const button=$('save-energy-price'),value=Number($('energy-price').value);button.disabled=true;
  try{const result=await api('/api/energy/tariff',{price:value});energyPriceDraft=null;await loadEnergy();await refresh();toast(result.message);}catch(err){toast(err.message,true);}finally{if(button.isConnected)button.disabled=false;}
 }
});
document.addEventListener('pointermove',e=>{const card=e.target.closest('.optical-card');if(!card||motion==='quiet'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;card.dataset.reflection=x<.34?'left':x>.66?'right':'center';},{passive:true});
document.addEventListener('pointerout',e=>{const card=e.target.closest('.optical-card');if(card&&!card.contains(e.relatedTarget))card.dataset.reflection='center';},{passive:true});

initialize();
