// Finite JPEG requests survive WebKit/Android reloads without abandoned MJPEG sockets.
export function createCameraFeed(image,{interval=500,setTimer=setTimeout,clearTimer=clearTimeout,now=Date.now}={}){
 let desired='',visible=true,closed=false,timer=null,timeout=null,inflight=false,revision=0,failures=0,lastStamp=0;
 const cancel=()=>{clearTimer(timer);clearTimer(timeout);timer=timeout=null;inflight=false;};
 function schedule(delay){clearTimer(timer);if(desired&&visible&&!closed)timer=setTimer(load,delay);}
 function load(){if(!desired||!visible||closed||inflight)return;const current=revision;inflight=true;const url=new URL(desired,'http://local');url.pathname=url.pathname.replace(/\/stream$/,'/frame');lastStamp=Math.max(lastStamp+1,Math.floor(now()));url.searchParams.set('v',String(lastStamp));image.src=url.pathname+url.search;timeout=setTimer(()=>{if(current!==revision||!inflight)return;image.removeAttribute('src');failed();},6000);}
 function loaded(){if(!inflight||!desired||!visible||closed)return;clearTimer(timeout);inflight=false;failures=0;image.removeAttribute('data-failed');if(desired.includes('/stream'))schedule(interval);}
 function failed(){if(!desired||!visible||closed)return;clearTimer(timeout);inflight=false;image.dataset.failed='true';schedule(Math.min(8000,750*2**Math.min(failures++,4)));}
 image.addEventListener('load',loaded);image.addEventListener('error',failed);
 return {set(url){if(closed)return;if(url&&!/^\/api\/cameras\/(tablet|usb)\/(frame|stream)(?:\?(?:at|delay)=\d+(?:\.\d{1,3})?)?$/.test(url))throw Error('Ungültige Kameraquelle.');if(desired===url)return;revision++;cancel();desired=url;image.removeAttribute('src');image.removeAttribute('data-failed');if(url&&visible)load();},setVisible(value){if(visible===value)return;visible=value;revision++;cancel();if(!visible)image.removeAttribute('src');else load();},close(){closed=true;revision++;cancel();desired='';image.removeAttribute('src');image.removeEventListener('load',loaded);image.removeEventListener('error',failed);}};
}
const feeds=new Set(),byImage=new WeakMap();
export function setCameraImage(image,url,options={}){let feed=byImage.get(image);if(!feed){feed=createCameraFeed(image,options);byImage.set(image,feed);feeds.add(feed);if(typeof document!=='undefined')feed.setVisible(!document.hidden);}feed.set(url);}
if(typeof document!=='undefined'){document.addEventListener('visibilitychange',()=>{for(const feed of feeds)feed.setVisible(!document.hidden);});window.addEventListener('pagehide',()=>{for(const feed of feeds)feed.setVisible(false);});window.addEventListener('pageshow',()=>{for(const feed of feeds)feed.setVisible(!document.hidden);});}
