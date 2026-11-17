const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function detectionBoxes(value){
 if(!Array.isArray(value))return [];
 return value.slice(0,8).filter(b=>b&&['x','y','width','height','confidence'].every(k=>Number.isFinite(b[k])&&b[k]>=0&&b[k]<=1)&&b.width>=.02&&b.height>=.04&&b.x+b.width<=1.01&&b.y+b.height<=1.01).map(b=>({x:b.x,y:b.y,width:b.width,height:b.height,confidence:b.confidence}));
}
export function estimatedRoomPositions(boxes,c){
 const yaw=(c.presenceCameraYaw??-13)*Math.PI/180,hfov=(c.presenceCameraHFOV||70)*Math.PI/180,vfov=(c.presenceCameraVFOV||55)*Math.PI/180;
 return detectionBoxes(boxes).filter(b=>b.confidence>=(c.presenceConfidence||.6)).sort((a,b)=>b.confidence-a.confidence).slice(0,4).map(b=>{
  let u=b.x+b.width/2;if(c.presenceCameraMirrored)u=1-u;
  // The helper detects upper bodies. Approximate torso height and FOV give a broad zone, not measured depth.
  const distance=clamp(88/(2*Math.tan(vfov/2)*b.height),65,650),lateral=(u*2-1)*distance*Math.tan(hfov/2);
  return {x:Math.round(clamp((c.presenceCameraX??126)+Math.sin(yaw)*distance+Math.cos(yaw)*lateral,-155,155)),z:Math.round(clamp((c.presenceCameraZ??147)-Math.cos(yaw)*distance+Math.sin(yaw)*lateral,-175,175)),confidence:Math.round(b.confidence*100)/100,estimated:true};
 });
}
