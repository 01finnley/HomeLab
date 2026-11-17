import fs from 'node:fs';
import path from 'node:path';

// Fixed public endpoint: a browser can never supply an upstream URL or coordinates.
export const WEATHER_URL='https://api.open-meteo.com/v1/forecast?latitude=51.2544&longitude=6.3944&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=2&timezone=Europe%2FBerlin&timeformat=unixtime';
const number=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max?n:null;
const timestamp=n=>number(n,1000000000,4102444800)===null?null:n*1000;
const codes=new Set([0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,97,99]);
const code=n=>codes.has(n)?n:null;
export function weatherData(value,now=Date.now()){
 const c=value?.current,at=timestamp(c?.time);
 if(!at||at<now-6*3600000||at>now+3600000||number(c.temperature_2m,-90,65)===null||code(c.weather_code)===null)throw Error('Invalid weather');
 const current={at,temperature:c.temperature_2m,feelsLike:number(c.apparent_temperature,-100,80),humidity:number(c.relative_humidity_2m,0,100),wind:number(c.wind_speed_10m,0,400),code:c.weather_code,day:c.is_day===1};
 const h=value.hourly,hours=[];
 if(Array.isArray(h?.time))for(let i=0;i<Math.min(h.time.length,72);i++){
  const time=timestamp(h.time[i]),temperature=number(h.temperature_2m?.[i],-90,65),weather=code(h.weather_code?.[i]);
  if(time&&time>=now-600000&&time<now+12*3600000&&temperature!==null&&weather!==null)hours.push({at:time,temperature,code:weather,rain:number(h.precipitation_probability?.[i],0,100)});
 }
 hours.sort((a,b)=>a.at-b.at);
 const d=value.daily,days=[];
 if(Array.isArray(d?.time))for(let i=0;i<Math.min(d.time.length,3);i++){
  const time=timestamp(d.time[i]);if(time)days.push({at:time,min:number(d.temperature_2m_min?.[i],-90,65),max:number(d.temperature_2m_max?.[i],-90,65),sunrise:timestamp(d.sunrise?.[i]),sunset:timestamp(d.sunset?.[i])});
 }
 return {current,hours:hours.slice(0,6),days};
}
export function readShowCards(file,root){
 if(!file)return [];
 const target=path.resolve(root,file);let fd;
 try{
  fd=fs.openSync(target,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
  const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size>32768)throw Error();
  const data=JSON.parse(fs.readFileSync(fd,'utf8'));
  if(!Array.isArray(data)||data.length>12)throw Error();
  return data.map((card,i)=>{
   if(!card||Array.isArray(card)||Object.keys(card).some(k=>!['title','text','label'].includes(k)))throw Error();
   for(const [key,max] of [['title',80],['text',280],['label',32]])if((key!=='label'||card[key]!==undefined)&&(typeof card[key]!=='string'||!card[key].trim()||card[key].length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(card[key])))throw Error();
   return {id:'note-'+i,title:card.title.trim(),text:card.text.trim(),label:card.label?.trim()||'DEINE NOTIZ'};
  });
 }catch{throw Error('SHOW_CONTENT_FILE: JSON-Liste mit title, text und optional label prüfen (max. 12 Einträge / 32 KiB).');}finally{if(fd!==undefined)fs.closeSync(fd);}
}
export function createShow(c,{now=Date.now,fetchWeather=fetch}={}){
 let cache=null,pending=null,retryAt=0,failed=false,closed=false,controller=null;
 const enabled=c.showWeather!==false,source={name:'Open-Meteo',url:'https://open-meteo.com/',description:'Wettermodell · keine Messung im Zimmer'};
 function snapshot(){
  const expired=cache&&now()-cache.data.current.at>6*3600000,usable=cache&&!expired;
  return {version:1,generatedAt:now(),location:'Viersen',timeZone:'Europe/Berlin',cards:c.showCards||[],weather:{status:c.demo?'demo':!enabled?'disabled':usable?(failed||now()-cache.at>1800000||now()-cache.data.current.at>2700000?'stale':'ready'):'unavailable',source,fetchedAt:usable?cache.at:null,data:usable?cache.data:null}};
 }
 async function update(){
  controller=new AbortController();const deadline=setTimeout(()=>controller?.abort(),5500).unref();
  try{
   const res=await fetchWeather(WEATHER_URL,{redirect:'error',signal:controller.signal,headers:{Accept:'application/json'}});
   if(!res.ok||Number(res.headers.get('content-length'))>262144)throw Error();
   let size=0;const chunks=[];for await(const bytes of res.body){size+=bytes.byteLength;if(size>262144){controller.abort();throw Error();}chunks.push(Buffer.from(bytes));}
   const data=weatherData(JSON.parse(Buffer.concat(chunks).toString('utf8')),now());if(!closed){cache={at:now(),data};failed=false;retryAt=now()+900000;}
  }catch{if(!closed){failed=true;retryAt=now()+60000;}}finally{clearTimeout(deadline);controller=null;}
 }
 return {async get(){
  if(c.demo){const at=now(),hour=Math.ceil(at/3600000)*3600000;cache={at,data:{current:{at,temperature:14,feelsLike:12,humidity:73,wind:11,code:2,day:true},hours:Array.from({length:6},(_,i)=>({at:hour+i*3600000,temperature:[14,15,15,14,13,12][i],rain:[15,20,25,35,40,25][i],code:i<3?2:3})),days:[{at,min:9,max:16,sunrise:at-4*3600000,sunset:at+5*3600000}]}};return snapshot();}
  if(enabled&&!closed&&now()>=retryAt&&!pending)pending=update().finally(()=>pending=null);
  if(pending&&!cache)await pending;
  return snapshot();
 },close(){closed=true;controller?.abort();}};
}
