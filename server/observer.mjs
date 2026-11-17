import {FileCatalog} from './file-catalog.mjs';
import {ServiceError} from './errors.mjs';
import {scanFiles,validateManifest,readJSON} from './observer-files.mjs';
const num=v=>Number.isFinite(v)&&v>=0;
const text=(v,length=90)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,'').slice(0,length):'';
export function rrdSeries(raw,now=Date.now()){
 const map=new Map();for(const r of Array.isArray(raw)?raw.slice(-120):[]){if(!r||!num(r.time)||r.time*1000>now+10000||r.time*1000<now-3700000)continue;map.set(r.time,{time:r.time*1000,rx:num(r.netin)?r.netin:null,tx:num(r.netout)?r.netout:null,read:num(r.diskread)?r.diskread:null,write:num(r.diskwrite)?r.diskwrite:null});}return [...map.values()].sort((a,b)=>a.time-b.time);
}
export function currentRate(rows,now=Date.now()){
 const row=rows.findLast(r=>num(r.rx)&&num(r.tx));return row&&now-row.time<=300000?row:null;
}
export function networkReport(raw,now=Date.now()){
 const resources=(raw.resources||[]).slice(0,28).map(r=>{const rows=rrdSeries(r.rows,now);return {id:text(r.id),label:text(r.label),kind:r.kind,node:text(r.node),vmid:r.vmid??null,status:text(r.status),rows,current:['online','running'].includes(r.status)?currentRate(rows,now):null,error:r.error?text(r.error,180):null};});
 const nodes=resources.filter(r=>r.kind==='node'),times=[...new Set(nodes.flatMap(n=>n.rows.map(r=>r.time)))].sort((a,b)=>a-b),maps=nodes.map(n=>new Map(n.rows.map(r=>[r.time,r])));
 const rows=times.map(time=>{const r=maps.map(m=>m.get(time));return {time,rx:r.length&&r.every(v=>num(v?.rx))?r.reduce((s,v)=>s+v.rx,0):null,tx:r.length&&r.every(v=>num(v?.tx))?r.reduce((s,v)=>s+v.tx,0):null};});
 const current=nodes.length&&nodes.every(n=>n.current)?currentRate(rows,now):null;
 let rxBytes=0,txBytes=0,coveredSeconds=0;
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],dt=(b.time-a.time)/1000;if(dt<=0||dt>90||![a.rx,a.tx,b.rx,b.tx].every(num))continue;rxBytes+=(a.rx+b.rx)/2*dt;txBytes+=(a.tx+b.tx)/2*dt;coveredSeconds+=dt;}
 const rates=rows.filter(r=>num(r.rx)&&num(r.tx)),recent=rates.slice(-5),earlier=rates.slice(-20,-5),average=list=>list.length?list.reduce((s,r)=>s+r.rx+r.tx,0)/list.length:null,base=average(earlier),last=average(recent);
 return {source:'Proxmox RRD · AVERAGE',resolutionSeconds:60,generatedAt:now,resources,rows,current,summary:{rxBytes,txBytes,coveredSeconds,peak:rates.length?Math.max(...rates.map(r=>r.rx+r.tx)):null,changePercent:recent.length===5&&earlier.length===15&&base>0&&last!==null?(last/base-1)*100:null},clipped:raw.clipped||0,warnings:(raw.warnings||[]).map(w=>text(w,180)).slice(0,8),scope:'Node-Netzwerkschnittstellen; Gastwerte separat. Kein Internet-Zähler.'};
}
export function validateFlows(raw,now=Date.now()){
 if(!raw||raw.version!==1||!num(raw.generatedAt)||raw.generatedAt>now+30000||!num(raw.windowSeconds)||raw.windowSeconds<1||raw.windowSeconds>86400||!Array.isArray(raw.protocols)||raw.protocols.length>32||!Array.isArray(raw.flows)||raw.flows.length>80)throw new Error('Ungültige Protokollquelle.');
 const protocols=raw.protocols.map(p=>{if(!p||!num(p.bytes)||!Number.isSafeInteger(p.connections)||p.connections<0||!['tcp','udp','icmp','other'].includes(p.transport))throw new Error('Ungültige Protokollstatistik.');return {name:text(p.name,32)||p.transport,transport:p.transport,bytes:p.bytes,connections:p.connections};});
 const flows=raw.flows.map(f=>{if(!f||!num(f.origBytes)||!num(f.respBytes)||!num(f.lastAt)||!['tcp','udp','icmp','other'].includes(f.transport))throw new Error('Ungültige Verbindung.');return {src:text(f.src,64),dst:text(f.dst,64),port:Number.isInteger(f.port)&&f.port>=0&&f.port<=65535?f.port:null,protocol:text(f.protocol,32),transport:f.transport,origBytes:f.origBytes,respBytes:f.respBytes,lastAt:f.lastAt};});
 return {version:1,label:text(raw.label,80)||'Zeek conn.log',scope:text(raw.scope,120)||'Importierte Messquelle',generatedAt:raw.generatedAt,windowSeconds:raw.windowSeconds,protocols,flows,truncated:raw.truncated===true,source:'Zeek · beobachtete Verbindungen',stale:now-raw.generatedAt>Math.max(120000,raw.windowSeconds*2000)};
}
function demoFiles(now){const names=['Backups/Home-Assistant/snapshot-2026.tar.zst','Backups/Proxmox/config-backup.json','Media/Archive/nebula-01.mov','Media/Archive/nebula-02.mov','Media/Photos/orion.jpg','Documents/Operations/network-map.svg','Documents/Operations/rack-layout.pdf','Documents/Notes/homelab.md','Telemetry/Network/traffic-2026.csv','Telemetry/Network/connections.json','Telemetry/Power/energy-history.csv','Telemetry/Power/meter-report.json','Workloads/Ubuntu/disk-image.qcow2','Workloads/AdGuard/query-summary.csv','Workloads/Home-Assistant/automations.yaml'];const paths=new Map();for(const [i,name] of names.entries()){const p=name.split('/');for(let j=1;j<p.length;j++){const key=p.slice(0,j).join('/');paths.set(key,{path:key,kind:'directory',size:0,createdAt:now-(i+40)*86400000,modifiedAt:now-i*86400000});}paths.set(name,{path:name,kind:'file',size:Math.round((i===12?18e9:i<4?1.8e9:14000)*(1+i*.17)),createdAt:now-(i+20)*86400000,modifiedAt:now-i*3700000});}return {version:1,label:'Demo · Homelab Archive',generatedAt:now,entries:[...paths.values()],skipped:0,truncated:false,source:'demo-metadata'};}
function demoFlows(now){const p=[['TLS','tcp',145200000,82],['DNS','udp',530000,127],['SSH','tcp',1800000,4],['HTTP','tcp',10600000,16],['QUIC','udp',32900000,23]];return {version:1,label:'Demo · simuliertes Netzwerk',scope:'Simulierte Verbindungen · keine Paketerfassung',generatedAt:now,windowSeconds:300,source:'DEMO · SIMULIERT',stale:false,truncated:false,protocols:p.map(([name,transport,bytes,connections])=>({name,transport,bytes,connections})),flows:p.map(([protocol,transport,bytes],i)=>({src:'10.0.10.'+(110+i),dst:i===1?'10.0.10.112':'10.0.10.100',port:[443,53,22,80,443][i],protocol,transport,origBytes:bytes*.32,respBytes:bytes*.68,lastAt:now-i*8000}))};}
export function createObserver(c,providers,{now=Date.now}={}){
 let cache=null,pending=null,fileCache=null,filePending=null,catalog=null,progress=null;
 const settle=async fn=>{try{return {ok:true,data:await fn()};}catch(err){return {ok:false,data:null,error:err instanceof ServiceError?err.message:'Quelle nicht erreichbar oder ungültig. Pfad, Leserechte und Format prüfen.'};}};
 async function files(){
  if(fileCache&&now()-fileCache.checkedAt<60000)return fileCache.result;
  if(filePending)return filePending;
  filePending=(async()=>{
   progress={entries:0,visited:0,skipped:0};
   const result=c.demo?{ok:true,data:demoFiles(now())}:c.observerFilesRoot?await settle(()=>scanFiles(c.observerFilesRoot,{label:c.observerLabel,limit:c.observerFilesLimit||250000,allowHome:true,now:now(),onProgress:p=>progress=p})):c.observerFilesManifest?await settle(async()=>validateManifest(await readJSON(c.observerFilesManifest,256*1024*1024),{limit:c.observerFilesLimit||250000})):{ok:false,disabled:true,data:null,error:'Datei-Atlas noch nicht verbunden. Eigenen Ordner oder VM-Inventar in .env freigeben.'};
   if(result.ok)catalog=new FileCatalog(result.data);else catalog=null;
   const output=result.ok?{ok:true,data:catalog.preview()}:result;
   fileCache={checkedAt:now(),result:output};return output;
  })();try{return await filePending;}finally{filePending=null;progress=null;}
 }
 async function load(){const [network,fileResult,flows]=await Promise.all([
  settle(async()=>networkReport(await providers.observerNetwork(),now())),files(),
  c.demo?Promise.resolve({ok:true,data:demoFlows(now())}):c.observerFlowFile?settle(async()=>validateFlows(await readJSON(c.observerFlowFile),now())):Promise.resolve({ok:false,disabled:true,data:null,error:'Protokolle benötigen eine Messquelle. Zeek-Importer ist enthalten.'})
 ]);return {version:1,demo:c.demo,generatedAt:now(),pollSeconds:60,network,files:fileResult,flows};}
 return {
  async snapshot(){if(cache&&now()-cache.generatedAt<60000)return cache;if(pending)return pending;pending=load();try{cache=await pending;return cache;}finally{pending=null;}},
  async filesPage(params={}){const result=await files();if(!result.ok)throw new ServiceError(result.error,result.disabled?409:503);return {...catalog.page(params),demo:c.demo};},
  async fullCatalog(){const result=await files();if(!result.ok)throw new ServiceError(result.error,result.disabled?409:503);return {...catalog.full(),demo:c.demo};},
  fileProgress(){return {scanning:!!filePending,progress};}
 };
}
