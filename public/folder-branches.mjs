import {hash,random} from './live-data.mjs';
const smooth=t=>t*t*(3-2*t);
export const branchProgress=(elapsed,start,paused=false)=>paused?1:smooth(Math.max(0,Math.min(1,(elapsed-start)/1.35)));
export function movingNode(node,t=1){return {...node,x:(node.ox??node.x)+(node.x-(node.ox??node.x))*t,y:(node.oy??node.y)+(node.y-(node.oy??node.y))*t,z:(node.oz??node.z)+(node.z-(node.oz??node.z))*t};}
// Every descendant remains present. Layout follows actual parent directories, not file type groups.
export function folderLayout(nodes){
 if(!nodes.length)return [];
 const entities=nodes.map(n=>({...n})),root=entities[0],byPath=new Map(entities.map(n=>[n.filePath||'',n])),children=new Map(),weights=new Map();
 for(const n of entities.slice(1)){const path=n.filePath||'',parentPath=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'',parent=byPath.get(parentPath)||root;n.parent=parent.id;if(!children.has(parent.id))children.set(parent.id,[]);children.get(parent.id).push(n);}
 const ordered=entities.slice().sort((a,b)=>(b.filePath||'').split('/').length-(a.filePath||'').split('/').length);
 for(const n of ordered){weights.set(n.id,Math.max(1,(children.get(n.id)||[]).reduce((sum,c)=>sum+(weights.get(c.id)||1),0)));}
 Object.assign(root,{x:0,y:0,z:0,radius:28});const stack=[{node:root,from:-Math.PI/2,span:Math.PI*2,depth:0}],rootDepth=(root.filePath||'').split('/').filter(Boolean).length;
 let maxDepth=1;for(const n of entities)maxDepth=Math.max(maxDepth,(n.filePath||'').split('/').length-rootDepth);
 while(stack.length){const {node,from,span,depth}=stack.pop(),list=children.get(node.id)||[],total=list.reduce((sum,n)=>sum+weights.get(n.id),0);let cursor=from;
  for(const n of list){const part=span*weights.get(n.id)/total,angle=cursor+part/2,r=(depth+1)*Math.min(115,370/maxDepth),rng=random(hash(n.id));Object.assign(n,{x:Math.cos(angle)*r,y:Math.sin(angle)*r*.83,z:(rng()-.5)*18,radius:n.kind==='directory'?11:2});stack.push({node:n,from:cursor+part*.06,span:part*.88,depth:depth+1});cursor+=part;}
 }
 return entities;
}
export function prepareFileTransition(geometry,previous,{branches=false,progress=1,palette='aurora'}={}){
 const old=previous?.byID||new Map(),origin=previous?.entities[0]||{x:0,y:0,z:0};
 const lineColor=palette==='mono'?[.82,.82,.82]:[.64,.76,.9],hubColor=palette==='mono'?[.9,.9,.9]:[.8,.88,1];
 const originalEntities=geometry.entities;
 if(branches){geometry.entities=folderLayout(originalEntities);geometry.byID=new Map(geometry.entities.map(n=>[n.id,n]));geometry.files=geometry.entities.filter(n=>n.kind==='file');}
 for(const n of geometry.entities){const prior=old.get(n.id)||old.get('file:'+n.filePath)||origin,point=movingNode(prior,progress);n.ox=point.x;n.oy=point.y;n.oz=point.z;}
 geometry.origins=new Float32Array(geometry.files.length*3);
 for(let i=0;i<geometry.files.length;i++){const n=geometry.files[i];geometry.stars.set([n.x,n.y,n.z],i*9);if(branches)geometry.stars[i*9+6]=3.6;geometry.origins.set([n.ox,n.oy,n.oz],i*3);}
 geometry.branches=branches;geometry.originCenter=[geometry.entities[0]?.ox||0,geometry.entities[0]?.oy||0,geometry.entities[0]?.oz||0];
 const hubs=geometry.entities.filter(n=>n.kind==='directory'||n.kind==='atlas');geometry.hubs=hubs;
 const dots=new Float32Array(geometry.points.length+hubs.length*12);dots.set(geometry.points);if(branches)for(let i=0;i<geometry.points.length;i+=12)dots[i+10]*=.14;
 for(let i=0;i<hubs.length;i++){const n=hubs[i];dots.set([n.x,n.y,n.z,n.ox,n.oy,n.oz,...hubColor,n.kind==='atlas'?13:9,.85,-100],geometry.points.length+i*12);}
 geometry.points=dots;
 if(branches){
  const segments=geometry.entities.length>5000?1:8,lines=new Float32Array(Math.max(0,geometry.entities.length-1)*segments*16);let offset=0;
  for(const n of geometry.entities.slice(1)){const parent=geometry.byID.get(n.parent)||geometry.entities[0],seed=(hash(n.id)%100)/100;
   const point=t=>[parent.x+(n.x-parent.x)*t,parent.y+(n.y-parent.y)*t,parent.z+(n.z-parent.z)*t+Math.sin(t*Math.PI)*Math.min(22,Math.hypot(n.x-parent.x,n.y-parent.y)*.12)];
   for(let i=0;i<segments;i++){lines.set([...point(i/segments),...lineColor,i/segments,seed,...point((i+1)/segments),...lineColor,(i+1)/segments,seed],offset);offset+=16;}
  }
  geometry.lines=lines;
 }
 return geometry;
}
