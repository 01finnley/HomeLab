import {hash,random,clamp} from './live-data.mjs';
export function storyLayout(nodes){return nodes.map((n,i)=>{if(!i)return {...n,x:0,y:0,z:0,radius:172};const rng=random(hash(n.id)),r=28+Math.sqrt(rng())*135,a=(i%3)*Math.PI*2/3+Math.log(r/170+.06)*2.8+(rng()-.5)*.35;return {...n,x:Math.cos(a)*r,y:Math.sin(a)*r*.78,z:(rng()-.5)*18,radius:n.selected?3:1.2+rng()*1.5};});}
export function storyRows(node,{formatBytes=n=>String(n),formatDate=n=>String(n)}={}){
 if(!node)return [];
 return [['Verzeichnis',node.filePath.includes('/')?node.filePath.slice(0,node.filePath.lastIndexOf('/')):'Wurzel des Inventars'],['Größe',formatBytes(node.size)],['Erstellt',Number.isFinite(node.createdAt)&&node.createdAt>0?formatDate(node.createdAt):'Von der Quelle nicht gemeldet'],['Geändert',Number.isFinite(node.modifiedAt)?formatDate(node.modifiedAt):'Nicht gemeldet']];
}
export function calloutLayout(anchor,width,height,contentHeight=0){
 const mobile=width<700,short=height<550,pad=mobile?20:short?26:Math.max(48,width*.045),boxWidth=mobile?width-40:short?Math.min(width*.4,360):clamp(width*.31,320,540),boxHeight=Math.max(mobile?285:short?240:325,Number.isFinite(contentHeight)?contentHeight:0);
 const left=mobile?pad:anchor.x<width*.58?width-pad-boxWidth:pad,minTop=short?18:mobile?56:Math.min(130,height*.14),bottom=short?64:mobile?96:86;
 const top=mobile?Math.max(minTop,height-boxHeight-bottom):clamp(anchor.y-boxHeight*.34,minTop,Math.max(minTop,height-boxHeight-bottom)),endX=left+(mobile?14:anchor.x<left?0:boxWidth),endY=top+43,kneeX=mobile?anchor.x:endX+(anchor.x<left?-38:38),kneeY=mobile?top-24:endY;
 return {left,top,width:boxWidth,path:`M${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} L${kneeX.toFixed(1)} ${kneeY.toFixed(1)} L${endX.toFixed(1)} ${endY.toFixed(1)}`,anchor,end:{x:endX,y:endY}};
}
export const storyDuration=speed=>speed==='normal'?12:18;
export function nextFileCursor(page,index,direction=1){if(!page||!page.items.length)return {offset:0,index:0};const global=page.offset+index,position=(global+direction+page.total)%page.total,offset=Math.floor(position/page.limit)*page.limit;return {offset,index:position-offset};}
