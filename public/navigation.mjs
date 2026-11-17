export const primaryNavigation=Object.freeze([
 {route:'home',group:'home',label:'Home',icon:'home'},
 {route:'overview',group:'server',label:'Server',icon:'server'},
 {route:'proxmox',group:'services',label:'Dienste',icon:'layers'},
 {route:'energy',group:'energy',label:'Energie',icon:'bolt'}
]);
export const routeGroups=Object.freeze({home:'home',activity:'home',settings:'home',overview:'server',hardware:'server',monitor:'server',proxmox:'services',energy:'energy'});
export const needsStatus=route=>['overview','hardware','monitor','proxmox','activity'].includes(route);
export function resolveRoute(hash=''){
 const value=hash.replace(/^#/,'');
 if(value.startsWith('guest/')){
  const parts=value.split('/'),[,node,type,id]=parts;
  if(parts.length===4&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(node)&&['qemu','lxc'].includes(type)&&/^\d+$/.test(id)&&+id>=100&&+id<=999999999)return {tab:'proxmox',group:'services',guest:{node,type,vmid:+id}};
 }
 const tab=Object.hasOwn(routeGroups,value)?value:'home';
 return {tab,group:routeGroups[tab],guest:null};
}
// Preserve successful values during refresh and coalesce only this resource's requests.
export function createResource(load,{now=Date.now,ttl=()=>15000}={}){
 let value=null,error=null,pending=null,loadedAt=null;
 const snapshot=()=>({value,error,pending:!!pending,loadedAt,stale:loadedAt===null||now()-loadedAt>=ttl()});
 const get=({force=false}={})=>{
  if(pending)return pending;
  if(value!==null&&!force&&!snapshot().stale)return Promise.resolve(value);
  pending=Promise.resolve().then(load).then(result=>{value=result;error=null;loadedAt=now();return result;}).catch(err=>{error=err;throw err;}).finally(()=>{pending=null;});
  return pending;
 };
 return {load:get,snapshot};
}
export function validateStatus(s){
 const valid=s&&Number.isFinite(s.timestamp)&&Array.isArray(s.history)&&typeof s.idrac?.ok==='boolean'&&typeof s.proxmox?.ok==='boolean';
 const idrac=!s?.idrac?.ok||s.idrac.data&&['sensors','events','warnings'].every(key=>Array.isArray(s.idrac.data[key]));
 const pve=!s?.proxmox?.ok||s.proxmox.data&&['nodes','guests','storage','nodeDetails'].every(key=>Array.isArray(s.proxmox.data[key]));
 if(!valid||!idrac||!pve)throw new Error('Statusantwort ist unvollständig. In dieser Kategorie erneut versuchen.');
 return s;
}
