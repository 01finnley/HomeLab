// JPEG header validation happens before images enter the preview buffer/browser.
export function jpegDimensions(jpeg){
 if(!Buffer.isBuffer(jpeg)||jpeg.length<12||jpeg[0]!==255||jpeg[1]!==216||jpeg.at(-2)!==255||jpeg.at(-1)!==217)return null;
 let p=2;while(p+4<jpeg.length){if(jpeg[p++]!==255)return null;while(jpeg[p]===255)p++;const marker=jpeg[p++];if(marker===0xda||marker===0xd9)break;if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue;const length=jpeg.readUInt16BE(p);if(length<2||p+length>jpeg.length)return null;
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){if(length<8)return null;const height=jpeg.readUInt16BE(p+3),width=jpeg.readUInt16BE(p+5);return width>=64&&height>=64&&width<=4096&&height<=4096&&width*height<=16777216?{width,height}:null;}p+=length;
 }return null;
}
export function createFrameBuffer({now=Date.now,seconds=30,maxBytes=64*1024*1024,fps=5}={}){
 let frames=[],bytes=0,sequence=0,lastAt=null,limited=false,maxFrame=0;
 function prune(){const cutoff=now()-seconds*1000;while(frames.length&&(frames[0].at<cutoff||bytes>maxBytes)){if(bytes>maxBytes)limited=true;bytes-=frames.shift().jpeg.length;}}
 return {push(jpeg,at=now()){
  if(!Number.isFinite(at)||at>now()+1000||at<now()-3500||jpeg?.length>2097152)return false;const dimensions=jpegDimensions(jpeg);if(!dimensions||jpeg.length>maxBytes)return false;
  if(lastAt!==null&&at<lastAt){frames=[];bytes=0;lastAt=null;}
  maxFrame=Math.max(maxFrame,jpeg.length);const interval=Math.max(1000/fps,seconds*1000/Math.max(1,Math.floor(maxBytes/maxFrame)-1));
  if(lastAt!==null&&at-lastAt<interval*.99)return false;
  lastAt=at;frames.push({jpeg,at,sequence:++sequence,...dimensions});bytes+=jpeg.length;prune();return true;
 },select(at=null){prune();if(!frames.length)return null;if(at===null)return frames.at(-1);let best=null,distance=Infinity;for(const f of frames){const d=Math.abs(f.at-at);if(d<distance){distance=d;best=f;}}return distance<=Math.max(1000,2000/fps)?best:null;},
 stats(){prune();const first=frames[0],last=frames.at(-1),recent=frames.filter(f=>f.at>=now()-5000);return {oldestAt:first?.at??null,latestAt:last?.at??null,frames:frames.length,bytes,bufferSeconds:first&&last?Math.min(seconds,Math.round((last.at-first.at)/1000)):0,fps:recent.length>1?Math.round((recent.length-1)*10000/Math.max(1,recent.at(-1).at-recent[0].at))/10:0,width:last?.width??null,height:last?.height??null,limited};},clear(){frames=[];bytes=0;lastAt=null;limited=false;maxFrame=0;}};
}
