import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const finite=v=>Number.isFinite(v), validPower=v=>finite(v)&&v>=0&&v<=100000;
const journalPattern=/^readings-\d{4}-\d{2}-\d{2}\.jsonl$/;
const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
const blank=()=>({kwh:0,cost:0,seconds:0,costedSeconds:0,activeKwh:0,idleKwh:0,unknownKwh:0,activeSeconds:0,idleSeconds:0,cpuSeconds:0,cpuSum:0,peak:0});
function atomic(file,value){
 const tmp=file+'.'+crypto.randomBytes(5).toString('hex')+'.tmp';
 let fd;
 try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,value);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(tmp,file);}
 finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp);}catch{}}
}
export function addDays(day,amount){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+amount);return d.toISOString().slice(0,10);}
export function validDay(day){return typeof day==='string'&&dayPattern.test(day)&&!Number.isNaN(Date.parse(day+'T00:00:00Z'))&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day;}
export class EnergyStore{
 constructor({directory,timeZone='Europe/Berlin',poll=15,now=Date.now,retention=90}){
  this.midnights=new Map();this.clockFormatter=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  this.directory=directory;this.timeZone=timeZone;this.poll=poll;this.now=now;this.retention=retention;
  this.previous=null;this.closed=false;this.error=null;this.notice=null;this.lastCheckpoint=0;
  this.formatter=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'});
  fs.mkdirSync(directory,{recursive:true,mode:0o700});fs.chmodSync(directory,0o700);
  this.lockFile=path.join(directory,'writer.lock');this.acquireLock();
  try{
   this.settingsFile=path.join(directory,'tariffs.json');this.snapshotFile=path.join(directory,'totals.json');
   this.settings=fs.existsSync(this.settingsFile)?JSON.parse(fs.readFileSync(this.settingsFile,'utf8')):{version:1,tariffs:[]};
   if(this.settings.version!==1||!Array.isArray(this.settings.tariffs)||this.settings.tariffs.some((x,i,a)=>!finite(x.from)||!finite(x.price)||x.price<0||x.price>10||(i&&x.from<=a[i-1].from)))throw new Error('Tarifdatei ist beschädigt. Sicherung des Datenordners prüfen.');
   this.state={version:1,timeZone,days:{},hours:{},recent:[],cursor:null,firstAt:null,lastAt:null};
   if(fs.existsSync(this.snapshotFile)||fs.existsSync(this.snapshotFile+'.bak')){
    let loaded=false;
    for(const file of [this.snapshotFile,this.snapshotFile+'.bak']){
     try{
      const bytes=fs.readFileSync(file,'utf8'),candidate=JSON.parse(bytes);this.validateState(candidate);this.state=candidate;this.checkpointBytes=bytes;loaded=true;
      if(file.endsWith('.bak'))this.notice='Aggregat aus Sicherung wiederhergestellt; Journal nachgelesen.';
      break;
     }catch{}
    }
    if(!loaded)throw new Error('Energiespeicher ist beschädigt. totals.json / .bak aus Datensicherung wiederherstellen.');
   }
   this.replay();
  }catch(err){this.releaseLock();throw err;}
 }
 acquireLock(){
  try{const fd=fs.openSync(this.lockFile,'wx',0o600);fs.writeFileSync(fd,JSON.stringify({pid:process.pid}));fs.closeSync(fd);this.ownsLock=true;}
  catch(err){
   if(err.code!=='EEXIST')throw err;
   let stale=false;
   try{const {pid}=JSON.parse(fs.readFileSync(this.lockFile,'utf8'));if(!Number.isInteger(pid)||pid<1)throw new Error();try{process.kill(pid,0);}catch(e){if(e.code==='ESRCH')stale=true;}}
   catch{throw new Error('Energie-Sperrdatei unlesbar. Laufende Instanzen und writer.lock prüfen.');}
   if(!stale)throw new Error('Energiespeicher wird bereits von einer anderen App-Instanz verwendet.');
   fs.unlinkSync(this.lockFile);this.acquireLock();
  }
 }
 releaseLock(){if(this.ownsLock){try{fs.unlinkSync(this.lockFile);}catch{}this.ownsLock=false;}}
 validateState(s){
  if(s.firstAt!==null&&!finite(s.firstAt)||s.lastAt!==null&&!finite(s.lastAt)||s.version!==1||s.timeZone!==this.timeZone||!s.days||!s.hours||!Array.isArray(s.recent)||s.recent.length>240||Object.keys(s.days).some(k=>!validDay(k))||Object.values(s.days).some(d=>Object.keys(blank()).some(k=>!finite(d[k])||d[k]<0))||s.cursor&&(!journalPattern.test(s.cursor.file)||!Number.isInteger(s.cursor.bytes)||s.cursor.bytes<0))throw new Error('Ungültiges Energieaggregat oder geänderte Zeitzone.');
 }
 zoned(at){
  const p=Object.fromEntries(this.formatter.formatToParts(new Date(at)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
  const day=`${p.year}-${p.month}-${p.day}`;
  return {day,hour:`${day}T${p.hour}:00 ${p.timeZoneName}`,label:`${p.hour}:00`,zone:p.timeZoneName};
 }
 midnight(day){
  if(this.midnights.has(day))return this.midnights.get(day);
  const target=Date.parse(day+'T00:00:00Z');let guess=target;
  const f=this.clockFormatter;
  for(let i=0;i<5;i++){const p=Object.fromEntries(f.formatToParts(guess).map(x=>[x.type,x.value]));const local=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);const difference=target-local;if(!difference)break;guess+=difference;}
  this.midnights.set(day,guess);return guess;
 }
 replay(){
  const cursor=this.state.cursor;
  for(const file of fs.readdirSync(this.directory).filter(f=>journalPattern.test(f)).sort()){
   if(cursor&&file<cursor.file)continue;
   const full=path.join(this.directory,file),stat=fs.statSync(full);if(stat.size>64*1024*1024)throw new Error('Energiejournal ist unerwartet groß. Datensicherung prüfen.');
   const start=cursor&&file===cursor.file?cursor.bytes:0;if(start>stat.size)throw new Error('Energiejournal wurde gekürzt. Sicherung prüfen.');
   let buffer=fs.readFileSync(full).subarray(start),offset=start;
   const last=buffer.lastIndexOf(10);
   if(buffer.length&&last!==buffer.length-1){fs.truncateSync(full,start+last+1);buffer=buffer.subarray(0,last+1);this.notice='Unvollständigen letzten Journaleintrag nach Neustart verworfen.';}
   for(const line of buffer.toString('utf8').split('\n')){
    if(!line)continue;let event;try{event=JSON.parse(line);this.validateEvent(event);}catch{throw new Error('Energiejournal enthält einen beschädigten Eintrag. Datensicherung prüfen.');}
    offset+=Buffer.byteLength(line+'\n');this.apply(event);this.state.cursor={file,bytes:offset};
   }
  }
 }
 validateEvent(e){
  if(e.v!==1||!finite(e.at)||e.at<0||!(e.watts===null||validPower(e.watts))||!Array.isArray(e.parts)||e.parts.length>100||e.parts.some(p=>!finite(p.a)||!finite(p.b)||p.b<=p.a||!finite(p.kwh)||p.kwh<0||!(p.cost===null||finite(p.cost)&&p.cost>=0)||!['active','idle','unknown'].includes(p.activity)||!validPower(p.peak)))throw new Error('Ungültiger Messpunkt.');
 }
 priceAt(at){let price=null;for(const t of this.settings.tariffs){if(t.from>at)break;price=t.price;}return price;}
 setTariff(value){
  const price=Number(value);if(value===null||value===''||!finite(price)||price<0||price>10)throw new Error('Strompreis zwischen 0 und 10 €/kWh eingeben.');
  const at=this.now(),old=this.settings.tariffs.at(-1);
  if(old&&old.price===price)return this.settings;
  if(old&&at<=old.from)throw new Error('Systemuhr prüfen; Tarifzeit liegt nicht nach der letzten Änderung.');
  const next={version:1,tariffs:[...this.settings.tariffs,{from:at,price}]};
  atomic(this.settingsFile,JSON.stringify(next));this.settings=next;return next;
 }
 parts(previous,reading){
  const start=previous.at,end=reading.at,duration=(end-start)/1000;
  if(previous.power!=='on'||reading.power!=='on'||!validPower(previous.watts)||!validPower(reading.watts)||duration<=0||duration>this.poll*2.5)return [];
  const cuts=[start,end,...this.settings.tariffs.filter(t=>t.from>start&&t.from<end).map(t=>t.from)];
  // Minute boundaries also split local midnight and DST folds, including half-hour zones.
  for(let t=Math.floor(start/60000)*60000+60000;t<end;t+=60000)cuts.push(t);
  cuts.sort((a,b)=>a-b);const unique=[...new Set(cuts)],parts=[];
  const watts=t=>previous.watts+(reading.watts-previous.watts)*(t-start)/(end-start);
  for(let i=1;i<unique.length;i++){
   const a=unique[i-1],b=unique[i],w0=watts(a),w1=watts(b),kwh=(w0+w1)/2*(b-a)/3600000000,price=this.priceAt(a);
   parts.push({a,b,kwh,cost:price===null?null:kwh*price,peak:Math.max(w0,w1),activity:previous.guests===null?'unknown':previous.guests>0?'active':'idle',cpu:previous.cpu});
  }
  return parts;
 }
 record(input){
  if(this.closed)return false;
  const at=input.at;
  if(!finite(at)||at<0)throw new Error('Messzeit ist ungültig.');
  if(this.state.lastAt!==null&&at<=this.state.lastAt){this.previous=null;this.notice='Rückwärts laufende oder doppelte Messzeit ausgelassen. Systemuhr prüfen.';return false;}
  const reading={at,source:typeof input.source==='string'?input.source.slice(0,100):null,meterNotice:typeof input.meterNotice==='string'?input.meterNotice.slice(0,400):null,watts:input.power==='on'&&validPower(input.watts)?input.watts:null,cpu:finite(input.cpu)&&input.cpu>=0&&input.cpu<=1?input.cpu:null,guests:Number.isInteger(input.guests)&&input.guests>=0?input.guests:null,power:['on','off'].includes(input.power)?input.power:'unknown'};
  if(reading.power!=='on'){reading.source=null;reading.meterNotice=reading.power==='off'?'Server ausgeschaltet. Verbrauchs- und Kostenzählung pausiert.':'Serverstatus nicht bestätigt. Keine Verbrauchs- oder Kostenfortschreibung.';}
  const event={v:1,...reading,parts:this.previous?this.parts(this.previous,reading):[]};this.validateEvent(event);
  const file=`readings-${new Date(at).toISOString().slice(0,10)}.jsonl`,full=path.join(this.directory,file),line=JSON.stringify(event)+'\n';let fd,originalSize=0,committed=false;
  try{
   fd=fs.openSync(full,'a',0o600);originalSize=fs.fstatSync(fd).size;fs.writeFileSync(fd,line);fs.fsyncSync(fd);const bytes=fs.fstatSync(fd).size;fs.closeSync(fd);fd=undefined;
   committed=true;this.apply(event);this.state.cursor={file,bytes};this.previous=reading;this.error=null;
   if(this.now()-this.lastCheckpoint>=300000){this.checkpoint();this.prune();}
   return true;
  }catch{if(!committed&&fd!==undefined)try{fs.ftruncateSync(fd,originalSize);fs.fsyncSync(fd);}catch{}this.previous=null;this.error='Energieaufzeichnung konnte nicht gespeichert werden. Speicherplatz und Schreibrechte prüfen.';return false;}
  finally{if(fd!==undefined)fs.closeSync(fd);}
 }
 apply(event){
  if(this.state.lastAt!==null&&event.at<=this.state.lastAt)throw new Error('Unsortiertes oder doppeltes Energiejournal.');
  for(const p of event.parts){
   const z=this.zoned((p.a+p.b)/2),seconds=(p.b-p.a)/1000;
   const day=this.state.days[z.day]??={...blank()};
   const hour=this.state.hours[z.hour]??={...blank(),day:z.day,label:z.label,zone:z.zone,time:p.a};
   for(const bucket of [day,hour]){
    bucket.kwh+=p.kwh;bucket.seconds+=seconds;bucket.peak=Math.max(bucket.peak,p.peak);
    if(p.cost!==null){bucket.cost+=p.cost;bucket.costedSeconds+=seconds;}
    bucket[p.activity+'Kwh']+=p.kwh;
    if(p.activity==='active')bucket.activeSeconds+=seconds;
    if(p.activity==='idle')bucket.idleSeconds+=seconds;
    if(finite(p.cpu)){bucket.cpuSum+=p.cpu*seconds;bucket.cpuSeconds+=seconds;}
   }
  }
  this.state.firstAt??=event.at;this.state.lastAt=event.at;
  this.state.recent.push({at:event.at,source:event.source||null,meterNotice:event.meterNotice||null,watts:event.watts,cpu:event.cpu,guests:event.guests,power:event.power,kwh:event.parts.reduce((s,p)=>s+p.kwh,0),seconds:event.parts.reduce((s,p)=>s+(p.b-p.a)/1000,0)});
  this.state.recent=this.state.recent.slice(-240);
  const cutoff=addDays(this.zoned(event.at).day,-8);for(const [key,h] of Object.entries(this.state.hours))if(h.day<cutoff)delete this.state.hours[key];
 }
 checkpoint(){
  const bytes=JSON.stringify(this.state);
  if(this.checkpointBytes)atomic(this.snapshotFile+'.bak',this.checkpointBytes);
  atomic(this.snapshotFile,bytes);this.checkpointBytes=bytes;this.lastCheckpoint=this.now();
 }
 prune(){
  const cutoff=new Date(this.now()-this.retention*86400000).toISOString().slice(0,10);
  const expired=fs.readdirSync(this.directory).filter(f=>journalPattern.test(f)&&f.slice(9,19)<cutoff&&f!==this.state.cursor?.file);
  // Both checkpoints must cover retired journal files, including after a long shutdown.
  if(expired.length&&this.checkpointBytes)atomic(this.snapshotFile+'.bak',this.checkpointBytes);
  for(const file of expired)fs.unlinkSync(path.join(this.directory,file));
 }
 close(){if(this.closed)return;try{this.checkpoint();}catch{this.error='Energieaggregate konnten nicht gesichert werden; Journale enthalten die letzten Messpunkte.';}finally{this.closed=true;this.releaseLock();}}
 range(query={}){
  const today=this.zoned(this.now()).day,kind=query.range||'month';let from,to=today;
  if(kind==='today')from=today;else if(kind==='week')from=addDays(today,-6);else if(kind==='month')from=today.slice(0,7)+'-01';else if(kind==='year')from=today.slice(0,4)+'-01-01';else if(kind==='all')from=this.state.firstAt===null?today:this.zoned(this.state.firstAt).day;else if(kind==='custom'){from=query.from;to=query.to;}else throw new Error('Ungültiger Energiezeitraum.');
  if(!validDay(from)||!validDay(to)||from>to||Date.parse(to)-Date.parse(from)>3660*86400000||to>today)throw new Error('Gültigen Zeitraum bis heute wählen (maximal zehn Jahre).');
  return {kind,from,to};
 }
 report(query={}){
  const range=this.range(query),today=this.zoned(this.now()).day,days=[];
  for(let day=range.from;day<=range.to;day=addDays(day,1)){
   const duration=(Math.min(this.midnight(addDays(day,1)),this.now())-this.midnight(day))/1000;
   const d=this.state.days[day]||blank();days.push({day,...d,expectedSeconds:Math.max(0,duration),coverage:duration>0?Math.min(1,d.seconds/duration):0});
  }
  const total=blank();for(const d of days)for(const key of Object.keys(total))total[key]=key==='peak'?Math.max(total[key],d[key]):total[key]+d[key];
  const expectedSeconds=days.reduce((s,d)=>s+d.expectedSeconds,0);
  let chart;
  if(range.kind==='today'){
   const hours=new Map();for(let t=this.midnight(today);t<=this.now();t+=60000){const z=this.zoned(t);if(!hours.has(z.hour))hours.set(z.hour,{...blank(),day:today,label:z.label,zone:z.zone,time:t});}
   chart=[...hours.entries()].map(([key,empty])=>{const h=this.state.hours[key]||empty;return {...h,label:h.label+' '+h.zone};});
  }
  else if(range.kind==='year'||range.kind==='all'){
   const months={};for(const d of days){const key=d.day.slice(0,7),m=months[key]??={...blank(),label:key};for(const k of Object.keys(blank()))m[k]=k==='peak'?Math.max(m[k],d[k]):m[k]+d[k];}chart=Object.values(months);
  }else chart=days.map(d=>({...d,label:d.day}));
  return {version:1,timeZone:this.timeZone,generatedAt:this.now(),range,summary:{...total,expectedSeconds,coverage:expectedSeconds?Math.min(1,total.seconds/expectedSeconds):0,averageWatts:total.seconds?total.kwh*3600000/total.seconds:null,averageCPU:total.cpuSeconds?total.cpuSum/total.cpuSeconds:null},chart,days:days.reverse(),recent:this.state.recent.slice().reverse(),firstAt:this.state.firstAt,lastAt:this.state.lastAt,latest:this.state.recent.at(-1)||null,tariff:{price:this.priceAt(this.now()),history:this.settings.tariffs},error:this.error,notice:this.notice,retentionDays:this.retention};
 }
 export(){return {format:'idrac-energy-export-v1',exportedAt:new Date(this.now()).toISOString(),timeZone:this.timeZone,tariffs:this.settings.tariffs,days:this.state.days,hours:this.state.hours,recent:this.state.recent,firstAt:this.state.firstAt,lastAt:this.state.lastAt};}
}
