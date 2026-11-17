// A periodic C1-continuous camera path. All positions use the existing room's model units.
export const ROOM_TOUR_SECONDS=104;
const keys=[
 {eye:[470,390,470],target:[0,-12,0],focus:'wiz'},
 {eye:[315,185,185],target:[-85,-75,5],focus:'wiz'},
 {eye:[125,75,30],target:[-124,-75,0],focus:'lsc'},
 {eye:[110,94,58],target:[-22,53,-5],focus:'tapo'},
 {eye:[122,78,-32],target:[-15,-28,152],focus:'tapo'},
 {eye:[250,205,-65],target:[38,-66,-121],focus:'wiz'},
 {eye:[335,340,-20],target:[-45,85,-25],focus:'hue'},
 {eye:[450,440,220],target:[0,-10,0],focus:'hue'},
 {eye:[510,380,535],target:[0,-15,12],focus:'wiz'}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const spline=(a,b,c,d,t)=>a.map((_,i)=>.5*((2*b[i])+(-a[i]+c[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(-a[i]+3*b[i]-3*c[i]+d[i])*t*t*t));
export function roomTourPose(seconds,{width=1440,height=900}={}){
 const t=((Number.isFinite(seconds)?seconds:0)%ROOM_TOUR_SECONDS+ROOM_TOUR_SECONDS)%ROOM_TOUR_SECONDS/ROOM_TOUR_SECONDS*keys.length,index=Math.floor(t),u=t-index;
 const at=n=>keys[(n+keys.length)%keys.length],eye=spline(at(index-1).eye,at(index).eye,at(index+1).eye,at(index+2).eye,u),target=spline(at(index-1).target,at(index).target,at(index+1).target,at(index+2).target,u);
 // Narrow portrait screens keep the subject in frame without changing the path's timing.
 const aspect=Math.max(.25,width/Math.max(1,height)),fit=clamp(1/aspect,.96,2.05);
 const fitted=eye.map((v,i)=>target[i]+(v-target[i])*fit);fitted[1]=Math.max(65,fitted[1]);
 return {eye:fitted,target,focus:at(index).focus,progress:t/keys.length};
}
export function roomPresenceModel(value,{now=Date.now()}={}){
 const fresh=value?.enabled===true&&Number.isFinite(value.checkedAt)&&now-value.checkedAt>=-5000&&now-value.checkedAt<=Math.max(6500,(value.intervalMS||1000)*4);
 const state=fresh&&['present','likely','empty','checking'].includes(value.occupancy)?value.occupancy:'unknown';
 const positions=state==='present'&&Array.isArray(value.positions)?value.positions.filter(p=>p&&['x','z','confidence'].every(k=>Number.isFinite(p[k]))&&Math.abs(p.x)<=155&&Math.abs(p.z)<=175&&p.confidence>=.3&&p.confidence<=1).slice(0,4).map(p=>({x:p.x,z:p.z,confidence:p.confidence})):[];
 return {state,positions,demo:value?.demo===true,label:{present:'Person im Raum',likely:'Anwesenheit vermutet',empty:'Niemand im Raum',checking:'Person wird erkannt',unknown:value?.enabled===false?'Präsenz nicht aktiviert':'Anwesenheit unklar'}[state],estimated:positions.length>0};
}
