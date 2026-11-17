import http from 'node:http';
import https from 'node:https';
import {createHash} from 'node:crypto';
import {cameraURL} from './presence-camera.mjs';
import {jpegDimensions} from './camera-buffer.mjs';
// One shared MJPEG connection; subscribers never open another camera connection.
export function startTabletStream(c,{onFrame=()=>{},onStatus=()=>{},transport=null}={}){
 let closed=false,request=null,response=null,retry=null,watchdog=null;
 function connect(){
  if(closed)return;let buffer=Buffer.alloc(0),completed=false,lastFrame=Date.now();
  function finish(){if(completed)return;completed=true;clearInterval(watchdog);response?.destroy();request?.destroy();if(!closed){onStatus('unavailable');retry=setTimeout(connect,2000).unref();}}
  try{
   const url=cameraURL(c.presenceURL),headers={Accept:'multipart/x-mixed-replace,image/jpeg','Cache-Control':'no-cache'};
   if(c.presenceUsername)headers.Authorization='Basic '+Buffer.from(c.presenceUsername+':'+c.presencePassword).toString('base64');
   request=(transport||(url.protocol==='http:'?http:https)).get(url,{headers,agent:false},res=>{
    response=res;if(res.statusCode!==200||!/^(image\/jpeg|multipart\/x-mixed-replace)(?:;|$)/i.test(res.headers['content-type']||''))return finish();
    res.on('data',chunk=>{if(closed||completed)return;buffer=Buffer.concat([buffer,chunk]);
     if(buffer.length>2162688)return finish();
     while(true){const start=buffer.indexOf(Buffer.from([255,216]));if(start<0){if(buffer.length>65536)return finish();return;}if(start)buffer=buffer.subarray(start);const end=buffer.indexOf(Buffer.from([255,217]),2);if(end<0)return;
      const jpeg=Buffer.from(buffer.subarray(0,end+2));buffer=buffer.subarray(end+2);if(!jpegDimensions(jpeg))return finish();lastFrame=Date.now();onStatus('ready');onFrame({jpeg,at:Date.now(),hash:createHash('sha256').update(jpeg).digest('hex')});
     }
    });res.on('error',finish);res.on('end',finish);
   });request.on('error',finish);watchdog=setInterval(()=>{if(Date.now()-lastFrame>6500)finish();},1000).unref();
  }catch{finish();}
 }
 connect();return {close(){closed=true;clearTimeout(retry);clearInterval(watchdog);response?.destroy();request?.destroy();}};
}
