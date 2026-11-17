export const DEFAULT_SCREEN=Object.freeze([{x:.15,y:.15},{x:.85,y:.15},{x:.85,y:.85},{x:.15,y:.85}]);
// A starting suggestion from the user's supplied photo, never an automatic calibration.
export const PHOTO_SCREEN=Object.freeze([{x:.187,y:.195},{x:.614,y:.28},{x:.616,y:.696},{x:.184,y:.749}]);
export function validScreen(points){
 if(!Array.isArray(points)||points.length!==4||points.some(p=>!p||Object.keys(p).some(k=>!['x','y'].includes(k))||!['x','y'].every(k=>typeof p[k]==='number'&&Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1)))return false;
 let area=0;for(let i=0;i<4;i++){const a=points[i],b=points[(i+1)%4],c=points[(i+2)%4];if(Math.hypot(b.x-a.x,b.y-a.y)<.03||(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<.002)return false;area+=a.x*b.y-b.x*a.y;}
 return area/2>=.02&&area/2<=.95;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function ambilightSettings(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['roi','frameAspect','maxBrightness','smoothingMS','saturation','followBrightness'].includes(k)))throw Error('Ungültige Ambilight-Einstellung.');
 const defaults={roi:DEFAULT_SCREEN,frameAspect:null,maxBrightness:45,smoothingMS:350,saturation:120,followBrightness:true},s={...defaults,...value};
 if(!validScreen(s.roi)||s.frameAspect!==null&&!(typeof s.frameAspect==='number'&&Number.isFinite(s.frameAspect)&&s.frameAspect>=.5&&s.frameAspect<=3)||!Number.isInteger(s.maxBrightness)||s.maxBrightness<5||s.maxBrightness>100||!Number.isInteger(s.smoothingMS)||s.smoothingMS<100||s.smoothingMS>1500||!Number.isInteger(s.saturation)||s.saturation<50||s.saturation>180||typeof s.followBrightness!=='boolean')throw Error('Leinwand-Ecken, Helligkeit oder Farbübergänge prüfen.');
 return {...s,roi:s.roi.map(p=>({...p}))};
}
export function colourTarget(sample,settings){
 if(!sample||!Array.isArray(sample.rgb)||sample.rgb.length!==3||!sample.rgb.every(n=>Number.isFinite(n)&&n>=0&&n<=255)||!Number.isFinite(sample.luma)||sample.luma<0||sample.luma>1)throw Error('Ungültige Farbauswertung.');
 const rgb=sample.rgb.map(n=>n/255),luma=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 const saturated=rgb.map(n=>clamp(luma+(n-luma)*settings.saturation/100,0,1)),peak=Math.max(...saturated);
 return {rgb:peak<.01?[255,255,255]:saturated.map(n=>Math.round(n/peak*255)),brightness:Math.round(clamp(settings.followBrightness?settings.maxBrightness*Math.pow(sample.luma,.55):settings.maxBrightness,1,settings.maxBrightness)),dark:sample.luma<.008};
}
export function smoothColour(previous,target,deltaMS,tau){
 if(!previous)return {...target,rgb:[...target.rgb]};
 const alpha=1-Math.exp(-clamp(deltaMS,1,1500)/tau),linear=n=>Math.pow(n/255,2.2),srgb=n=>Math.round(Math.pow(clamp(n,0,1),1/2.2)*255);
 // During black frames keep the hue and ease brightness down rather than flashing white.
 const rgb=target.dark?[...previous.rgb]:target.rgb.map((n,i)=>srgb(linear(previous.rgb[i])+(linear(n)-linear(previous.rgb[i]))*alpha));
 return {rgb,brightness:clamp(Math.round(previous.brightness+(target.brightness-previous.brightness)*alpha),1,100),dark:target.dark};
}
export function ambilightLabel(report){return report?.active?'Beamer-Ambilight aktiv':report?.phase==='fault'?'Ambilight prüfen':'Ambilight aus';}
