import { ServiceError } from './errors.mjs';
export function guestIdentity(input) {
  const {node,type}=input;
  const raw=input.vmid;
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(node||'') || !['qemu','lxc'].includes(type) || !/^\d+$/.test(String(raw)) || !Number.isSafeInteger(Number(raw)) || Number(raw)<100 || Number(raw)>999999999)throw new ServiceError('Ungültiges Gast-Ziel.',400);
  return {node,type,vmid:Number(raw)};
}
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>obj?.[k]!==undefined&&['string','number','boolean'].includes(typeof obj[k])).map(k=>[k,obj[k]]));
export function safeGuestConfig(config={}) {
  // Never forward raw config (cloud-init passwords, SSH keys, scripts, arguments).
  const result=pick(config,['name','hostname','cores','sockets','vcpus','memory','balloon','swap','ostype','bios','machine','onboot','protection','template','tags']);
  result.agent=typeof config.agent==='string' ? /(^|,)(1|enabled=1)(,|$)/.test(config.agent) : config.agent===1;
  result.disks=[];result.networks=[];
  for(const [key,value] of Object.entries(config)){
    if(typeof value!=='string')continue;
    if(/^(scsi|sata|virtio|ide|efidisk|tpmstate|mp)\d+$/.test(key)||key==='rootfs'){
      const parts=value.split(',');const options=Object.fromEntries(parts.slice(1).map(p=>p.split('=')));
      result.disks.push({device:key,volume:parts[0],...pick(options,['size','backup','ro','ssd','discard'])});
    }
    if(/^net\d+$/.test(key)){
      const pairs=Object.fromEntries(value.split(',').map(p=>p.split('=')));
      const nic={device:key,...pick(pairs,['name','bridge','ip','ip6','gw','gw6','hwaddr','tag','firewall','link_down'])};
      const model=['virtio','e1000','e1000e','rtl8139','vmxnet3'].find(k=>pairs[k]);if(model){nic.model=model;nic.hwaddr=pairs[model];}
      result.networks.push(nic);
    }
  }
  return result;
}
export function safeGuestStatus(status={}) {return pick(status,['name','status','qmpstatus','cpu','cpus','maxcpu','mem','maxmem','disk','maxdisk','uptime','netin','netout','diskread','diskwrite','template','lock']);}
export function safeRRD(data=[]) {return Array.isArray(data)?data.slice(-90).map(row=>Object.fromEntries(['time','cpu','mem','maxmem','netin','netout','diskread','diskwrite'].filter(k=>Number.isFinite(row[k])).map(k=>[k,row[k]]))):[];}
export function safeInterfaces(data={}) {
  const rows=Array.isArray(data.result)?data.result:[];
  return rows.filter(n=>n.name!=='lo').map(n=>({name:String(n.name||''),mac:String(n['hardware-address']||''),addresses:(Array.isArray(n['ip-addresses'])?n['ip-addresses']:[]).filter(a=>!String(a['ip-address']).startsWith('127.')&&a['ip-address']!=='::1').map(a=>({address:String(a['ip-address']||''),prefix:a.prefix,type:String(a['ip-address-type']||'')}))}));
}
