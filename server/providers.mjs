import { execFile } from 'node:child_process';
import https from 'node:https';
import {ServiceError} from './errors.mjs';
export {ServiceError} from './errors.mjs';
import {safeGuestConfig,safeGuestStatus,safeRRD,safeInterfaces} from './guest.mjs';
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
        try { const result = await ipmi(args); if(key==='sensors')data.sampledAt=Date.now(); data[key] = key==='sensors' ? parseSensors(result) : key==='events' ? result.split('\n').filter(Boolean) : result; }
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

    async guest({node,type,vmid}) {
      const base=`/nodes/${encodeURIComponent(node)}/${type}/${vmid}`;
      const status=await pve(base+'/status/current');
      const warnings=[];
      const optional=async(label,route,fallback)=>{try{return await pve(route);}catch(err){warnings.push(`${label}: ${err.message}`);return fallback;}};
      const [rawConfig,rrd,snapshots]=await Promise.all([
        optional('Konfiguration',base+'/config',{}),
        optional('Verlauf',base+'/rrddata?timeframe=hour&cf=AVERAGE',[]),
        optional('Snapshots',base+'/snapshot',[])
      ]);
      let interfaces=[];
      const config=safeGuestConfig(rawConfig);
      if(type==='qemu'&&status.status==='running'&&config.agent){
        interfaces=safeInterfaces(await optional('Gast-Netzwerk',base+'/agent/network-get-interfaces',{}));
      }
      return {node,type,vmid,status:safeGuestStatus(status),config,rrd:safeRRD(rrd),
        snapshots:Array.isArray(snapshots)?snapshots.filter(s=>s.name!=='current').map(s=>({name:s.name,time:s.snaptime,vmstate:s.vmstate})):[],interfaces,warnings};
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
  const guests=[{vmid:100,node:'pve',type:'qemu',name:'Home Assistant',status:'running',cpu:.04,maxcpu:4,mem:2.2e9,maxmem:4*1024**3,uptime:345600},{vmid:101,node:'pve',type:'qemu',name:'Ubuntu Server',status:'running',cpu:.14,maxcpu:4,mem:5.1e9,maxmem:8*1024**3,uptime:127000},{vmid:200,node:'pve',type:'lxc',name:'AdGuard Home',status:'running',cpu:.02,maxcpu:2,mem:.3e9,maxmem:1024**3,uptime:240000},{vmid:201,node:'pve',type:'lxc',name:'Media Services',status:'stopped',cpu:0,maxcpu:4,mem:0,maxmem:4*1024**3,uptime:0}];
  return {
    async idrac(){return {power,sampledAt:Date.now(),sensors:parseSensors('Inlet Temp | 24 | degrees C | ok\nExhaust Temp | 38 | degrees C | ok\nCPU1 Temp | 45 | degrees C | ok\nCPU2 Temp | 43 | degrees C | ok\nFan1 RPM | 3120 | RPM | ok\nFan2 RPM | 3240 | RPM | ok\nFan3 RPM | 3120 | RPM | ok\nFan4 RPM | 3240 | RPM | ok\nPwr Consumption | 142 | Watts | ok\nPS1 Status | 0x1 | discrete | ok\nPS2 Status | 0x1 | discrete | ok'),events:['DEMO • System boot completed','DEMO • Power supply redundancy restored','DEMO • System event log initialized'],details:'Device ID : 32\nFirmware Revision : 2.65\nManufacturer Name : Dell Inc.',warnings:[]};},
    async proxmox(){return {nodes:[{node:'pve',status:power==='on'?'online':'offline',cpu:.18,maxcpu:32,mem:19.8e9,maxmem:68.7e9,uptime:386520}],guests:guests.map(g=>({...g})),storage:[{storage:'local-lvm',node:'pve',status:'available',disk:182e9,maxdisk:960e9}],nodeDetails:[{node:'pve',pveversion:'pve-manager/8.x (Demo)',loadavg:['1.82','1.64','1.41']}]};},

    async guest({node,type,vmid}){
      const g=guests.find(g=>g.vmid===vmid&&g.node===node&&g.type===type);if(!g)throw new ServiceError('Gast nicht gefunden.',404);
      const status={...g,maxdisk:64*1024**3,netin:2400000000,netout:6700000000,diskread:3400000000,diskwrite:7800000000};
      const config={name:g.name,hostname:g.name,cores:g.maxcpu,sockets:1,memory:Math.round(g.maxmem/1024**2),ostype:type==='qemu'?'l26':'debian',onboot:1,protection:0,agent:type==='qemu',tags:vmid===100?'home;automation':'services',disks:[{device:type==='qemu'?'scsi0':'rootfs',volume:`local-lvm:${type==='qemu'?'vm':'subvol'}-${vmid}-disk-0`,size:'64G'}],networks:[{device:'net0',name:'eth0',bridge:'vmbr0',hwaddr:'02:00:00:00:00:10',ip:`10.0.10.${vmid===100?110:vmid===101?111:vmid===200?112:113}/24`}]};
      const now=Math.floor(Date.now()/1000);
      const rrd=Array.from({length:60},(_,i)=>({time:now-(59-i)*60,cpu:g.status==='running'?Math.max(0,g.cpu+Math.sin(i*.48)*.035):0,mem:g.mem,maxmem:g.maxmem,netin:48000+Math.sin(i*.4)*19000,netout:64000,diskread:12000,diskwrite:24000}));
      return {node,type,vmid,status,config,rrd,snapshots:[{name:'before-update',time:now-86400,vmstate:0}],interfaces:type==='qemu'?[{name:'ens18',mac:'02:00:00:00:00:10',addresses:[{address:`10.0.10.${vmid===100?110:111}`,prefix:24,type:'ipv4'}]}]:[],warnings:[]};
    },
    async idracAction(action){power=action==='on'?'on':action==='soft'||action==='off'?'off':'on';return {message:'Demo: Aktion simuliert. Keine Hardware angesprochen.'};},
    async guestAction(target){const g=guests.find(g=>g.vmid===target.vmid);if(g){g.status=target.action==='start'||target.action==='reboot'?'running':'stopped';g.cpu=g.status==='running'?.04:0;g.mem=g.status==='running'?g.maxmem*.35:0;g.uptime=0;}return {message:'Demo: Gast-Aktion simuliert.',upid:'UPID:demo:123',node:target.node};},
    async task(){return {status:'stopped',exitstatus:'OK'};}
  };
}
