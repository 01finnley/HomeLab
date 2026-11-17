// Color conversions describe reported lamp settings, never a physical color measurement.
export const deviceDefinitions=Object.freeze([
 {id:'wiz',label:'WiZ Lichterkette',brand:'WiZ',placement:'Fußleiste · rundum',orbit:'LOWER ORBIT',form:'ribbon'},
 {id:'hue',label:'Hue Wolkendecke',brand:'Philips Hue',placement:'Decke · unter den Wolken',orbit:'CLOUD CANOPY',form:'cloud'},
 {id:'tapo',label:'Tapo L530',brand:'Tapo',placement:'Decke · mittig',orbit:'CENTRAL LIGHT',form:'bulb'},
 {id:'lsc',label:'LSC Smart Panels',brand:'LSC Smart Connect',placement:'Unter der Leinwand · 6 Panels',orbit:'SCREEN SPECTRUM',form:'panels'}
]);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function hsvToRgb(h,s,v=100){s=clamp(s,0,100)/100;v=clamp(v,0,100)/100;const k=n=>(n+h/60)%6,f=n=>v*(1-s*Math.max(0,Math.min(k(n),4-k(n),1)));return [f(5),f(3),f(1)].map(x=>Math.round(x*255));}
export function rgbToHsv(rgb){const [r,g,b]=rgb.map(x=>x/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=!d?0:max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;return [Math.round((h*60+360)%360),Math.round(max?d/max*100:0),Math.round(max*100)];}
export function kelvinToRgb(k){const t=clamp(k,1000,10000)/100;return [t<=66?255:329.698727446*Math.pow(t-60,-.1332047592),t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*Math.pow(t-60,-.0755148492),t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307].map(x=>Math.round(clamp(x,0,255)));}
export function colorHex(rgb){return Array.isArray(rgb)&&rgb.length===3?'#'+rgb.map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join(''):'#9cabbc';}
export function hexColor(value){return /^#[0-9a-f]{6}$/i.test(value)?[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)):null;}
export function validateDevices(r){
 if(!r||r.version!==1||!Number.isFinite(r.generatedAt)||!Array.isArray(r.devices)||![3,4].includes(r.devices.length)||new Set(r.devices.map(d=>d.id)).size!==r.devices.length)throw new Error('Gerätedaten unvollständig. Erneut verbinden.');
 if(r.devices.length===3&&!['wiz','hue','tapo'].every(id=>r.devices.some(d=>d.id===id)))throw Error('Gerätedaten unvollständig.');
 for(const d of r.devices){if(!deviceDefinitions.some(x=>x.id===d.id)||!['online','offline','unconfigured','dependency','auth','error','waiting'].includes(d.availability)||!d.state||!(d.state.on===null||typeof d.state.on==='boolean')||!(d.state.rgb===null||Array.isArray(d.state.rgb)&&d.state.rgb.length===3&&d.state.rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255))||!(d.state.brightness===null||Number.isFinite(d.state.brightness)&&d.state.brightness>=1&&d.state.brightness<=100)||!d.capabilities||['power','brightness','rgb','temperature'].some(k=>typeof d.capabilities[k]!=='boolean'))throw new Error('Ungültiger Gerätestatus. Erneut verbinden.');}
 return r;
}
export function deviceNodes(report,{failed=false,now=Date.now()}={}){
 return deviceDefinitions.map(def=>{const d=report?.devices.find(d=>d.id===def.id),fresh=!!d&&d.availability==='online'&&!failed&&Number.isFinite(d.sampledAt)&&now-d.sampledAt<30000;
  return {...def,id:'device:'+def.id,deviceID:def.id,kind:'smart-light',parent:null,status:fresh?(d.state.on?'on':'off'):'unknown',light:fresh&&d.state.on===true,color:fresh?d.state.rgb:null,brightness:fresh?d.state.brightness:null,availability:d?.availability||'waiting',selected:false};});
}
export function deviceStatus(d,{failed=false,now=Date.now()}={}){if(failed)return 'Verbindung zum Mac unterbrochen';if(!d)return 'Status wird geladen';if(d.availability==='online'&&(!d.sampledAt||now-d.sampledAt>=30000))return 'Letzter Stand · wird geprüft';return d.availability==='online'?d.state.on?'Eingeschaltet':'Ausgeschaltet':d.message||'Nicht verbunden';}

export function mergeDevices(previous,next){if(!previous)return next;return {...next,devices:next.devices.map(d=>{const old=previous.devices.find(p=>p.id===d.id);return old&&(old.checkedAt??0)>(d.checkedAt??0)?old:d;})};}
