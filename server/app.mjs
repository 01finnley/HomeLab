import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { allowedIP } from './config.mjs';
import { ServiceError } from './providers.mjs';
import {seedDemoEnergy} from './energy-demo.mjs';
import {EnergyStore} from './energy.mjs';
import {sampleSnapshot} from './telemetry.mjs';
import {guestIdentity} from './guest.mjs';
const PUBLIC_FILES = new Map([['/','index.html'],['/boot.js','boot.js'],['/app.js','app.js'],['/startup.mjs','startup.mjs'],['/navigation.mjs','navigation.mjs'],['/insights.mjs','insights.mjs'],['/energy-ui.mjs','energy-ui.mjs'],['/style.css','style.css'],['/favicon.svg','favicon.svg'],['/manifest.webmanifest','manifest.webmanifest'],['/icon-192.png','icon-192.png'],['/icon-512.png','icon-512.png'],['/apple-touch-icon.png','apple-touch-icon.png']]);
export function createApp(c, providers, {automatic=true}={}) {
  let energy=null,energyFailure=null,disposed=false,monitorTimer=null;
  try{energy=new EnergyStore({directory:c.energyDirectory,timeZone:c.energyZone,poll:Math.max(c.poll,c.energyPoll),retention:c.energyRetention});if(c.demo)seedDemoEnergy(energy);}catch(err){energy?.close();energy=null;energyFailure=err.code?'Energiespeicher nicht verfügbar. Datenordner und Schreibrechte prüfen.':err.message;}
  const energyMeta=()=>{if(!energy)return {ok:false,error:energyFailure,automatic};const today=energy.state.days[energy.zoned(Date.now()).day];return {ok:!energy.error,error:energy.error,automatic,poll:c.energyPoll,timeZone:c.energyZone,kwh:today?.kwh??0,lastAt:energy.state.lastAt,tariff:energy.priceAt(Date.now())};};
  const csrf = crypto.randomBytes(32).toString('hex');
  const challenges=new Map(), rate=new Map();
  let busy=false, lastAction=0, cache=null, pending=null,revision=0;
  const guestCache=new Map();
  const logDir=path.join(c.root,'logs');
  fs.mkdirSync(logDir,{recursive:true,mode:0o700});
  const auditFile=path.join(logDir,'audit.jsonl');
  const audit=(entry)=>{
    if (fs.existsSync(auditFile) && fs.statSync(auditFile).size > 1024*1024) fs.renameSync(auditFile,auditFile+'.1');
    fs.appendFileSync(auditFile,JSON.stringify({time:new Date().toISOString(),...entry})+'\n',{mode:0o600});
  };
  const history=[];
  async function status(){
    if(cache && Date.now()-cache.timestamp<c.poll*1000)return cache;
    if(pending)return pending;
    const startedRevision=revision;
    pending=(async()=>{
      const collect=async(fn)=>{try{return {ok:true,data:await fn(),error:null};}catch(err){return {ok:false,data:null,error:err instanceof ServiceError?err.message:'Dienstabfrage fehlgeschlagen.'};}};
      const [idrac,proxmox]=await Promise.all([collect(providers.idrac),collect(providers.proxmox)]);
      const time=Date.now();
      history.push(sampleSnapshot(time,idrac,proxmox));
      if(history.length>240)history.shift();
      const sample=history.at(-1);
      if(energy&&!disposed)energy.record({at:idrac.ok&&Number.isFinite(idrac.data.sampledAt)?idrac.data.sampledAt:time,watts:sample.power,cpu:sample.cpu,guests:sample.running,source:sample.powerSensor,meterNotice:sample.powerNotice,power:idrac.ok?idrac.data.power:'unknown'});
      const snapshot={timestamp:time,idrac,proxmox,history:[...history],energy:energyMeta()};
      if(startedRevision===revision)cache=snapshot;
      return snapshot;
    })();
    try{return await pending;}finally{pending=null;}
  }
  const targetKey=t=>JSON.stringify(t);
  function validateTarget(t){
    if(!t || typeof t!=='object' || Array.isArray(t))throw new ServiceError('Ungültige Aktion.',400);
    if(t.kind==='idrac'){
      if(Object.keys(t).some(k=>!['kind','action'].includes(k)) || !['on','soft','off','reset','cycle'].includes(t.action))throw new ServiceError('Ungültige IPMI-Aktion.',400);
      if(!c.actions)throw new ServiceError('iDRAC-Aktionen sind in .env deaktiviert.',403);
      if(['off','reset','cycle'].includes(t.action)&&!c.hardPower)throw new ServiceError('Harte Power-Aktionen sind deaktiviert.',403);
      return {kind:'idrac',action:t.action};
    }
    if(t.kind==='guest'){
      if(Object.keys(t).some(k=>!['kind','node','type','vmid','action'].includes(k)) || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(t.node) || !['qemu','lxc'].includes(t.type) || !Number.isInteger(t.vmid) || t.vmid<100 || t.vmid>999999999 || !['start','shutdown','reboot'].includes(t.action))throw new ServiceError('Ungültige Gast-Aktion.',400);
      if(!c.pveActions)throw new ServiceError('Proxmox-Aktionen sind in .env deaktiviert.',403);
      return {kind:'guest',node:t.node,type:t.type,vmid:t.vmid,action:t.action};
    }
    throw new ServiceError('Unbekanntes Ziel.',400);
  }
  async function body(req){
    let data='';
    for await(const chunk of req){data+=chunk;if(data.length>8192)throw new ServiceError('Anfrage zu groß.',413);}
    try{return JSON.parse(data);}catch{throw new ServiceError('Ungültiges JSON.',400);}
  }
  const send=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    try{
      const ip=req.socket.remoteAddress;
      if(!allowedIP(ip,c.cidrs))throw new ServiceError('Zugriff nur aus erlaubtem LAN/VPN.',403);
      const host=(req.headers.host||'').toLowerCase();
      if(!c.hosts.includes(host))throw new ServiceError('Host nicht freigegeben. ALLOWED_HOSTS prüfen.',403);
      // Do not trust forwarded headers; connect directly or configure a firewall-protected TLS proxy.
      if(req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site']))throw new ServiceError('Fremder Browser-Ursprung gesperrt.',403);
      if(req.headers.origin && ![`http://${host}`,`https://${host}`].includes(req.headers.origin))throw new ServiceError('Fremder Ursprung gesperrt.',403);
      if(rate.size>1024)rate.clear();
      const count=rate.get(ip)||{time:Date.now(),n:0};
      if(Date.now()-count.time>60000){count.time=Date.now();count.n=0;}
      count.n++;rate.set(ip,count);
      if(count.n>180)throw new ServiceError('Zu viele Anfragen. Eine Minute warten.',429);
      const url=new URL(req.url,`http://${host}`);
      const route=url.pathname;
      if(req.method==='GET'&&PUBLIC_FILES.has(route)){
        const file=PUBLIC_FILES.get(route), content=fs.readFileSync(path.join(c.root,'public',file));
        res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.png')?'image/png':file.endsWith('.webmanifest')?'application/manifest+json':'image/svg+xml'});res.end(content);return;
      }
      if(req.method==='GET'&&route==='/api/bootstrap')return send(res,200,{version:'0.6.0',energy:energyMeta(),services:c.services||[],requestTimeout:c.timeout*4+10000,csrf,demo:c.demo,poll:c.poll,actions:c.actions,hardPower:c.hardPower,pveActions:c.pveActions,insecureTLS:c.insecureTLS,idracHost:c.idracHost,pveURL:c.pveURL.origin});
      if(req.method==='GET'&&route==='/api/status')return send(res,200,await status());

      if(req.method==='GET'&&['/api/energy','/api/energy/export'].includes(route)){
        if(!energy)throw new ServiceError(energyFailure,503);
        if(route.endsWith('/export')){res.setHeader('Content-Disposition','attachment; filename="idrac-energy-history.json"');return send(res,200,energy.export());}
        try{return send(res,200,{...energy.report(Object.fromEntries(url.searchParams)),automatic,interval:c.energyPoll,demo:c.demo});}catch{throw new ServiceError('Ungültiger Zeitraum. Anfang, Ende und Zeitzone prüfen.',400);}
      }
      if(req.method==='POST'&&route==='/api/energy/tariff'){
        if(req.headers['x-csrf-token']!==csrf)throw new ServiceError('Sicherheits-Token ungültig. Seite neu laden.',403);
        if(!req.headers.origin)throw new ServiceError('Origin-Header erforderlich.',403);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
        if(!energy)throw new ServiceError(energyFailure,503);
        const b=await body(req);
        if(!b||Object.keys(b).some(k=>k!=='price')||typeof b.price!=='number'||!Number.isFinite(b.price)||b.price<0||b.price>10)throw new ServiceError('Gültigen Strompreis zwischen 0 und 10 €/kWh eingeben.',400);
        try{energy.setTariff(b.price);cache=null;return send(res,200,{message:'Strompreis gespeichert. Gilt ab jetzt für neue Messintervalle.',tariff:energy.settings});}catch{throw new ServiceError('Strompreis konnte nicht gespeichert werden. Schreibrechte und Systemuhr prüfen.',503);}
      }
      if(req.method==='GET'&&route==='/api/guest'){
        const target=guestIdentity(Object.fromEntries(url.searchParams));
        const key=JSON.stringify(target);
        let entry=guestCache.get(key);
        if(!entry||(!entry.pending&&entry.expires<Date.now())){
          if(guestCache.size>=100)guestCache.clear();
          entry={expires:0,promise:null,pending:true};
          entry.promise=providers.guest(target).then(detail=>{entry.pending=false;entry.expires=Date.now()+c.poll*1000;return {...detail,timestamp:Date.now()};}).catch(err=>{if(guestCache.get(key)===entry)guestCache.delete(key);throw err;});
          guestCache.set(key,entry);
        }
        return send(res,200,await entry.promise);
      }
      if(req.method==='GET'&&route==='/api/diagnostics'){
        const snapshot=await status();
        res.setHeader('Content-Disposition','attachment; filename="idrac-diagnostics.json"');
        return send(res,200,{version:'0.6.0',exportedAt:new Date().toISOString(),demo:c.demo,...snapshot});
      }
      if(req.method==='GET'&&route==='/api/audit'){
        const lines=fs.existsSync(auditFile)?fs.readFileSync(auditFile,'utf8').trim().split('\n').filter(Boolean).slice(-40).map(x=>JSON.parse(x)):[];
        return send(res,200,lines.reverse());
      }
      if(req.method==='GET'&&route==='/api/task'){
        const node=url.searchParams.get('node'), upid=url.searchParams.get('upid');
        if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(node||'')||!/^UPID:[A-Za-z0-9:_.@!\-]{1,512}$/.test(upid||''))throw new ServiceError('Ungültiger Auftrag.',400);
        return send(res,200,await providers.task(node,upid));
      }
      if(req.method==='POST'&&['/api/confirm','/api/action'].includes(route)){
        if(req.headers['x-csrf-token']!==csrf)throw new ServiceError('Sicherheits-Token ungültig. Seite neu laden.',403);
        if(!req.headers.origin)throw new ServiceError('Origin-Header erforderlich.',403);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
        const b=await body(req), target=validateTarget(b.target);
        if(route==='/api/confirm'){
          for(const [id,ch] of challenges)if(ch.expires<Date.now())challenges.delete(id);
          if(challenges.size>=100)throw new ServiceError('Zu viele offene Bestätigungen.',429);
          const id=crypto.randomBytes(24).toString('hex');
          const phrase=target.kind==='idrac'?'R720':String(target.vmid);
          challenges.set(id,{key:targetKey(target),ip,phrase,expires:Date.now()+60000});
          return send(res,200,{id,phrase,expiresIn:60});
        }
        const ch=challenges.get(b.confirmation);
        challenges.delete(b.confirmation);
        if(!ch||ch.ip!==ip||ch.expires<Date.now()||ch.key!==targetKey(target)||b.phrase!==ch.phrase)throw new ServiceError('Bestätigung ungültig oder abgelaufen. Erneut bestätigen.',409);
        if(busy||Date.now()-lastAction<10000)throw new ServiceError('Eine Aktion läuft oder die 10-Sekunden-Sperre ist aktiv.',409);
        busy=true;lastAction=Date.now();
        try{
          // Persist intent before acting; if audit cannot be written, no command is sent.
          audit({ip,target,result:'requested',demo:c.demo});
          const result=target.kind==='idrac'?await providers.idracAction(target.action):await providers.guestAction(target);
          audit({ip,target,result:'accepted',demo:c.demo});revision++;cache=null;guestCache.clear();
          return send(res,200,result);
        }catch(err){
          try{audit({ip,target,result:'failed-or-unknown',demo:c.demo});}catch{}
          throw err;
        }finally{busy=false;}
      }
      throw new ServiceError('Nicht gefunden.',404);
    }catch(err){
      if(!res.headersSent)send(res,err instanceof ServiceError?err.status:500,{error:err instanceof ServiceError?err.message:'Interner Fehler. Konfiguration und Schreibrechte prüfen.'});
      else res.end();
    }
  });
  server.on('listening',()=>{if(!automatic)return;const run=async()=>{const started=Date.now();try{await status();}catch{}if(!disposed)monitorTimer=setTimeout(run,Math.max(500,c.energyPoll*1000-(Date.now()-started))).unref();};monitorTimer=setTimeout(run,0).unref();});
  server.on('close',()=>{disposed=true;clearTimeout(monitorTimer);energy?.close();});
  server.requestTimeout=20000;server.headersTimeout=15000;
  return server;
}
