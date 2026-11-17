import {buildRoomModel,roomAnchors,roomCameraAnchors} from './room-model.mjs';
import {random,hash} from './live-data.mjs';
const positions={lsc:{x:-125,y:0,z:-30,radius:75},wiz:{x:-95,y:-125,z:48,radius:130},hue:{x:100,y:140,z:-55,radius:135},tapo:{x:105,y:6,z:125,radius:48}};
// An abstract light installation: no walls, floor plan, or inferred room dimensions.
function abstractDevicesGeometry(nodes,{count=8000}={}){
 const entities=nodes.map(n=>({...n,...positions[n.deviceID]})),points=[],lines=[],rng=random(24062024);
 const point=(p,color,size,alpha,center=p)=>points.push(...p,...center,...color,size,alpha,-100);
 const segment=(a,b,color,phase=0)=>lines.push(...a,...color,phase,0,...b,...color,phase+.01,0);
 for(let i=0;i<Math.min(1400,Math.floor(count*.15));i++){const p=[(rng()-.5)*1650,(rng()-.5)*1150,(rng()-.5)*1600];point(p,[.34,.4,.51],.4+rng()*.7,.1+rng()*.2);}
 for(const n of entities){const color=n.light&&n.color?n.color.map(x=>x/255):[.36,.4,.47],intensity=n.light&&Array.isArray(n.color)?(.3+(n.brightness??50)/100*.7):.1,center=[n.x,n.y,n.z],rand=random(hash(n.id));
  if(n.deviceID==='wiz'){
   for(let band=0;band<3;band++)for(let i=0;i<480;i++){const a=i/480*Math.PI*2,r=197+band*6,p=[n.x+Math.cos(a)*r,n.y+Math.sin(a)*22+Math.sin(a*3+band)*5,n.z+Math.sin(a)*92];point(p,color,band===1?5.2:2.4,intensity*(band===1?.95:.38));if(i%3===0){const b=(i+3)/480*Math.PI*2;segment(p,[n.x+Math.cos(b)*r,n.y+Math.sin(b)*22+Math.sin(b*3+band)*5,n.z+Math.sin(b)*92],color.map(x=>x*intensity*.8),i/480);}}
   for(let i=0;i<Math.min(900,count*.12);i++){const a=rand()*Math.PI*2,r=185+rand()*40;point([n.x+Math.cos(a)*r,n.y+(rand()-.5)*20,n.z+Math.sin(a)*85],color,2+rand()*7,intensity*.14);}
  }else if(n.deviceID==='lsc'){for(let j=0;j<6;j++){const x=n.x+(j-2.5)*24;for(let k=0;k<80;k++)point([x+(rand()-.5)*19,n.y+(rand()-.5)*19,n.z],color,2+rand()*3,intensity*.65);point([x,n.y,n.z],color,50,intensity*.28);}}else if(n.deviceID==='hue'){
   const amount=Math.min(2000,Math.floor(count*.24));for(let i=0;i<amount;i++){const a=rand()*Math.PI*2,r=Math.sqrt(rand())*145,p=[n.x+Math.cos(a)*r,n.y+Math.sin(a)*r*.27+Math.sin(r*.045)*14,n.z+(rand()-.5)*90];point(p,color,7+rand()*23,n.light?intensity*.06:.085);}
   for(let i=0;i<120;i++){const a=i/120*Math.PI*2,b=(i+1)/120*Math.PI*2;segment([n.x+Math.cos(a)*151,n.y+Math.sin(a)*38,n.z-12],[n.x+Math.cos(b)*151,n.y+Math.sin(b)*38,n.z-12],[.25,.29,.36],i/120);}
  }else{
   const amount=Math.min(1800,Math.floor(count*.2));for(let i=0;i<amount;i++){const a=rand()*Math.PI*2,z=rand()*2-1,r=39*Math.sqrt(1-z*z),p=[n.x+Math.cos(a)*r,n.y+z*43,n.z+Math.sin(a)*r];point(p,color,.7+rand()*2.4,intensity*.65);}
   point(center,color,150,intensity*.34);point(center,color,38,intensity*.8);point(center,[.9,.94,1],6,intensity*.85);
   for(let ring=0;ring<3;ring++)for(let i=0;i<150;i++){const a=i/150*Math.PI*2,b=(i+1)/150*Math.PI*2,r=63+ring*17;segment([n.x+Math.cos(a)*r,n.y+Math.sin(a)*r*.35,n.z+Math.sin(a)*r*.7],[n.x+Math.cos(b)*r,n.y+Math.sin(b)*r*.35,n.z+Math.sin(b)*r*.7],color.map(x=>x*intensity*.65),i/150);}
  }
  point(center,color,5,n.light?1:.22);
 }
 return {entities,points:new Float32Array(points),lines:new Float32Array(lines),devices:true};
}

export function devicesGeometry(nodes,{count=8000,roomMode='room',roomCeiling=true,quality='auto'}={}){
 if(roomMode==='cosmos'){const geometry=abstractDevicesGeometry(nodes.filter(n=>n.kind!=='camera'),{count});geometry.entities.push(...nodes.filter(n=>n.kind==='camera').map((n,i)=>({...n,x:160+i*55,y:50+i*70,z:-120,radius:12})));return geometry;}
 const room=buildRoomModel(nodes,{ceiling:roomCeiling,quality}),entities=nodes.map(n=>({...n,...(n.kind==='camera'?roomCameraAnchors[n.cameraID]:roomAnchors[n.deviceID])})),points=[];
 for(const n of entities){if(!n.light||!Array.isArray(n.color))continue;const a=roomAnchors[n.deviceID],p=[a.x,a.y,a.z],c=n.color.map(v=>v/255),power=Math.sqrt((n.brightness??50)/100);for(const [size,alpha] of n.deviceID==='tapo'?[[96,.18],[19,.5],[6,.9]]:[[20,.15],[4,.5]])points.push(...p,...p,...c,size,alpha*power,-100);}
 return {entities,points:new Float32Array(points),lines:new Float32Array(),devices:true,room};
}
