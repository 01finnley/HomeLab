import fs from 'node:fs';
import path from 'node:path';
import {allowedIP} from './network.mjs';
export function readServices(file,root){
 if(!file)return [];
 const content=fs.readFileSync(path.resolve(root,file),'utf8');if(content.length>100000)throw new Error('SERVICES_FILE zu groß.');
 const entries=JSON.parse(content);if(!Array.isArray(entries)||entries.length>100)throw new Error('SERVICES_FILE muss eine Liste mit maximal 100 Einträgen sein.');
 return entries.map(e=>{
  if(!e||!Number.isInteger(e.vmid)||e.vmid<100||e.vmid>999999999||typeof e.label!=='string'||!e.label.trim()||e.label.length>60)throw new Error('Ungültiger Service-Eintrag.');
  const url=new URL(e.url);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||!allowedIP(url.hostname,['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','100.64.0.0/10']))throw new Error('Service-URLs müssen private IPv4-HTTP(S)-Adressen ohne Zugangsdaten oder Query verwenden.');
  if(e.node&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(e.node))throw new Error('Ungültiger Service-Node.');
  if(e.type&&!['qemu','lxc'].includes(e.type))throw new Error('Ungültiger Service-Typ.');
  return {vmid:e.vmid,label:e.label.trim(),url:url.href,...(e.node?{node:e.node}:{}),...(e.type?{type:e.type}:{})};
 });
}
