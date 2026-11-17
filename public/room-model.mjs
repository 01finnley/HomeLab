// Measurements supplied by the user: 3.60 m length × 3.20 m width; bed ~2 × 1 m; knee wall 1.10 m.
// Height and furniture details are estimated from photographs. Model units are centimetres.
export const roomLayout=Object.freeze({width:320,depth:360,floor:-130,ceiling:120,knee:-20,measured:true,window:{x:-103,z:-181},door:{x:-123,z:181},bed:{x:53,z:-122,rotation:90,length:200,width:100},desk:{x:-27,z:147},screen:{x:-157,z:0},shelf:{x:94,z:157},camera:{x:126,z:147,yaw:-13}});
export const roomCameraAnchors=Object.freeze({tablet:{x:126,y:-3.5,z:145,radius:8},usb:{x:103,y:-1,z:147,radius:8}});
export const roomAnchors=Object.freeze({lsc:{x:-124,y:-75,z:0,radius:18},wiz:{x:-145,y:-119,z:70,radius:10},hue:{x:-38,y:116,z:-35,radius:27},tapo:{x:-22,y:63,z:-5,radius:14}});
export function roomLighting(nodes){return ['wiz','tapo','hue','lsc'].map(id=>{const n=nodes.find(n=>n.deviceID===id),active=!!n?.light&&Array.isArray(n.color);return {id,on:active,color:active?n.color.map(v=>v/255):[0,0,0],level:active?(n.brightness??50)/100:0};});}
export function buildRoomModel(nodes,{ceiling=true,quality='auto'}={}){
 const solids=[],glass=[],edges=[],objects=[],lights=roomLighting(nodes),light=id=>lights.find(l=>l.id===id),base=-130;
 const normal=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...n)||1;return n.map(x=>x/d);};
 const tri=(a,b,c,col,alpha=1,emission=0)=>{const n=normal(a,b,c),target=alpha<.99?glass:solids;for(const p of [a,b,c])target.push(...p,...n,...col,alpha,emission,0);};
 const line=(a,b,c=[.6,.64,.7])=>edges.push(...a,...c,...b,...c);
 const quad=(a,b,c,d,col,alpha=1,e=0)=>{tri(a,b,c,col,alpha,e);tri(a,c,d,col,alpha,e);};
 const box=(id,x,y,z,w,h,d,col=[.42,.44,.48],{alpha=1,outline=true,emission=0}={})=>{const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(q=>[x+q[0]*w/2,y+q[1]*h/2,z+q[2]*d/2]);for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(...f.map(i=>p[i]),col,alpha,emission);if(outline)for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])line(p[a],p[b],col.map(v=>Math.min(.85,v+.15)));if(id)objects.push({id,center:[x,y,z],size:[w,h,d]});};
 const ellipsoid=(id,x,y,z,rx,ry,rz,col,alpha=1,segments=12,rings=6)=>{for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const p=(u,v)=>[x+Math.sin(v)*Math.cos(u)*rx,y+Math.cos(v)*ry,z+Math.sin(v)*Math.sin(u)*rz],a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2,c=j/rings*Math.PI,d=(j+1)/rings*Math.PI;quad(p(a,c),p(a,d),p(b,d),p(b,c),col,alpha);}if(id)objects.push({id,center:[x,y,z],size:[rx*2,ry*2,rz*2]});};
 const wire=(path,col)=>{for(let i=1;i<path.length;i++)line(path[i-1],path[i],col);};

 const white=[.68,.7,.72],wood=[.29,.245,.21],wall=[.47,.48,.49],grey=[.29,.31,.33],dark=[.055,.065,.08];
 // True measured footprint. Board joints are staggered rather than a square grid.
 box('floor',0,base-4,0,326,8,366,wood);
 for(let x=-156;x<160;x+=16){line([x,base+.15,-176],[x,base+.15,176],[.36,.30,.255]);for(let z=-168;z<175;z+=74){const zz=z+((Math.round(x/16)%2)?22:0);if(zz<177)line([x,base+.2,zz],[Math.min(x+15.5,158),base+.2,zz],[.34,.28,.24]);}}
 // Far grey gable: window at the left, bed under the sloping right side.
 box('back-left',-157,-5,-184,6,250,8,grey);box('back-window-base',-103,-91,-184,108,78,8,grey);box('back-window-top',-103,101,-184,108,38,8,grey);
 box('back-middle',-15,-5,-184,68,250,8,grey);box('back-knee',90,-75,-184,140,110,8,grey);
 quad([20,120,-180],[160,-20,-180],[20,-20,-180],[20,120,-180],grey);
 // The long screen wall and low knee wall establish the room; near gable is cut away above desk height.
 box('media-wall',-164,-5,0,8,250,360,wall);box('knee-wall',164,-75,0,8,110,360,[.54,.55,.56]);
 box('front-cutaway',0,-111,184,320,38,8,wall);
 // Interior-only near gable: a real backdrop for desk/mirror during the inside pass,
 // automatically invisible when the camera looks into the dollhouse from outside.
 const interiorStart=solids.length;
 quad([-160,-130,180],[-160,120,180],[20,120,180],[20,-130,180],wall);
 quad([20,-130,180],[20,120,180],[160,-20,180],[160,-130,180],wall);
 for(let i=interiorStart+11;i<solids.length;i+=12)solids[i]=1;
 objects.push({id:'front-interior',center:[0,-5,180],size:[320,250,0],oneSided:true});
 wire([[-160,120,-180],[20,120,-180],[160,-20,-180],[160,-130,-180],[160,-130,180],[160,-20,180],[20,120,180],[-160,120,180],[-160,120,-180]],[.55,.59,.62]);
 line([20,120,-180],[20,120,180],[.48,.52,.55]);line([-160,120,180],[20,120,180],[.48,.52,.55]);
 // Window, visible blind housing, divided shutter and tall fin radiator.
 box('window-glass',-103,14,-181,101,130,3,[.56,.65,.70],{alpha:.66,outline:false});
 for(const x of [-156,-103,-50])box(null,x,14,-177,4,138,7,white);for(const y of [-55,83])box(null,-103,y,-177,110,4,7,white);
 box('blind-housing',-103,99,-175,116,14,11,[.72,.73,.73]);
 for(let y=20;y<78;y+=7)box(null,-103,y,-173,98,2.3,2,[.46,.49,.51],{outline:false});
 box('window-sill',-103,-58,-170,115,4,19,[.72,.73,.71]);
 box('radiator',-103,-90,-157,108,77,13,[.59,.59,.56],{outline:false});for(let x=-153;x<-50;x+=7)box(null,x,-88,-148,3,74,6,[.72,.71,.66],{outline:false});
 // The daybed has a long back, two shaped end panels and three front drawers.
 box('bed-frame',53,-111,-122,208,37,108,white);box('bed-back',53,-73,-176,208,75,4,[.62,.64,.66]);
 for(const x of [-49,155]){box('bed-end',x,-84,-122,4,81,110,white);ellipsoid(null,x,-45,-122,2.2,6,53,white,1,12,4);}
 box('mattress',53,-86,-122,200,17,100,[.38,.40,.43],{outline:false});
 // Striped, gently uneven blanket; no private image textures are used.
 for(let i=0;i<14;i++){const x=-43+i*13.6,h=3+Math.sin(i*1.6)*1.2,col=i%4===0?[.18,.20,.24]:i%3===0?[.56,.55,.55]:[.37,.39,.43];box(null,x,-75+h*.4,-117,14.2,h,94,col,{outline:false});}
 for(const x of [4,61,118]){box('bed-drawer',x,-111,-66.9,53,29,2,[.72,.73,.74]);box(null,x,-100,-65,15,1.5,2,[.3,.33,.35],{outline:false});}
 for(const z of [-145,-103])ellipsoid('pillow',123,-71,z,23,8,18,[.6,.61,.64]);
 // Small dark covered side unit next to window/bed, matching the photographs.
 box('bed-side-unit',-62,-95,-142,23,69,62,[.12,.13,.15],{outline:false});
 box('projector-shelf',154,-17,-12,12,3,31,[.47,.43,.39]);box('projector',145,-10,-12,15,12,21,[.64,.66,.68]);ellipsoid(null,136,-10,-12,1,4,4,[.07,.14,.16],1,12,4);
 // Desk at realistic height (74 cm), with a right-hand drawer unit and two monitors.
 box('desk',-27,-59,147,120,6,60,[.73,.74,.74]);for(const x of [-84,29])for(const z of [122,172])box(null,x,-95,z,3.5,70,3.5,white);
 box('desk-drawers',-65,-95,149,34,68,47,[.63,.65,.67]);for(const y of [-75,-96,-116]){line([-81,y,124.8],[-49,y,124.8],[.46,.49,.52]);box(null,-65,y+5,123.5,22,1.5,2,[.34,.37,.4],{outline:false});}
 for(const x of [-53,3]){box(null,x,-44,163,3,26,3,[.22,.25,.28]);box(null,x,-54,155,24,2,14,[.29,.32,.35]);box('monitor',x,-23,166,53,39,4,[.68,.71,.73]);box(null,x,-23,163.6,49,35,1,[.035,.047,.063],{emission:.08,outline:false});}
 box('desk-mat',-22,-55.4,143,82,.8,36,[.08,.095,.12],{outline:false});box('keyboard',-28,-54,135,40,2,12,[.16,.18,.21]);for(let x=-45;x<-9;x+=5)line([x,-52.8,130],[x,-52.8,140],[.39,.42,.46]);ellipsoid('mouse',10,-52.5,136,4.5,2.1,6,[.24,.27,.3]);
 // Wide three-column, three-row cabinet: sliding doors above/below, open middle cubbies.
 objects.push({id:'cabinet',center:[94,-74,157],size:[112,112,40]});
 box('cabinet-back',94,-74,176,112,112,2,[.61,.64,.66]);for(const x of [38,150])box(null,x,-74,157,3,112,40,white);
 for(const y of [-129,-93,-55,-19])box(null,94,y,157,112,2.5,40,white);for(const x of [75,112])box(null,x,-74,157,2.5,35,38,white);
 for(const y of [-111,-37]){for(const x of [66,122]){box('cabinet-door',x,y,136,54,33,2,[.72,.74,.75]);box(null,x+(x<94?18:-18),y,134.5,1.6,14,1.3,[.4,.43,.46]);}}
 // Abstract books, a small model car and bottles suggest the real furnishing without copying personal photos.
 for(let i=0;i<5;i++)box(null,84+i*4,-76+i%2,146,3,25-i%3*3,14,[.20+i*.025,.24+i*.018,.29+i*.012],{outline:false});
 box('model-car',55,-87,146,18,5,8,[.17,.2,.24],{outline:false});for(const x of [49,61])ellipsoid(null,x,-89,143,2,2,1.3,dark,1,8,4);
 for(let i=0;i<5;i++){box(null,119+i*5,-82+(i%2)*3,146+(i%2)*5,3,17+(i%2)*6,3,[.40,.38,.36],{outline:false});box(null,119+i*5,-71+(i%2)*6,146+(i%2)*5,2,3,2,dark,{outline:false});}
 box('usb-camera-stand',103,-16.5,157,18,2,12,dark);box('usb-camera-stem',103,-10,157,2,11,2,dark);box('usb-camera',103,0,153,16,9,7,[.12,.14,.17]);ellipsoid('usb-camera-lens',103,0,148.8,3.4,3.4,1,[.10,.19,.23],1,16,6);box(null,109,0,148.8,1,1,1,[.4,.5,.5],{outline:false});
 box('tablet',126,-10,148,24,16,2.5,dark);box(null,126,-10,146.3,21,13,1,[.12,.19,.24],{emission:.2,outline:false});ellipsoid('tablet-camera-lens',126,-3.5,145.5,.7,.7,.4,[.04,.07,.08],1,8,4);
 for(const x of [69,80]){box(null,x,-8,165,4,20,4,[.36,.31,.25],{outline:false});box(null,x,3,165,2,3,2,[.18,.18,.18],{outline:false});}
 // Mirror and narrow shelf sit immediately above monitors, not under the ceiling.
 box('desk-shelf',-24,10,174,139,3.5,18,[.23,.25,.28]);box('mirror-frame',-29,47,179,43,66,2,[.64,.66,.67]);box('mirror',-29,47,177.6,39,62,1,[.42,.49,.53],{alpha:.7,outline:false});
 for(const x of [-62,-50])box('shelf-frame',x,20,173,9,16,2,[.38,.4,.43]);for(const x of [14,21,28])box(null,x,17,173,3,10,3,[.28,.24,.22],{outline:false});
 // Real door in the corner beside the screen, with frame, inset panel and handle.
 box('door',-123,-28,182,68,204,4,[.68,.69,.68]);for(const x of [-159,-87])box(null,x,-26,178,4,211,7,[.79,.79,.77]);box('door-lintel',-123,79,178,76,5,7,[.79,.79,.77]);box('door-panel',-123,-20,179,57,165,1,[.65,.66,.65]);box('door-handle',-97,-39,176,13,2,3,[.35,.38,.40]);
 // Pull-down projection screen and compact white lowboard, with soundbar and open electronics shelves.
 box('projector-screen',-158,36,0,3,123,210,[.12,.14,.16]);box(null,-155.8,36,0,1,112,198,[.68,.70,.71],{outline:false});box(null,-155,100,0,8,6,218,[.76,.77,.76]);box(null,-155,-28,0,5,3,211,[.65,.67,.68]);
 objects.push({id:'media-console',center:[-140,-104,0],size:[38,52,140]});box(null,-140,-129,0,38,2.5,140,white);box(null,-140,-79,0,38,3,140,white);for(const z of [-70,0,70])box(null,-140,-104,z,38,50,2.5,white);box(null,-158,-104,0,2,50,140,[.55,.58,.6]);
 box('console-door',-120,-104,35,2,46,66,[.7,.72,.73]);box(null,-118.5,-87,35,1,1.5,23,[.42,.45,.48]);box(null,-140,-104,-35,38,2,69,white);
 for(const y of [-117,-93])box('media-device',-134,y,-35,23,8,51,dark,{outline:false});box('soundbar',-137,-74,0,11,7,111,dark);ellipsoid('speaker',-137,-74,61,5,5,5,dark,1,12,6);
 // Six 12 cm panels lie in one row in front of the soundbar, as photographed.
 const panels=light('lsc'),panelColor=panels.on?panels.color:[.19,.22,.25];
 for(let i=0;i<6;i++){const z=-32.5+i*13;box('lsc-panel-base-'+i,-124,-76.4,z,12,1.4,12,[.68,.7,.72]);box('lsc-panel-'+i,-124,-75.5,z,11.2,.5,11.2,panelColor,{emission:panels.on?.6+Math.sqrt(panels.level)*1.9:0,outline:false});}
 // Smaller rug and office chair keep the real 1.8–2 m circulation space readable.
 box('rug',37,-129,24,95,1,156,[.40,.38,.37],{outline:false});for(let z=-49;z<99;z+=8)line([-9,-128.3,z],[83,-128.3,z],[.44,.42,.4]);
 ellipsoid('chair-seat',-23,-84,79,27,5,25,dark);box('chair-back',-23,-55,98,50,57,8,[.09,.11,.14]);box(null,-23,-111,79,4,36,4,[.4,.43,.46]);
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2,p=[-23+Math.cos(a)*29,-126,79+Math.sin(a)*29];line([-23,-120,79],p,[.5,.53,.56]);ellipsoid(null,p[0],p[1],p[2],3,2,2,dark,1,8,4);}for(const x of [-53,7])box(null,x,-70,80,3,5,29,dark);
 // Actual device colors; strip stays just above the skirting around the whole measured room.
 const wiz=light('wiz'),ledColor=wiz.on?wiz.color:[.15,.18,.22],ledEmission=wiz.on?.5+Math.sqrt(wiz.level)*1.9:0;
 for(const z of [-176,176])box('wiz-strip',0,-120,z,312,1.2,1.2,ledColor,{emission:ledEmission,outline:false});for(const x of [-156,156])box('wiz-front',x,-120,0,1.2,1.2,352,ledColor,{emission:ledEmission,outline:false});
 box('pendant-cable',-22,100,-5,1,40,1,dark,{outline:false});
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=(i+1)/24*Math.PI*2;quad([-22+Math.cos(a)*6,82,-5+Math.sin(a)*6],[-22+Math.cos(a)*24,61,-5+Math.sin(a)*24],[-22+Math.cos(b)*24,61,-5+Math.sin(b)*24],[-22+Math.cos(b)*6,82,-5+Math.sin(b)*6],[.5,.54,.58]);}
 const tapo=light('tapo');ellipsoid('tapo-bulb',-22,63,-5,6,7,6,tapo.on?tapo.color:[.45,.48,.5]);
 // One continuous cotton cloud field on the flat ceiling, leaving the sloping side exposed.
 if(ceiling){for(let z=-157;z<=158;z+=29)for(let x=-137;x<16;x+=27){const seed=Math.sin(x*1.4+z*3.1);ellipsoid('cloud',x+seed*5,116+seed*2,z,22,8+(seed+1)*3,23,[.72,.74,.76],.10,quality==='eco'?8:10,4);}objects.push({id:'cloud-ceiling',center:[-60,117,0],size:[175,25,340],connected:light('hue').on});}
 return {solids:new Float32Array(solids),glass:new Float32Array(glass),edges:new Float32Array(edges),objects,lights,ceiling,layout:roomLayout};
}
