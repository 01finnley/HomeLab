import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { allowedIP } from './config.mjs';
import { ServiceError } from './providers.mjs';
import {seedDemoEnergy} from './energy-demo.mjs';
import {EnergyStore} from './energy.mjs';
import {sampleSnapshot} from './telemetry.mjs';
import {createObserver} from './observer.mjs';
import {createEditor} from './editor.mjs';
import {createDevices} from './devices.mjs';
import {createCameraHub} from './camera-hub.mjs';
import {createPresence} from './presence.mjs';
import {createPresenceJournal} from './presence-journal.mjs';
import {createPresenceRecorder} from './presence-recorder.mjs';
import {createAmbilight} from './ambilight.mjs';
import {createShow} from './show.mjs';
import {guestIdentity} from './guest.mjs';
const PUBLIC_FILES = new Map([['/camera-feed.mjs','camera-feed.mjs'],['/ambilight','ambilight.html'],['/ambilight/','ambilight.html'],['/ambilight.js','ambilight.js'],['/ambilight.css','ambilight.css'],['/ambilight-model.mjs','ambilight-model.mjs'],['/','index.html'],['/show','room-display.html'],['/show/','room-display.html'],['/show-model.mjs','show-model.mjs'],['/show-display.mjs','show-display.mjs'],['/room','room-display.html'],['/room/','room-display.html'],['/room-display.js','room-display.js'],['/room-display.css','room-display.css'],['/room-tour.mjs','room-tour.mjs'],['/room-fog.mjs','room-fog.mjs'],['/editor','editor.html'],['/editor/','editor.html'],['/editor.css','editor.css'],['/editor.js','editor.js'],['/editor-model.mjs','editor-model.mjs'],['/live','live.html'],['/live/','live.html'],['/live.css','live.css'],['/live-boot.js','live-boot.js'],['/live.js','live.js'],['/live-data.mjs','live-data.mjs'],['/devices-data.mjs','devices-data.mjs'],['/devices-ui.mjs','devices-ui.mjs'],['/camera-ui.mjs','camera-ui.mjs'],['/camera-model.mjs','camera-model.mjs'],['/camera.css','camera.css'],['/presence-journal-ui.mjs','presence-journal-ui.mjs'],['/presence-journal.css','presence-journal.css'],['/presence-ui.mjs','presence-ui.mjs'],['/devices-scene.mjs','devices-scene.mjs'],['/room-model.mjs','room-model.mjs'],['/room-renderer.mjs','room-renderer.mjs'],['/live-scene.mjs','live-scene.mjs'],['/observer-data.mjs','observer-data.mjs'],['/camera-flight.mjs','camera-flight.mjs'],['/file-galaxy.mjs','file-galaxy.mjs'],['/folder-branches.mjs','folder-branches.mjs'],['/file-universe.mjs','file-universe.mjs'],['/atlas-data.mjs','atlas-data.mjs'],['/story.mjs','story.mjs'],['/boot.js','boot.js'],['/app.js','app.js'],['/startup.mjs','startup.mjs'],['/navigation.mjs','navigation.mjs'],['/insights.mjs','insights.mjs'],['/energy-ui.mjs','energy-ui.mjs'],['/style.css','style.css'],['/favicon.svg','favicon.svg'],['/manifest.webmanifest','manifest.webmanifest'],['/icon-192.png','icon-192.png'],['/icon-512.png','icon-512.png'],['/apple-touch-icon.png','apple-touch-icon.png']]);
export function createApp(c, providers, {automatic=true,devices:deviceService=null,cameras:cameraService=null,journal:journalService=null,show:showService=null}={}) {
  let energy=null,energyFailure=null,disposed=false,monitorTimer=null;
  try{energy=new EnergyStore({directory:c.energyDirectory,timeZone:c.energyZone,poll:Math.max(c.poll,c.energyPoll),retention:c.energyRetention});if(c.demo)seedDemoEnergy(energy);}catch(err){energy?.close();energy=null;energyFailure=err.code?'Energiespeicher nicht verfügbar. Datenordner und Schreibrechte prüfen.':err.message;}
  const energyMeta=()=>{if(!energy)return {ok:false,error:energyFailure,automatic};const today=energy.state.days[energy.zoned(Date.now()).day];return {ok:!energy.error,error:energy.error,automatic,poll:c.energyPoll,timeZone:c.energyZone,kwh:today?.kwh??0,lastAt:energy.state.lastAt,power:energy.state.recent.at(-1)?.power||'unknown',tariff:energy.priceAt(Date.now())};};
  const csrf = crypto.randomBytes(32).toString('hex');
  const challenges=new Map(), rate=new Map();
  let busy=false, lastAction=0, cache=null, pending=null,revision=0;
  const guestCache=new Map();
  const observer=createObserver(c,providers);
  const editor=createEditor(c);
  const show=showService||createShow(c);
  const devices=deviceService||createDevices(c);
  const logDir=path.join(c.root,'logs');
  fs.mkdirSync(logDir,{recursive:true,mode:0o700});
  const auditFile=path.join(logDir,'audit.jsonl');
  const audit=(entry)=>{
    if (fs.existsSync(auditFile) && fs.statSync(auditFile).size > 1024*1024) fs.renameSync(auditFile,auditFile+'.1');
    fs.appendFileSync(auditFile,JSON.stringify({time:new Date().toISOString(),...entry})+'\n',{mode:0o600});
  };
  const cameras=cameraService||createCameraHub(c);
  const ambilight=createAmbilight(c,devices,cameras,{automatic,audit});let ambilightClosing=Promise.resolve();
  let journal;const recorder=journalService?null:createPresenceRecorder(c,{onSegment:(id,p)=>journal?.recordSegment(id,p),onState:(id,v)=>journal?.recordState(id,v)});
  journal=journalService||createPresenceJournal(c,{recorder});const unsubscribe=cameras.subscribe?.((id,image)=>recorder?.ingest(id,image));
  const demoImages=c.demo?['tablet','usb'].map(id=>({id,jpeg:fs.readFileSync(new URL('./demo-'+id+'.jpg',import.meta.url))})):[];
  const presence=createPresence(c,devices,{audit,blocked:id=>ambilight.blocked(id),observe:observation=>journal.observe(c.demo?{...observation,frames:demoImages.map(i=>({...i,at:Date.now()}))}:observation),...((c.cameraViewing||c.presenceLogEnabled&&c.presenceRecording!==false)&&!c.demo?{frame:async()=>cameras.frame('tablet'),usb:cameras.usb}:{})});
  async function ambilightStopForManual(){if(ambilight.snapshot().active||ambilight.snapshot().changing)await ambilight.stopForManual();}
  const cameraStreams=new Set(),mediaStreams=new Set();
  const history=[];
  async function status({fresh=false}={}){
    if(pending)return pending;
    if(!fresh&&cache && Date.now()-cache.timestamp<c.poll*1000)return cache;
    const startedRevision=revision;
    pending=(async()=>{
      const collect=async(fn)=>{try{return {ok:true,data:await fn(),error:null};}catch(err){return {ok:false,data:null,error:err instanceof ServiceError?err.message:'Dienstabfrage fehlgeschlagen.'};}};
      const [idrac,proxmox]=await Promise.all([collect(providers.idrac),collect(providers.proxmox)]);
      const time=Date.now();
      history.push(sampleSnapshot(time,idrac,proxmox));
      if(history.length>240)history.shift();
      const sample=history.at(-1);
      if(energy&&!disposed)energy.record({at:idrac.ok&&Number.isFinite(idrac.data.sampledAt)?idrac.data.sampledAt:time,watts:sample.power,cpu:sample.cpu,guests:sample.running,source:sample.powerSensor,meterNotice:sample.powerNotice,power:sample.serverPower});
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
  async function body(req,max=8192){
    let data='',bytes=0;
    req.setEncoding('utf8');
    for await(const chunk of req){bytes+=Buffer.byteLength(chunk);data+=chunk;if(bytes>max)throw new ServiceError('Anfrage zu groß.',413);}
    try{return JSON.parse(data);}catch{throw new ServiceError('Ungültiges JSON.',400);}
  }
  const send=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Security-Policy',"default-src 'self'; media-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    try{
      const ip=req.socket.remoteAddress;
      if(!allowedIP(ip,c.cidrs))throw new ServiceError('Zugriff nur aus erlaubtem LAN/VPN.',403);
      const host=(req.headers.host||'').toLowerCase();
      if(!c.hosts.includes(host))throw new ServiceError('Host nicht freigegeben. ALLOWED_HOSTS prüfen.',403);
      // Do not trust forwarded headers; connect directly or configure a firewall-protected TLS proxy.
      if(req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site']))throw new ServiceError('Fremder Browser-Ursprung gesperrt.',403);
      if(req.headers.origin && ![`http://${host}`,`https://${host}`].includes(req.headers.origin))throw new ServiceError('Fremder Ursprung gesperrt.',403);
      const url=new URL(req.url,`http://${host}`),route=url.pathname;
      const cameraFrame=req.method==='GET'&&/^\/api\/cameras\/(tablet|usb)\/frame$/.test(route),asset=req.method==='GET'&&PUBLIC_FILES.has(route);
      if(!asset){if(rate.size>1024)rate.clear();const key=ip+(cameraFrame?':frames':':api'),count=rate.get(key)||{time:Date.now(),n:0};if(Date.now()-count.time>60000){count.time=Date.now();count.n=0;}count.n++;rate.set(key,count);if(count.n>(cameraFrame?900:180))throw new ServiceError('Zu viele Anfragen. Eine Minute warten.',429);}
      if(req.method==='GET'&&PUBLIC_FILES.has(route)){
        const file=PUBLIC_FILES.get(route), content=fs.readFileSync(path.join(c.root,'public',file));
        res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.png')?'image/png':file.endsWith('.webmanifest')?'application/manifest+json':'image/svg+xml'});res.end(content);return;
      }
      if(req.method==='GET'&&route==='/api/ambilight'){if(url.search)throw new ServiceError('Keine Ambilight-Parameter erforderlich.',400);return send(res,200,ambilight.snapshot());}
      if(req.method==='POST'&&['/api/ambilight/control','/api/ambilight/settings','/api/ambilight/detect','/api/ambilight/white'].includes(route)){
        if(url.search)throw new ServiceError('Keine Ambilight-Parameter erforderlich.',400);
        if(req.headers['x-csrf-token']!==csrf||!req.headers.origin)throw new ServiceError('Sicherheits-Token und eigener Ursprung erforderlich.',403);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
        const value=await body(req);
        if(route.endsWith('/white')){if(!value||Array.isArray(value)||Object.keys(value).length)throw new ServiceError('Keine Weißabgleich-Parameter erforderlich.',400);return send(res,200,await ambilight.whiteBalance());}
        if(route.endsWith('/detect')){if(!value||Array.isArray(value)||Object.keys(value).length)throw new ServiceError('Keine Erkennungsparameter erforderlich.',400);return send(res,200,await ambilight.detect());}
        if(route.endsWith('/settings')){audit({ip,target:{kind:'ambilight',action:'calibrate'},result:'requested',demo:c.demo});return send(res,200,await ambilight.configure(value));}
        return send(res,200,await ambilight.control(value));
      }
      if(req.method==='GET'&&route==='/api/show'){if(url.search)throw new ServiceError('Keine Showparameter erforderlich.',400);return send(res,200,await show.get());}
      if(req.method==='GET'&&route==='/api/bootstrap')return send(res,200,{version:'0.23.0',energy:energyMeta(),services:c.services||[],requestTimeout:c.timeout*5+10000,csrf,demo:c.demo,poll:c.poll,actions:c.actions,hardPower:c.hardPower,pveActions:c.pveActions,insecureTLS:c.insecureTLS,idracHost:c.idracHost,pveURL:c.pveURL.origin});
      if(route==='/api/devices'&&req.method==='GET'){if(url.search)throw new ServiceError('Keine Geräteparameter erforderlich.',400);return send(res,200,await devices.snapshot());}
      if(route==='/api/devices/control'&&req.method==='POST'){
        if(url.search)throw new ServiceError('Keine Geräteparameter erforderlich.',400);
        if(req.headers['x-csrf-token']!==csrf||!req.headers.origin)throw new ServiceError('Sicherheits-Token und eigener Ursprung erforderlich. Seite neu laden.',403);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
        const b=await body(req),record=(cmd,result)=>audit({ip,target:{kind:'light',...cmd},result,demo:c.demo});
        if(b?.id==='wiz'||b?.id==='lsc'&&ambilight.snapshot().settings.panels)await ambilightStopForManual();
        presence.manual();
        return send(res,200,await devices.control(b,{before:cmd=>record(cmd,'requested'),after:record}));
      }
      if(req.method==='GET'&&route==='/api/cameras'){if(url.search)throw new ServiceError('Keine Kameraparameter erforderlich.',400);return send(res,200,cameras.snapshot());}
      const cameraMatch=/^\/api\/cameras\/(tablet|usb)\/(frame|stream)$/.exec(route);
      if(req.method==='GET'&&cameraMatch){
        const [,id,kind]=cameraMatch,keys=[...url.searchParams.keys()];
        if(keys.length>2||keys.some(k=>!['at','delay','v'].includes(k))||new Set(keys).size!==keys.length||keys.includes('at')&&keys.includes('delay')||kind==='stream'&&(keys.includes('at')||keys.includes('v')))throw new ServiceError('Ungültige Kameraparameter.',400);
        for(const key of keys){const value=url.searchParams.get(key);if(!/^\d+(?:\.\d{1,3})?$/.test(value)||!Number.isFinite(Number(value)))throw new ServiceError('Ungültiger Kamera-Zeitpunkt.',400);if(key==='v'&&(!Number.isSafeInteger(Number(value))||Number(value)<0))throw new ServiceError('Ungültige Bildrevision.',400);}
        const at=keys.includes('at')?Number(url.searchParams.get('at')):null,delay=keys.includes('delay')?Number(url.searchParams.get('delay')):0;
        if(delay>30||at!==null&&(!Number.isSafeInteger(at)||at<0))throw new ServiceError('Maximal 30 Sekunden Rückblick verfügbar.',400);
        res.setHeader('Cross-Origin-Resource-Policy','same-origin');res.setHeader('Cache-Control','no-store, private, max-age=0');
        if(kind==='frame'){const frame=cameras.image(id,{at,delay});res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':frame.jpeg.length,'X-Frame-Time':String(frame.at)});res.end(frame.jpeg);return;}
        const camera=cameras.snapshot().cameras.find(x=>x.id===id);if(!camera?.enabled)throw new ServiceError('Kameraansicht deaktiviert.',503);
        if(cameraStreams.size>=12||[...cameraStreams].filter(s=>s.ip===ip).length>=4)throw new ServiceError('Zu viele Kameraansichten geöffnet.',429);
        res.writeHead(200,{'Content-Type':'multipart/x-mixed-replace; boundary=observer-frame','X-Accel-Buffering':'no'});res.flushHeaders();
        const entry={ip,res,timer:null};cameraStreams.add(entry);let last=null;
        const draw=()=>{try{const frame=cameras.image(id,{delay});if(frame.sequence===last||res.writableLength>2097152)return;last=frame.sequence;res.write(`--observer-frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${frame.jpeg.length}\r\nX-Frame-Time: ${frame.at}\r\n\r\n`);res.write(frame.jpeg);res.write('\r\n');}catch{}};
        entry.timer=setInterval(draw,Math.max(125,1000/(c.cameraFPS||5))).unref();res.on('close',()=>{clearInterval(entry.timer);cameraStreams.delete(entry);});draw();return;
      }
      if(req.method==='GET'&&route==='/api/presence/journal'){if(url.search)throw new ServiceError('Keine Journalparameter erforderlich.',400);return send(res,200,journal.snapshot());}
      if(req.method==='POST'&&route==='/api/presence/journal/settings'){
        if(url.search)throw new ServiceError('Keine Journalparameter erforderlich.',400);
        if(req.headers['x-csrf-token']!==csrf||!req.headers.origin)throw new ServiceError('Sicherheits-Token und eigener Ursprung erforderlich.',403);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
        const value=await body(req);if(!value||Array.isArray(value)||Object.keys(value).length!==1||typeof value.enabled!=='boolean')throw new ServiceError('Protokollierung ein oder aus wählen.',400);
        audit({ip,target:{kind:'journal',enabled:value.enabled},result:'requested',demo:c.demo});
        const result=await journal.setEnabled(value.enabled);audit({ip,target:{kind:'journal',enabled:value.enabled},result:'accepted',demo:c.demo});return send(res,200,result);
      }
      if(req.method==='POST'&&route==='/api/presence/journal/delete'){
        if(url.search)throw new ServiceError('Keine Löschparameter erforderlich.',400);
        if(req.headers['x-csrf-token']!==csrf||!req.headers.origin)throw new ServiceError('Sicherheits-Token und eigener Ursprung erforderlich.',403);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
        const value=await body(req);if(!value||Array.isArray(value)||Object.keys(value).length!==1||typeof value.id!=='string')throw new ServiceError('Ein Ereignis auswählen.',400);
        const result=await journal.remove(value.id);for(const s of mediaStreams)if(s.id===value.id){s.stream.destroy();s.res.destroy();}return send(res,200,result);
      }
      const journalVideo=/^\/api\/presence\/journal\/([a-f0-9-]{36})\/clip\/(\d{1,5})\.mp4$/.exec(route);
      if(['GET','HEAD'].includes(req.method)&&journalVideo){
        if(url.search)throw new ServiceError('Keine Videoparameter erforderlich.',400);
        if(mediaStreams.size>=12||[...mediaStreams].filter(s=>s.ip===ip).length>=4)throw new ServiceError('Zu viele Videoansichten geöffnet.',429);
        const v=journal.video(journalVideo[1],Number(journalVideo[2]));let start=0,end=v.size-1,code=200;
        res.setHeader('Content-Type','video/mp4');res.setHeader('Accept-Ranges','bytes');res.setHeader('Cross-Origin-Resource-Policy','same-origin');res.setHeader('Cache-Control','no-store, private, max-age=0');
        if(req.headers.range){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!m||!m[1]&&!m[2]){fs.closeSync(v.fd);res.writeHead(416,{'Content-Range':`bytes */${v.size}`});res.end();return;}
          if(!m[1]){start=Math.max(0,v.size-Number(m[2]));}else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
          if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=v.size||end<start||m[1]===''&&Number(m[2])===0){fs.closeSync(v.fd);res.writeHead(416,{'Content-Range':`bytes */${v.size}`});res.end();return;}code=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${v.size}`);
        }
        res.writeHead(code,{'Content-Length':end-start+1});if(req.method==='HEAD'){fs.closeSync(v.fd);res.end();return;}
        const stream=fs.createReadStream(null,{fd:v.fd,autoClose:true,start,end}),entry={ip,res,stream,id:journalVideo[1]};mediaStreams.add(entry);res.on('close',()=>{stream.destroy();mediaStreams.delete(entry);});stream.on('error',()=>res.destroy());stream.pipe(res);return;
      }
      const journalPhoto=/^\/api\/presence\/journal\/([a-f0-9-]{36})\/(tablet|usb)\.jpg$/.exec(route);
      if(req.method==='GET'&&journalPhoto){if(url.search)throw new ServiceError('Keine Bildparameter erforderlich.',400);const photo=journal.image(journalPhoto[1],journalPhoto[2]);res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':photo.jpeg.length,'X-Frame-Time':String(photo.at),'Cache-Control':'no-store, private, max-age=0','Cross-Origin-Resource-Policy':'same-origin'});res.end(photo.jpeg);return;}
      if(route==='/api/presence'){
        if(url.search)throw new ServiceError('Keine Präsenzparameter erforderlich.',400);
        if(req.method==='GET')return send(res,200,presence.snapshot());
        if(req.method==='POST'){
          if(req.headers['x-csrf-token']!==csrf||!req.headers.origin)throw new ServiceError('Sicherheits-Token und eigener Ursprung erforderlich.',403);
          if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
          return send(res,200,await presence.control(await body(req)));
        }
      }
      if(req.method==='GET'&&route==='/api/observer/files/catalog'){if(url.search)throw new ServiceError('Der Sternenkatalog benötigt keine Seitenparameter.',400);return send(res,200,await observer.fullCatalog());}
      if(req.method==='GET'&&route==='/api/observer/files')return send(res,200,await observer.filesPage(Object.fromEntries(url.searchParams)));
      if(req.method==='GET'&&route==='/api/observer/files/progress')return send(res,200,observer.fileProgress());
      if(req.method==='GET'&&route==='/api/observer')return send(res,200,await observer.snapshot());
      if(route.startsWith('/api/editor/')){
        const params=Object.fromEntries(url.searchParams);
        const only=(keys)=>{if([...url.searchParams.keys()].some(k=>!keys.includes(k))||new Set(url.searchParams.keys()).size!==[...url.searchParams.keys()].length)throw new ServiceError('Ungültige Editorparameter.',400);};
        if(req.method==='GET'){
          if(route==='/api/editor/info'){only([]);return send(res,200,await editor.call('info'));}
          if(route==='/api/editor/tree'){only(['path']);return send(res,200,await editor.call('tree',params.path||''));}
          if(route==='/api/editor/file'){only(['path']);return send(res,200,await editor.call('read',params.path));}
          if(route==='/api/editor/search'){only(['q']);return send(res,200,await editor.call('search',params.q||''));}
          if(route==='/api/editor/resolve'){only(['path']);return send(res,200,await editor.call('resolveAtlas',params.path||''));}
        }
        if(req.method==='POST'&&['/api/editor/save','/api/editor/create'].includes(route)){
          only([]);
          if(req.headers['x-csrf-token']!==csrf||!req.headers.origin)throw new ServiceError('Sicherheits-Token und eigener Ursprung erforderlich. Seite neu laden.',403);
          if(!req.headers['content-type']?.startsWith('application/json'))throw new ServiceError('JSON erforderlich.',415);
          const b=await body(req,(c.editorMaxBytes||1048576)*6+8192),save=route.endsWith('/save');
          if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!(save?['path','text','revision']:['path','kind']).includes(k)))throw new ServiceError('Ungültige Editoranfrage.',400);
          if(typeof b.path!=='string'||b.path.length>4096)throw new ServiceError('Ungültiger Editorpfad.',400);
          // Write audit intent before touching files; never log file content or credentials.
          audit({ip,target:{kind:'editor',operation:save?'save':'create',path:b.path},result:'requested',demo:c.demo});
          try{
            const result=save?await editor.call('save',b.path,b.text,b.revision):await editor.call('create',b.path,b.kind);
            audit({ip,target:{kind:'editor',operation:save?'save':'create',path:b.path},result:'accepted',demo:c.demo});
            return send(res,200,result);
          }catch(error){try{audit({ip,target:{kind:'editor',operation:save?'save':'create',path:b.path},result:'failed-or-unknown',demo:c.demo});}catch{}throw error;}
        }
        throw new ServiceError('Editorroute nicht gefunden.',404);
      }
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
        return send(res,200,{version:'0.23.0',exportedAt:new Date().toISOString(),demo:c.demo,...snapshot});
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
  const closeServer=server.close.bind(server);server.close=function(callback){for(const s of cameraStreams){clearInterval(s.timer);s.res.destroy();}cameraStreams.clear();for(const s of mediaStreams){s.stream.destroy();s.res.destroy();}mediaStreams.clear();return closeServer(callback);};
  server.on('listening',()=>{if(!automatic)return;cameras.start();journal.start?.();presence.start();const run=async()=>{const started=Date.now();try{await status({fresh:true});}catch{}if(!disposed)monitorTimer=setTimeout(run,Math.max(500,c.energyPoll*1000-(Date.now()-started))).unref();};monitorTimer=setTimeout(run,0).unref();});
  server.on('close',()=>{disposed=true;clearTimeout(monitorTimer);energy?.close();show.close();presence.close();unsubscribe?.();journal.close();ambilightClosing=ambilight.close().finally(()=>devices.close());cameras.close();for(const s of cameraStreams){clearInterval(s.timer);s.res.destroy();}cameraStreams.clear();});
  server.finalize=()=>Promise.allSettled([journal.finished?.()||Promise.resolve(),ambilightClosing]);
  server.requestTimeout=20000;server.headersTimeout=15000;
  return server;
}
