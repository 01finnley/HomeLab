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
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['roi','frameAspect','maxBrightness','smoothingMS','saturation','followBrightness','samplingMode','whiteBalance','panels'].includes(k)))throw Error('Ungültige Ambilight-Einstellung.');
 const defaults={roi:DEFAULT_SCREEN,frameAspect:null,maxBrightness:45,smoothingMS:350,saturation:145,followBrightness:true,samplingMode:'vivid',whiteBalance:[1,1,1],panels:false},s={...defaults,...value};
 if(!validScreen(s.roi)||s.frameAspect!==null&&!(typeof s.frameAspect==='number'&&Number.isFinite(s.frameAspect)&&s.frameAspect>=.5&&s.frameAspect<=3)||!Number.isInteger(s.maxBrightness)||s.maxBrightness<5||s.maxBrightness>100||!Number.isInteger(s.smoothingMS)||s.smoothingMS<100||s.smoothingMS>1500||!Number.isInteger(s.saturation)||s.saturation<50||s.saturation>180||typeof s.followBrightness!=='boolean'||!['vivid','average'].includes(s.samplingMode)||typeof s.panels!=='boolean'||!Array.isArray(s.whiteBalance)||s.whiteBalance.length!==3||!s.whiteBalance.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=.33&&n<=3))throw Error('Leinwand-Ecken, Helligkeit oder Farbübergänge prüfen.');
 return {...s,roi:s.roi.map(p=>({...p})),whiteBalance:[...s.whiteBalance]};
}
export function colourTarget(sample,settings){
 if(!sample||!Array.isArray(sample.rgb)||sample.rgb.length!==3||!sample.rgb.every(n=>Number.isFinite(n)&&n>=0&&n<=255)||!Number.isFinite(sample.luma)||sample.luma<0||sample.luma>1)throw Error('Ungültige Farbauswertung.');
 const chosen=settings.samplingMode==='vivid'&&Array.isArray(sample.vivid)?sample.vivid:sample.rgb;
 const rgb=chosen.map(n=>n/255),max=Math.max(...rgb),min=Math.min(...rgb),delta=max-min;
 let hue=delta===0?0:max===rgb[0]?((rgb[1]-rgb[2])/delta+6)%6:max===rgb[1]?(rgb[2]-rgb[0])/delta+2:(rgb[0]-rgb[1])/delta+4;
 const saturation=clamp((max?delta/max:0)*settings.saturation/100,0,1),chroma=saturation,x=chroma*(1-Math.abs(hue%2-1)),m=1-chroma;
 const sectors=[[chroma,x,0],[x,chroma,0],[0,chroma,x],[0,x,chroma],[x,0,chroma],[chroma,0,x]],out=sectors[Math.floor(hue)%6].map(n=>Math.round((n+m)*255));
 return {rgb:max<.01?[255,255,255]:out,brightness:Math.round(clamp(settings.followBrightness?settings.maxBrightness*Math.pow(sample.luma,.55):settings.maxBrightness,1,settings.maxBrightness)),dark:sample.luma<.008};
}
export function smoothColour(previous,target,deltaMS,tau){
 if(!previous)return {...target,rgb:[...target.rgb]};
 const alpha=1-Math.exp(-clamp(deltaMS,1,1500)/tau),linear=n=>Math.pow(n/255,2.2),srgb=n=>Math.round(Math.pow(clamp(n,0,1),1/2.2)*255);
 // During black frames keep the hue and ease brightness down rather than flashing white.
 const rgb=target.dark?[...previous.rgb]:target.rgb.map((n,i)=>srgb(linear(previous.rgb[i])+(linear(n)-linear(previous.rgb[i]))*alpha));
 return {rgb,brightness:clamp(Math.round(previous.brightness+(target.brightness-previous.brightness)*alpha),1,100),dark:target.dark};
}
export function ambilightLabel(report){return report?.active?(report.phase==='waiting'?'Verbindung wird wiederhergestellt':'Beamer-Ambilight aktiv'):report?.phase==='fault'?'Ambilight prüfen':'Ambilight aus';}

export function whiteBalanceFrom(sample){
 const rgb=sample?.rawRGB||sample?.rgb;if(!Array.isArray(rgb)||rgb.length!==3||!rgb.every(n=>Number.isFinite(n)&&n>=20&&n<=250))throw Error('Ein gleichmäßig weißes, ausreichend helles Bild auf der Leinwand anzeigen. Überbelichtung vermeiden.');
 const reference=rgb.reduce((a,b)=>a+b,0)/3;return rgb.map(n=>Math.round(clamp(reference/n,.33,3)*1000)/1000);
}
// The native helper supplies only a tiny, rectified pixel grid over its private pipe.
// Saturated highlights receive more weight than a low-chroma camera colour cast.
export function analysePixels(bytes,width,height,whiteBalance=[1,1,1]){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8||width>128||height>128||bytes.length!==width*height*4||!Array.isArray(whiteBalance)||whiteBalance.length!==3||!whiteBalance.every(n=>Number.isFinite(n)&&n>=.33&&n<=3))throw Error('Ungültiges Farbraster.');
 const region=(top,bottom)=>{
  const rows=[Math.floor(top*height),Math.ceil(bottom*height)],sum=[0,0,0],raw=[0,0,0],hist=new Float64Array(24),items=[];let count=0,luma=0,coloured=0,total=0;
  for(let y=rows[0];y<rows[1];y++)for(let x=0;x<width;x++){
   const i=(y*width+x)*4,base=[bytes[i]/255,bytes[i+1]/255,bytes[i+2]/255],rgb=base.map((v,k)=>clamp(v*whiteBalance[k],0,1)),max=Math.max(...rgb),min=Math.min(...rgb),delta=max-min;total++;luma+=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
   if(max<.04)continue;count++;for(let k=0;k<3;k++){sum[k]+=rgb[k]**2.2;raw[k]+=base[k]**2.2;}
   const saturation=max?delta/max:0;if(saturation<.28||delta<.08||max<.08)continue;
   const hue=((max===rgb[0]?(rgb[1]-rgb[2])/delta:max===rgb[1]?(rgb[2]-rgb[0])/delta+2:(rgb[0]-rgb[1])/delta+4)+6)%6*60,bin=Math.floor(hue/15)%24,weight=saturation**3*max**1.5;
   hist[bin]+=weight;coloured++;items.push({rgb,bin,weight});
  }
  const fromLinear=(a,n)=>a.map(v=>n?Math.round((v/n)**(1/2.2)*255):0),average=fromLinear(sum,count),rawRGB=fromLinear(raw,count);
  let chosen=0,best=0;for(let i=0;i<24;i++){const score=hist[i]+hist[(i+1)%24]*.65+hist[(i+23)%24]*.65;if(score>best){best=score;chosen=i;}}
  let vivid=average;if(coloured>=Math.max(4,total*.025)&&best>0){const values=[0,0,0];let weight=0;for(const item of items){const d=Math.min((item.bin-chosen+24)%24,(chosen-item.bin+24)%24);if(d>2)continue;for(let k=0;k<3;k++)values[k]+=item.rgb[k]**2.2*item.weight;weight+=item.weight;}vivid=fromLinear(values,weight);}
  return {rgb:average,rawRGB,vivid,luma:total?luma/total:0,coverage:total?count/total:0,colouredFraction:total?coloured/total:0};
 };
 return {...region(0,1),zones:{wiz:region(0,.65),lsc:region(.55,1)}};
}
