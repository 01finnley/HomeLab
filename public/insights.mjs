export const defaults={cpu:85,memory:90,storage:85,temperature:32,price:.35};
export function preferences(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};
 const safe={};
 for(const [key,min,max] of [['cpu',1,100],['memory',1,100],['storage',1,100],['temperature',10,80],['price',0,10]]){
  const v=Number(raw[key]);safe[key]=Number.isFinite(v)&&v>=min&&v<=max?v:defaults[key];
 }
 return safe;
}
export function currentAlerts(snapshot,limits=defaults,{stale=false,paused=false}={}){
 const result=[],add=(id,title,description,severity='warn',route='monitor')=>result.push({id,title,description,severity,route});
 if(stale)add('backend','Verbindung zum Mac unterbrochen','Letzte Werte sind veraltet. Steuerung bleibt bis zur nächsten erfolgreichen Abfrage gesperrt.','danger','settings');
 if(paused)add('paused','Automatische Abfrage pausiert','Die angezeigten Werte werden zurzeit nicht automatisch aktualisiert.','info');
 for(const [key,label] of [['idrac','iDRAC'],['proxmox','Proxmox']])if(!snapshot?.[key]?.ok)add(key,label+' nicht erreichbar',snapshot?.[key]?.error||'Keine aktuelle Antwort.','danger','settings');
 const idrac=snapshot?.idrac?.ok?snapshot.idrac.data:null,pve=snapshot?.proxmox?.ok?snapshot.proxmox.data:null;
 for(const s of idrac?.sensors||[]){
  if(!['ok','ns','na','n/a',''].includes(s.status))add('sensor-'+s.name,s.name+' meldet '+s.status,'iDRAC-Sensorstatus prüfen.','danger','hardware');
  if(/inlet/i.test(s.name)&&s.unit==='degrees C'&&Number.isFinite(s.value)&&s.value>=limits.temperature)add('temp-'+s.name,'Einlasstemperatur erhöht',s.value+' °C · Hinweisschwelle '+limits.temperature+' °C','warn','hardware');
 }
 for(const n of pve?.nodes||[]){
  if(n.status!=='online'){add('node-'+n.node,'Node '+n.node+' offline','Status und Stromversorgung in Proxmox prüfen.','danger','proxmox');continue;}
  if(Number.isFinite(n.cpu)&&n.cpu*100>=limits.cpu)add('cpu-'+n.node,'Hohe CPU-Auslastung auf '+n.node,Math.round(n.cpu*100)+' % · Schwelle '+limits.cpu+' %');
  if(n.maxmem>0&&n.mem/n.maxmem*100>=limits.memory)add('ram-'+n.node,'Arbeitsspeicher knapp auf '+n.node,Math.round(n.mem/n.maxmem*100)+' % belegt · Schwelle '+limits.memory+' %');
 }
 for(const s of pve?.storage||[])if(s.maxdisk>0&&s.disk/s.maxdisk*100>=limits.storage)add('storage-'+s.node+'-'+s.storage,'Storage '+s.storage+' wird knapp',Math.round(s.disk/s.maxdisk*100)+' % belegt auf '+s.node+' · Schwelle '+limits.storage+' %','warn','proxmox');
 for(const g of pve?.guests||[])if(g.lock)add('lock-'+g.node+'-'+g.vmid,'Gast '+g.vmid+' ist gesperrt','Proxmox meldet: '+g.lock+'. Laufende Aufträge prüfen.','info','proxmox');
 for(const [i,w] of (idrac?.warnings||[]).entries())add('optional-'+i,'Zusatzdaten fehlen',w,'info','hardware');
 return result.sort((a,b)=>['danger','warn','info'].indexOf(a.severity)-['danger','warn','info'].indexOf(b.severity));
}
export function summarizeHistory(samples,poll=15){
 let wattSeconds=0,seconds=0;
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i],dt=(b.time-a.time)/1000;
  if(dt>0&&dt<=poll*2.5&&Number.isFinite(a.power)&&a.power>=0&&Number.isFinite(b.power)&&b.power>=0){wattSeconds+=(a.power+b.power)/2*dt;seconds+=dt;}
 }
 const values=key=>samples.map(s=>s[key]).filter(Number.isFinite);
 const stats=key=>{const v=values(key);return {min:v.length?Math.min(...v):null,max:v.length?Math.max(...v):null,avg:v.length?v.reduce((a,b)=>a+b,0)/v.length:null};};
 return {seconds,kwh:seconds?wattSeconds/3600000:null,averagePower:seconds?wattSeconds/seconds:null,cpu:stats('cpu'),memory:stats('memory'),power:stats('power'),temperature:stats('temperature')};
}
export function csv(rows){
 const cell=value=>{let str=String(value??'');if(/^[=+@\-]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"';};
 return '\ufeff'+rows.map(row=>row.map(cell).join(';')).join('\r\n');
}
export function historyCSV(samples){return csv([['Zeit (ISO)','CPU (%)','RAM (%)','Leistung (W)','Einlasstemperatur (°C)','Aktive Gäste'],...samples.map(s=>[new Date(s.time).toISOString(),Number.isFinite(s.cpu)?s.cpu*100:'',Number.isFinite(s.memory)?s.memory*100:'',s.power,s.temperature,s.running])]);}

export function browserBackup(raw){
 if(!raw||raw.format!=='idrac-browser-v1'||!raw.limits||!Array.isArray(raw.favorites)||!raw.notes||typeof raw.notes!=='object'||Array.isArray(raw.notes))throw new Error('Keine gültige iDRAC-Browser-Sicherung.');
 const keyPattern=/^[A-Za-z0-9._-]+\/(qemu|lxc)\/\d+$/;
 const notes={};
 for(const [key,note] of Object.entries(raw.notes).slice(0,300))if(keyPattern.test(key)&&typeof note?.text==='string')notes[key]={text:note.text.slice(0,4000),updated:typeof note.updated==='string'?note.updated:''};
 return {accent:['mint','ice','amber'].includes(raw.accent)?raw.accent:'mint',motion:raw.motion==='quiet'?'quiet':'ambient',limits:preferences(raw.limits),notes,favorites:raw.favorites.filter(k=>typeof k==='string'&&keyPattern.test(k)).slice(0,300),appearance:raw.appearance==='solid'?'solid':'glass',layout:raw.layout==='list'?'list':'grid'};
}
