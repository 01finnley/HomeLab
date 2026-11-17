import {hash,clamp} from './live-data.mjs';
export const flightTiming=Object.freeze({arrival:.22,departure:.78});
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),point=n=>[n?.x||0,n?.y||0,n?.z||0];
function curve(a,b,c,d,t){const q=1-t;return a.map((v,i)=>q*q*q*v+3*q*q*t*b[i]+3*q*t*t*c[i]+t*t*t*d[i]);}
function filePose(node,t,width,zoom){const p=point(node),distance=(width<700?118:91)*zoom,angle=(hash(node.id)%628)/100+(t*t*(3-2*t))*.24;
 return {eye:[p[0]+Math.sin(angle)*distance*.42,p[1]+Math.cos(angle)*distance*.28,p[2]+distance],target:p.map((v,i)=>v+(width<700?[0,-distance*.3,0]:[distance*.3,0,0])[i])};}
// Both halves sample the same curve, crossing its midpoint without braking.
function transfer(from,to,t,width,zoom){const a=filePose(from,1,width,zoom),d=filePose(to,0,width,zoom),delta=point(to).map((v,i)=>v-point(from)[i]),length=Math.hypot(delta[0],delta[1]),bend=Math.min(52,12+length*.13),side=hash(from.id+'>'+to.id)%2?1:-1;
 const normal=length>1?[-delta[1]/length*side,delta[0]/length*side,0]:[side,0,0];
 const b=mix(a.eye,d.eye,.28).map((v,i)=>v+normal[i]*bend),c=mix(a.eye,d.eye,.72).map((v,i)=>v+normal[i]*bend);
 // Dip into the stellar disk, then rise into the next file's reading orbit.
 b[2]=Math.min(a.eye[2],d.eye[2])-48*zoom;c[2]=b[2];
 const u=t*t*t*(t*(t*6-15)+10),eye=curve(a.eye,b,c,d.eye,u);
 return {eye,target:mix(a.target,d.target,u)};
}
export function beginFlight({node,next,eye,target,time=0,duration=18,previous=null}){
 const incoming=previous?.next?.id===node.id&&Math.abs(time-previous.startedAt-previous.duration)<.5?previous.node:null;
 return {node,next:next||node,incoming,fromEye:eye.slice(),fromTarget:target.slice(),startedAt:incoming?previous.startedAt+previous.duration:time,duration:Number.isFinite(duration)&&duration>0?clamp(duration,6,120):18};
}
export function sampleFlight(plan,time,width=1280,zoom=1){
 const t=clamp((time-plan.startedAt)/plan.duration,0,1),{arrival,departure}=flightTiming;
 if(t<arrival){
  if(plan.incoming)return {...transfer(plan.incoming,plan.node,.5+t/(arrival*2),width,zoom),phase:'arrival',progress:t,reveal:t>arrival*.66};
  const end=filePose(plan.node,0,width,zoom),p=point(plan.node),a=plan.fromEye,b=mix(a,end.eye,.35),c=[p[0]-30,p[1]+22,end.eye[2]+12],u=t/arrival,s=u*u*(3-2*u);
  return {eye:curve(a,b,c,end.eye,s),target:mix(plan.fromTarget,end.target,s),phase:'arrival',progress:t,reveal:t>arrival*.66};
 }
 if(t<departure)return {...filePose(plan.node,(t-arrival)/(departure-arrival),width,zoom),phase:'reading',progress:t,reveal:true};
 return {...transfer(plan.node,plan.next,(t-departure)/((1-departure)*2),width,zoom),phase:'departure',progress:t,reveal:t<departure+.045};
}
