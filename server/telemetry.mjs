const number=v=>Number.isFinite(v)?v:null;
export function sampleSnapshot(time,idrac,proxmox){
 const nodes=proxmox.ok?proxmox.data.nodes:[],sensors=idrac.ok?idrac.data.sensors:[];
 const cpus=nodes.filter(n=>Number.isFinite(n.cpu)&&n.maxcpu>0),cores=cpus.reduce((s,n)=>s+n.maxcpu,0);
 const memory=nodes.filter(n=>Number.isFinite(n.mem)&&n.maxmem>0),total=memory.reduce((s,n)=>s+n.maxmem,0);
 return {time,cpu:cores?cpus.reduce((s,n)=>s+n.cpu*n.maxcpu,0)/cores:null,memory:total?memory.reduce((s,n)=>s+n.mem,0)/total:null,power:number(sensors.find(s=>s.unit==='Watts')?.value),temperature:number(sensors.find(s=>/inlet/i.test(s.name)&&s.unit==='degrees C')?.value),running:proxmox.ok?proxmox.data.guests.filter(g=>g.status==='running').length:null};
}
