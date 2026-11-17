import {validateStatus} from './navigation.mjs';
// The scene is decorative; this module only exposes values actually present in snapshots.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=v=>Number.isFinite(v),safe=(v,fallback)=>typeof v==='string'&&v.trim()?v.trim().slice(0,90):fallback;
export function livePreferences(raw={},query=''){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};
 const q=new URLSearchParams(query),pick=(key,values,fallback)=>values.includes(q.get(key))?q.get(key):values.includes(raw[key])?raw[key]:fallback;
 return {scene:pick('scene',['galaxy','neural'],'galaxy'),palette:pick('palette',['aurora','ember','mono'],'aurora'),quality:pick('quality',['auto','eco','high'],'auto'),speed:pick('speed',['slow','normal'],'slow'),tour:q.has('tour')?q.get('tour')!=='0':raw.tour!==false,hud:raw.hud!==false,animate:typeof raw.animate==='boolean'?raw.animate:null};
}
export function liveModel(snapshot,{now=Date.now(),failed=false,poll=15}={}){
 const stale=!snapshot||failed||now-snapshot.timestamp>Math.max(poll,30)*2500;
 const idrac=snapshot?.idrac?.ok?snapshot.idrac.data:null,pve=snapshot?.proxmox?.ok?snapshot.proxmox.data:null;
 const power=stale?'unknown':['on','off'].includes(idrac?.power)?idrac.power:'unknown';
 const nodes=(pve?.nodes||[]),guests=(pve?.guests||[]),online=nodes.filter(n=>n.status==='online');
 const cores=online.filter(n=>finite(n.cpu)&&finite(n.maxcpu)&&n.maxcpu>0),nc=cores.reduce((s,n)=>s+n.maxcpu,0),mem=online.filter(n=>finite(n.mem)&&finite(n.maxmem)&&n.maxmem>0),maxmem=mem.reduce((s,n)=>s+n.maxmem,0);
 const last=snapshot?.history?.at(-1),meterOK=!stale&&power==='on'&&last?.serverPower==='on';
 const model={pveAvailable:!!pve&&!stale,stamp:snapshot?.timestamp??null,stale,power,mode:!snapshot?'waiting':stale?'stale':power==='off'?'off':power!=='on'?'unknown':!pve?'partial':'live',cpu:!stale&&nc?cores.reduce((s,n)=>s+n.cpu*n.maxcpu,0)/nc:null,memory:!stale&&maxmem?mem.reduce((s,n)=>s+n.mem,0)/maxmem:null,usedMemory:!stale&&maxmem?mem.reduce((s,n)=>s+n.mem,0):null,watts:meterOK&&finite(last?.power)?last.power:null,temperature:!stale&&finite(last?.temperature)?last.temperature:null,running:!stale&&pve?guests.filter(g=>g.status==='running').length:null,total:!stale&&pve?guests.length:null,nodes:[],history:!stale?snapshot?.history?.slice(-90)||[]:[],clipped:0};
 model.nodes.push({id:'server',parent:null,kind:'server',label:'PowerEdge R720',status:power,cpu:model.cpu,memory:model.memory,watts:model.watts});
 const visibleNodes=nodes.slice(0,10),ids=new Set(visibleNodes.map(n=>n.node));
 for(const n of visibleNodes)model.nodes.push({id:'node:'+n.node,parent:'server',kind:'node',label:safe(n.node,'Proxmox'),status:stale?'unknown':n.status||'unknown',cpu:!stale&&n.status==='online'&&finite(n.cpu)?n.cpu:null,memory:!stale&&n.status==='online'&&finite(n.mem)&&finite(n.maxmem)&&n.maxmem>0?n.mem/n.maxmem:null});
 const sorted=guests.slice().sort((a,b)=>(b.status==='running')-(a.status==='running')||String(a.name||a.vmid).localeCompare(String(b.name||b.vmid))).slice(0,48);
 for(const g of sorted)model.nodes.push({id:`guest:${g.node}/${g.type}/${g.vmid}`,parent:ids.has(g.node)?'node:'+g.node:'server',kind:g.type==='lxc'?'lxc':'vm',label:safe(g.name,'Gast '+g.vmid),status:stale?'unknown':g.status||'unknown',vmid:g.vmid,node:g.node,type:g.type,cpu:!stale&&g.status==='running'&&finite(g.cpu)?g.cpu:null,memory:!stale&&g.status==='running'&&finite(g.mem)&&g.maxmem>0?g.mem/g.maxmem:null,uptime:!stale&&g.status==='running'&&finite(g.uptime)?g.uptime:null});
 model.clipped=Math.max(0,guests.length-sorted.length)+Math.max(0,nodes.length-visibleNodes.length);
 return model;
}
export function hash(value){let n=2166136261;for(const c of String(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
export function random(seed){let n=seed>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
export function layout(nodes,scene='galaxy'){
 return nodes.map((n,i)=>{if(!i)return {...n,x:0,y:0,z:0,radius:scene==='neural'?38:165};const rng=random(hash(n.id)),angle=i*2.39996323,layer=n.kind==='node'?1:2;
  const radius=layer===1?160:225+rng()*110;
  return {...n,x:Math.cos(angle)*radius,y:(rng()-.5)*(scene==='neural'?280:120),z:Math.sin(angle)*radius*.8,radius:n.kind==='node'?scene==='neural'?20:68:scene==='neural'?11:40+rng()*13};
 });
}
export function observedChanges(previous,next){
 if(!previous)return ['Erste Momentaufnahme empfangen'];
 const lines=[];if(!next.stale&&previous.pveAvailable!==next.pveAvailable)lines.push(next.pveAvailable?'Proxmox-Daten wieder verfügbar':'Proxmox-Daten momentan nicht verfügbar');if(previous.power!==next.power)lines.push(next.power==='off'?'R720 ausgeschaltet · Energiezählung pausiert':next.power==='on'?'R720 eingeschaltet':'R720-Status nicht bestätigt');
 const old=new Map(previous.nodes.map(n=>[n.id,n]));
 for(const n of next.nodes){const p=old.get(n.id);if(p&&p.status!==n.status&&n.kind!=='server')lines.push(n.label+' · '+statusLabel(n.status));}
 return lines.slice(0,5);
}
export const statusLabel=value=>({on:'Eingeschaltet',off:'Ausgeschaltet',online:'Online',offline:'Offline',running:'Läuft',stopped:'Gestoppt',unknown:'Nicht bestätigt'})[value]||safe(value,'Nicht bestätigt');
// One scheduled request at a time; visibility and retries never create parallel poll loops.
export function createLivePoller(load,{success=()=>{},failure=()=>{},interval=()=>15000,schedule=setTimeout,cancel=clearTimeout}={}){
 let timer=null,running=false,active=false,failures=0,generation=0;
 const clear=()=>{if(timer!==null)cancel(timer);timer=null;};
 async function run(){if(!active||running)return;clear();running=true;const token=generation;
  try{const result=await load();if(active&&token===generation){failures=0;success(result);}}
  catch(err){if(active&&token===generation){failures++;failure(err);}}
  finally{running=false;if(active){if(token!==generation)timer=schedule(run,0);else timer=schedule(run,Math.min(120000,interval()*2**Math.min(failures,3)));}}
 }
 return {start(){if(active)return;active=true;generation++;run();},stop(){active=false;generation++;clear();},refresh(){if(active&&!running)run();},get pending(){return running;}};
}

export function validateLiveSnapshot(value){
 const s=validateStatus(value),p=s.proxmox;
 const validNode=n=>n&&typeof n.node==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(n.node);
 if(s.history.some(h=>!h||!finite(h.time))||p.ok&&(!p.data.nodes.every(validNode)||!p.data.guests.every(g=>validNode(g)&&['qemu','lxc'].includes(g.type)&&Number.isInteger(g.vmid)&&g.vmid>=100)))throw new Error('Geräteantwort ist unvollständig. Letzte Werte werden nicht als Live-Daten verwendet.');
 return s;
}
export function validateLiveEnergy(r){
 if(!r||!r.summary||!r.tariff||!r.range||typeof r.timeZone!=='string'||typeof r.range.to!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.range.to)||!['kwh','cost','costedSeconds'].every(k=>finite(r.summary[k])&&r.summary[k]>=0)||!finite(r.generatedAt))throw new Error('Energiejournal ist unvollständig.');
 try{new Intl.DateTimeFormat('de-DE',{timeZone:r.timeZone}).format(0);}catch{throw new Error('Zeitzone im Energiejournal ist ungültig.');}
 return r;
}

// Place the actual measured label rectangle, not an assumed tiny text box.
export function placeNodeLabel(anchor,size,bounds,placed=[]){
 if(!anchor?.visible||![anchor.x,anchor.y,size.width,size.height].every(Number.isFinite)||size.width<=0||size.height<=0)return null;
 const {x,y}=anchor,{width,height}=size,gap=14,options=[{x:x+gap,y:y-height/2},{x:x-width-gap,y:y-height/2},{x:x-width/2,y:y-height-gap},{x:x-width/2,y:y+gap}];
 for(const p of options){const b={...p,width,height};if(b.x<bounds.left||b.y<bounds.top||b.x+width>bounds.right||b.y+height>bounds.bottom)continue;
  if(placed.some(a=>b.x<a.x+a.width+10&&b.x+width+10>a.x&&b.y<a.y+a.height+8&&b.y+height+8>a.y))continue;
  return b;
 }
 return null;
}
