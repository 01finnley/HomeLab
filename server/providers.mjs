import { execFile } from 'node:child_process';
import https from 'node:https';
export class ServiceError extends Error {
  constructor(message, status = 502) { super(message); this.status = status; }
}
export function parseSensors(output) {
  return output.split('\n').filter(line=>line.includes('|')).map(line=>{
    const [name, reading, unit, status] = line.split('|').map(x=>x.trim());
    const value = Number(reading);
    return { name, value: reading !== '' && Number.isFinite(value) ? value : null, reading, unit, status };
  });
}
export function realProviders(c, { runFile = execFile, request = https.request } = {}) {
  const ipmi = args => new Promise((resolve,reject)=>{
    if (!c.idracPassword) return reject(new ServiceError('iDRAC-Passwort fehlt. .env konfigurieren.',503));
    runFile(c.ipmitool, ['-I','lanplus','-H',c.idracHost,'-U',c.idracUser,'-E',...args], {
      env: { PATH: process.env.PATH, LANG:'C', IPMI_PASSWORD:c.idracPassword },
      timeout:c.timeout, maxBuffer:1024*1024, windowsHide:true
    }, (err, stdout)=> {
      if (err) return reject(new ServiceError(err.code==='ENOENT' ? 'ipmitool nicht gefunden. Homebrew installieren oder IPMITOOL_PATH prüfen.' : err.killed ? 'iDRAC antwortet nicht rechtzeitig.' : 'IPMI fehlgeschlagen. Netzwerk, IPMI-over-LAN, Passwort und Rechte prüfen.'));
      resolve(stdout.trim());
    });
  });
  const pve = (apiPath,method='GET') => new Promise((resolve,reject)=>{
    if (!c.tokenID || !c.tokenSecret) return reject(new ServiceError('Proxmox API-Token fehlt. .env konfigurieren.',503));
    const req = request(new URL('/api2/json'+apiPath,c.pveURL), {
      method, rejectUnauthorized:!c.insecureTLS, ca:c.ca,
      headers: { Authorization:`PVEAPIToken=${c.tokenID}=${c.tokenSecret}`, Accept:'application/json', ...(method==='POST' ? {'Content-Type':'application/x-www-form-urlencoded','Content-Length':0} : {}) }
    }, res=>{
      let body='';
      res.setEncoding('utf8');
      res.on('data',chunk=>{body+=chunk;if(body.length>2*1024*1024) req.destroy(new Error('size'));});
      res.on('end',()=>{
        if (res.statusCode < 200 || res.statusCode >=300) return reject(new ServiceError(res.statusCode===401 ? 'Proxmox-Token ungültig oder abgelaufen.' : res.statusCode===403 ? 'Proxmox-Rechte fehlen für diese Anfrage.' : `Proxmox meldet HTTP ${res.statusCode}.`));
        try { resolve(JSON.parse(body).data); } catch { reject(new ServiceError('Ungültige Antwort von Proxmox.')); }
      });
      res.on('error',()=>reject(new ServiceError('Proxmox-Verbindung unterbrochen.')));
    });
    const timer = setTimeout(()=>req.destroy(new Error('timeout')),c.timeout);
    req.on('close',()=>clearTimeout(timer));
    req.on('error',err=>reject(new ServiceError(/CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ALTNAME/.test(err.code || '') ? 'Proxmox TLS-Zertifikat nicht vertrauenswürdig. PVE_CA_FILE prüfen.' : 'Proxmox nicht erreichbar. Netzwerk und HTTPS-Port 8006 prüfen.')));
    req.end();
  });
  return {
    async idrac() {
      // Sequential IPMI calls: older iDRAC7 firmware has limited concurrent sessions.
      const rawPower = await ipmi(['chassis','power','status']);
      const power = /is on\b/i.test(rawPower) ? 'on' : /is off\b/i.test(rawPower) ? 'off' : 'unknown';
      const data = {power, sensors:[], events:[], details:'', warnings:[]};
      for (const [key,args] of [['sensors',['sensor','list']],['events',['sel','elist','last','20']],['details',['mc','info']]]) {
        try { const result = await ipmi(args); data[key] = key==='sensors' ? parseSensors(result) : key==='events' ? result.split('\n').filter(Boolean) : result; }
        catch (err) { data.warnings.push(`${key}: ${err.message}`); }
      }
      return data;
    },
    async proxmox() {
      const resources = await pve('/cluster/resources');
      const nodes = resources.filter(r=>r.type==='node');
      const nodeDetails = await Promise.all(nodes.filter(n=>n.status==='online').map(async n=>{
        try { return {node:n.node,...await pve(`/nodes/${encodeURIComponent(n.node)}/status`)}; }
        catch (err) { return {node:n.node,error:err.message}; }
      }));
      return {nodes, guests:resources.filter(r=>['qemu','lxc'].includes(r.type)), storage:resources.filter(r=>r.type==='storage'), nodeDetails};
    },
    async idracAction(action) { await ipmi(['chassis','power',action]); return {message:'IPMI-Befehl angenommen. Status wird erneut abgefragt.'}; },
    async guestAction({node,type,vmid,action}) {
      const upid = await pve(`/nodes/${encodeURIComponent(node)}/${type}/${vmid}/status/${action}`,'POST');
      return {message:'Proxmox-Auftrag angenommen. Abschluss im Aufgabenstatus prüfen.',upid,node};
    },
    async task(node,upid) { return pve(`/nodes/${encodeURIComponent(node)}/tasks/${encodeURIComponent(upid)}/status`); }
  };
}
export function demoProviders() {
  let power='on';
  const guests=[{vmid:100,node:'pve',type:'qemu',name:'Home Assistant',status:'running',cpu:.04,maxcpu:4,mem:2.2e9,maxmem:4.3e9,uptime:345600},{vmid:101,node:'pve',type:'qemu',name:'Ubuntu Server',status:'running',cpu:.14,maxcpu:4,mem:5.1e9,maxmem:8.6e9,uptime:127000},{vmid:200,node:'pve',type:'lxc',name:'AdGuard Home',status:'running',cpu:.02,maxcpu:2,mem:.3e9,maxmem:1.1e9,uptime:240000},{vmid:201,node:'pve',type:'lxc',name:'Media Services',status:'stopped',cpu:0,maxcpu:4,mem:0,maxmem:4.3e9,uptime:0}];
  return {
    async idrac(){return {power,sensors:parseSensors('Inlet Temp | 24 | degrees C | ok\nExhaust Temp | 38 | degrees C | ok\nCPU1 Temp | 45 | degrees C | ok\nCPU2 Temp | 43 | degrees C | ok\nFan1 RPM | 3120 | RPM | ok\nFan2 RPM | 3240 | RPM | ok\nFan3 RPM | 3120 | RPM | ok\nFan4 RPM | 3240 | RPM | ok\nPwr Consumption | 142 | Watts | ok\nPS1 Status | 0x1 | discrete | ok\nPS2 Status | 0x1 | discrete | ok'),events:['DEMO • System boot completed','DEMO • Power supply redundancy restored','DEMO • System event log initialized'],details:'Device ID : 32\nFirmware Revision : 2.65\nManufacturer Name : Dell Inc.',warnings:[]};},
    async proxmox(){return {nodes:[{node:'pve',status:power==='on'?'online':'offline',cpu:.18,maxcpu:32,mem:19.8e9,maxmem:68.7e9,uptime:386520}],guests:guests.map(g=>({...g})),storage:[{storage:'local-lvm',node:'pve',status:'available',disk:182e9,maxdisk:960e9}],nodeDetails:[{node:'pve',pveversion:'pve-manager/8.x (Demo)',loadavg:['1.82','1.64','1.41']}]};},
    async idracAction(action){power=action==='on'?'on':action==='soft'||action==='off'?'off':'on';return {message:'Demo: Aktion simuliert. Keine Hardware angesprochen.'};},
    async guestAction(target){const g=guests.find(g=>g.vmid===target.vmid);if(g)g.status=target.action==='start'||target.action==='reboot'?'running':'stopped';return {message:'Demo: Gast-Aktion simuliert.',upid:'UPID:demo:123',node:target.node};},
    async task(){return {status:'stopped',exitstatus:'OK'};}
  };
}
