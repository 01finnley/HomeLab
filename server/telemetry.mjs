export function selectPower(sensors){
 const candidates=sensors.filter(s=>['watts','w'].includes(String(s.unit).toLowerCase())&&Number.isFinite(s.value)&&s.value>=0&&!/cap|limit|budget|rating|capacity|threshold|peak|headroom/i.test(s.name));
 const normalized=s=>s.name.toLowerCase().replace(/[^a-z0-9]/g,'');
 const total=candidates.find(s=>normalized(s)==='pwrconsumption')||candidates.find(s=>/pwrconsumption|powerconsumption|totalpower|system.*(?:power|pwr)/.test(normalized(s))&&!/^(ps[0-9]|psu)/.test(normalized(s)))||(candidates.length===1&&/^(power|pwr)$/.test(normalized(candidates[0]))?candidates[0]:null);
 return total?{value:total.value,source:total.name,notice:null}:{value:null,source:null,notice:candidates.length?'Kein eindeutig benannter Gesamtleistungssensor gefunden. Einzelne Netzteilwerte werden nicht als Serververbrauch gezählt.':'Leistungssensor momentan nicht verfügbar. Diese Zeit wird als Messlücke erfasst.'};
}
const number=v=>Number.isFinite(v)?v:null;
export function sampleSnapshot(time,idrac,proxmox){
 const nodes=proxmox.ok?proxmox.data.nodes:[],sensors=idrac.ok?idrac.data.sensors:[];
 const reportedPower=idrac.ok&&idrac.data.power==='off'?'off':idrac.ok&&idrac.data.power==='on'?(idrac.data.measurementPower??'on'):'unknown';
 const serverPower=['on','off'].includes(reportedPower)?reportedPower:'unknown';
 const power=serverPower==='on'?selectPower(sensors):{value:null,source:null,notice:serverPower==='off'?'Server ausgeschaltet. Verbrauchs- und Kostenzählung pausiert.':'Serverstatus nicht bestätigt. Keine Verbrauchs- oder Kostenfortschreibung.'};
 const cpus=nodes.filter(n=>Number.isFinite(n.cpu)&&n.maxcpu>0),cores=cpus.reduce((s,n)=>s+n.maxcpu,0);
 const memory=nodes.filter(n=>Number.isFinite(n.mem)&&n.maxmem>0),total=memory.reduce((s,n)=>s+n.maxmem,0);
 return {time,serverPower,cpu:cores?cpus.reduce((s,n)=>s+n.cpu*n.maxcpu,0)/cores:null,memory:total?memory.reduce((s,n)=>s+n.mem,0)/total:null,power:power.value,powerSensor:power.source,powerNotice:power.notice,temperature:number(sensors.find(s=>/inlet/i.test(s.name)&&s.unit==='degrees C')?.value),running:proxmox.ok?proxmox.data.guests.filter(g=>g.status==='running').length:null};
}
