import {spawn} from 'node:child_process';

// Level-only activity. Steady fans/background music establish a noise floor; no voice analysis.
export function createAudioActivity({now=Date.now,threshold=-42,margin=8}={}){
 let first=null,lastAt=null,lastActivity=null,baseline=-65,previous=null,bursts=[],level=null,peak=null,status='waiting';
 return {
  ingest(value){
   if(!value||value.ok!==true||![value.db,value.peak].every(n=>Number.isFinite(n)&&n>=-160&&n<=0)){status='unavailable';return;}
   const at=now();if(first===null)first=at;
   if(lastAt!==null&&at-lastAt<250)return; // A noisy helper cannot manufacture confirmations.
   lastAt=at;level=value.db;peak=value.peak;status=at-first<5000?'calibrating':'ready';
   if(status==='calibrating'){baseline=previous===null?level:baseline*.65+level*.35;}
   else{
    const transient=level>=threshold&&level>=baseline+margin&&(previous===null||level-previous>=3||peak-level>=9);
    bursts=bursts.filter(t=>at-t<4000);if(transient)bursts.push(at);
    if(bursts.length>=2){lastActivity=at;bursts=[];}
    baseline+= (level-baseline)*(level>baseline?.04:.18);
   }
   previous=level;
  },
  fail(code='unavailable'){status=code;bursts=[];},
  snapshot(){const fresh=lastAt!==null&&now()-lastAt<=6000;return {enabled:true,status:fresh?status:status==='permission'?'permission':'unavailable',db:fresh?Math.round(level):null,noiseFloorDB:fresh?Math.round(baseline):null,lastActivityAt:fresh&&status==='ready'?lastActivity:null};}
 };
}
export function createPresenceAudio(c,{now=Date.now,spawnProcess=spawn}={}){
 const enabled=!c.demo&&c.presenceEnabled&&c.presenceAudioEnabled;
 const activity=createAudioActivity({now,threshold:c.presenceAudioThreshold,margin:c.presenceAudioMargin});
 let child=null,closed=false,started=false,buffer='',retry=null;
 function launch(){
  if(closed||!enabled)return;buffer='';
  try{child=spawnProcess(c.presenceAudioHelper,['--run',...(c.presenceAudioDeviceUID?['--device',c.presenceAudioDeviceUID]:[])],{cwd:c.root,env:{PATH:'/usr/bin:/bin'},stdio:['ignore','pipe','ignore']});}
  catch{activity.fail();return;}
  const process=child;
  process.stdout.on('data',chunk=>{if(child!==process||closed)return;buffer+=chunk;if(buffer.length>4096){activity.fail();process.kill();return;}
   let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);try{const r=JSON.parse(line);if(r.code==='permission')activity.fail('permission');else activity.ingest(r);}catch{activity.fail();}}
  });
  process.on('error',()=>activity.fail());process.on('close',()=>{if(child===process)child=null;if(!closed){if(activity.snapshot().status!=='permission')activity.fail();retry=setTimeout(launch,30000).unref();}});
 }
 return {snapshot:()=>enabled?activity.snapshot():{enabled:false,status:'disabled',db:null,lastActivityAt:null},start(){if(started||closed)return;started=true;launch();},close(){closed=true;clearTimeout(retry);child?.kill('SIGTERM');child=null;}};
}
