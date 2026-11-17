import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import {cameraURL} from './presence-camera.mjs';
import {allowedIP,ipv4Number} from './network.mjs';
export {allowedIP,ipv4Number} from './network.mjs';
import {readServices} from './services.mjs';
import {readShowCards} from './show.mjs';
export function readEnv(file) {
  if (!fs.existsSync(file)) return {};
  const stat = fs.statSync(file);
  if ((stat.mode & 0o077) !== 0) throw new Error('.env muss mit chmod 600 geschützt werden.');
  const out = {};
  for (const [i, line] of fs.readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match) throw new Error(`Ungültige .env-Zeile ${i + 1}. KEY=value verwenden.`);
    let value = match[2].trim();
    if (/^["']/.test(value)) {
      if (value.at(-1) !== value[0]) throw new Error(`Unvollständige Anführungszeichen in Zeile ${i + 1}.`);
      value = value.slice(1, -1);
    }
    out[match[1]] = value;
  }
  return out;
}
function secret(env, key, root) {
  if (!env[`${key}_FILE`]) return env[key] || '';
  const file = path.resolve(root, env[`${key}_FILE`]);
  const stat = fs.statSync(file);
  if (!stat.isFile() || (stat.mode & 0o077)) throw new Error(`${key}_FILE muss eine geschützte Datei sein (chmod 600).`);
  return fs.readFileSync(file, 'utf8').trimEnd();
}
export function makeConfig(env = {}, root = process.cwd(), demo = false) {
  const number = (key, fallback, min, max) => {
    const value = Number(env[key] || fallback);
    if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${key} außerhalb des gültigen Bereichs.`);
    return value;
  };
  const bool = key => {
    if (env[key] && !['true','false'].includes(env[key])) throw new Error(`${key} muss true oder false sein.`);
    return env[key] === 'true';
  };
  const port = number('PORT', 3100, 1024, 65535);
  const cidrs = (env.ALLOWED_CIDRS || '127.0.0.1/32,10.0.10.0/24').split(',').map(x=>x.trim());
  for (const cidr of cidrs) {
    const [ip, bits, extra] = cidr.split('/');
    if (ipv4Number(ip) === null || !/^\d+$/.test(bits || '') || +bits > 32 || extra) throw new Error('ALLOWED_CIDRS: gültige IPv4-Netze erforderlich.');
    if (+bits < 8) throw new Error('ALLOWED_CIDRS: zu breites Netz. Mindestens /8 erforderlich.');
    if (!allowedIP(ip, ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8','100.64.0.0/10'])) throw new Error('Nur private LAN-/VPN-Netze sind erlaubt.');
    // Entire configured range must fit a private block, not just its first address.
    const count = 2 ** (32 - +bits), start = Math.floor(ipv4Number(ip) / count) * count;
    const end = start + count - 1;
    const asIP = n => [24,16,8,0].map(s => (n >>> s) & 255).join('.');
    if (!allowedIP(asIP(start), ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8','100.64.0.0/10']) || !allowedIP(asIP(end), ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8','100.64.0.0/10'])) throw new Error('CIDR überschreitet privaten Adressraum.');
  }
  const pveURL = new URL(env.PVE_URL || 'https://10.0.10.100:8006');
  if (pveURL.protocol !== 'https:' || pveURL.username || pveURL.password || pveURL.search || pveURL.hash || pveURL.pathname !== '/') throw new Error('PVE_URL: reine HTTPS-Basisadresse ohne Zugangsdaten erforderlich.');
  const hosts = (env.ALLOWED_HOSTS || `localhost:${port},127.0.0.1:${port}`).split(',').map(x=>x.trim().toLowerCase());
  if (hosts.some(x=>!/^([a-z0-9.-]+|\[::1\]):\d+$/.test(x))) throw new Error('ALLOWED_HOSTS: exakte host:port-Werte erforderlich.');
  const bind = demo ? '127.0.0.1' : env.BIND_HOST || '127.0.0.1';
  if (net.isIP(bind) !== 4 || (bind !== '0.0.0.0' && !allowedIP(bind, cidrs))) throw new Error('BIND_HOST muss eine erlaubte IPv4-Adresse oder 0.0.0.0 sein.');
  const idracHost = env.IDRAC_HOST || '10.0.10.150';
  if (!allowedIP(idracHost, ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8','100.64.0.0/10'])) throw new Error('IDRAC_HOST muss eine private IPv4-Adresse sein.');
  if (!allowedIP(pveURL.hostname, ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8','100.64.0.0/10'])) throw new Error('PVE_URL muss eine private IPv4-Adresse verwenden.');
  const tokenID = env.PVE_TOKEN_ID || '';
  if (tokenID && !/^[A-Za-z0-9_.-]+@[A-Za-z0-9_.-]+![A-Za-z0-9_.-]+$/.test(tokenID)) throw new Error('PVE_TOKEN_ID muss USER@REALM!TOKEN heißen.');
  const energyZone=env.ENERGY_TIMEZONE||'Europe/Berlin';
  try{new Intl.DateTimeFormat('en',{timeZone:energyZone}).format();}catch{throw new Error('ENERGY_TIMEZONE muss eine gültige IANA-Zeitzone sein.');}
  const services=demo ? [{vmid:100,label:'Home Assistant',url:'http://10.0.10.110:8123/'},{vmid:200,label:'AdGuard Home',url:'http://10.0.10.112/'}] : readServices(env.SERVICES_FILE,root);
  if(env.OBSERVER_FILES_ROOT&&env.OBSERVER_FILES_MANIFEST)throw new Error('Nur OBSERVER_FILES_ROOT oder OBSERVER_FILES_MANIFEST setzen.');
  const observerPath=key=>!demo&&env[key]?path.resolve(root,env[key]):null;
  const deviceHost=(key,fallback)=>{const host=env[key]||fallback;if(!allowedIP(host,['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16']))throw new Error(key+' muss eine private LAN-IPv4-Adresse sein.');return host;};
  const devicesConfig={devicesEnabled:demo||(env.DEVICES_ENABLED?bool('DEVICES_ENABLED'):true),devicesActions:demo||bool('DEVICES_ACTIONS_ENABLED'),wizHost:deviceHost('WIZ_HOST','10.0.10.19'),tapoHost:deviceHost('TAPO_HOST','10.0.10.39'),tapoPython:path.resolve(root,env.TAPO_PYTHON||'.venv-tapo/bin/python'),tapoUsername:demo?'':secret(env,'TAPO_USERNAME',root),tapoPassword:demo?'':secret(env,'TAPO_PASSWORD',root)};
  const lscKey=demo?'':secret(env,'LSC_LOCAL_KEY',root),lscID=demo?'':(env.LSC_DEVICE_ID||'');
  if(lscKey&&Buffer.byteLength(lscKey)!==16)throw Error('LSC_LOCAL_KEY muss genau 16 Bytes lang sein.');
  if(lscID&&!/^[A-Za-z0-9_-]{4,128}$/.test(lscID))throw Error('LSC_DEVICE_ID: VirtualID prüfen.');
  const lscVersion=env.LSC_VERSION||'3.3';if(!['3.3','3.4','3.5'].includes(lscVersion))throw Error('LSC_VERSION: 3.3, 3.4 oder 3.5 wählen.');
  Object.assign(devicesConfig,{lscEnabled:demo||bool('LSC_ENABLED'),lscHost:env.LSC_HOST?deviceHost('LSC_HOST',''):null,lscDeviceID:lscID,lscLocalKey:lscKey,lscVersion,lscPython:path.resolve(root,env.LSC_PYTHON||'.venv-lsc/bin/python')});
  const presenceURL=env.PRESENCE_CAMERA_URL||'http://10.0.10.33:2971/camera/stream';cameraURL(presenceURL);
  const presenceTargets=(env.PRESENCE_TARGETS||'wiz,tapo').split(',').map(x=>x.trim());
  if(!presenceTargets.length||presenceTargets.some(x=>!['wiz','tapo'].includes(x))||new Set(presenceTargets).size!==presenceTargets.length)throw Error('PRESENCE_TARGETS: wiz,tapo oder eines davon wählen.');
  const audioUID=env.PRESENCE_AUDIO_DEVICE_UID||'';if(audioUID.length>512||/[\x00-\x1f\x7f]/.test(audioUID))throw Error('PRESENCE_AUDIO_DEVICE_UID ungültig.');
  const usbUID=env.PRESENCE_USB_DEVICE_UID||'';if(usbUID.length>512||/[\x00-\x1f\x7f]/.test(usbUID))throw Error('PRESENCE_USB_DEVICE_UID ungültig.');
  if(!demo&&bool('PRESENCE_USB_ENABLED')&&!usbUID)throw Error('PRESENCE_USB_DEVICE_UID: Logitech auf dem Mac mini mit presence:usb:list auswählen.');
  if((env.PRESENCE_RECORD_AUDIO_DEVICE_UID||'').length>512||/[\x00-\x1f\x7f]/.test(env.PRESENCE_RECORD_AUDIO_DEVICE_UID||''))throw Error('PRESENCE_RECORD_AUDIO_DEVICE_UID ungültig.');
  const presenceConfig={presenceLogEnabled:demo||(env.PRESENCE_LOG_ENABLED?bool('PRESENCE_LOG_ENABLED'):bool('PRESENCE_ENABLED')),presenceLogDays:2,presenceRecording:env.PRESENCE_RECORD_ENABLED?bool('PRESENCE_RECORD_ENABLED'):true,presenceRecordFPS:number('PRESENCE_RECORD_FPS',5,1,8),presenceRecordMaxMiB:number('PRESENCE_RECORD_MAX_GIB',10,1,256)*1024,presenceRecordHelper:path.join(root,'.presence/ObserverRecorder.app/Contents/MacOS/ObserverRecorder'),presenceRecordAudio:!demo&&bool('PRESENCE_RECORD_AUDIO_ENABLED'),presenceRecordAudioUID:env.PRESENCE_RECORD_AUDIO_DEVICE_UID||'',presenceLogMaxEntries:number('PRESENCE_LOG_MAX_ENTRIES',500,10,2000),presenceLogMiB:number('PRESENCE_LOG_MAX_MIB',256,16,2048),cameraViewing:demo||(env.CAMERA_VIEW_ENABLED?bool('CAMERA_VIEW_ENABLED'):bool('PRESENCE_ENABLED')),cameraFPS:number('CAMERA_FPS',5,1,8),cameraBufferMiB:number('CAMERA_BUFFER_MIB',64,64,128),presenceUSBEnabled:!demo&&bool('PRESENCE_USB_ENABLED'),presenceUSBHelper:path.join(root,'.presence/ObserverCamera.app/Contents/MacOS/ObserverCamera'),presenceUSBDeviceUID:usbUID,presenceUSBX:number('PRESENCE_USB_CAMERA_X',126,-155,155),presenceUSBZ:number('PRESENCE_USB_CAMERA_Z',147,-175,175),presenceUSBYaw:number('PRESENCE_USB_CAMERA_YAW_DEGREES',-41,-180,180),presenceUSBHFOV:number('PRESENCE_USB_CAMERA_HFOV',70,35,110),presenceUSBVFOV:number('PRESENCE_USB_CAMERA_VFOV',55,25,100),presenceUSBMirrored:bool('PRESENCE_USB_CAMERA_MIRRORED'),presenceAudioEnabled:!demo&&bool('PRESENCE_AUDIO_ENABLED'),presenceAudioHelper:path.join(root,'.presence/ObserverAudio.app/Contents/MacOS/ObserverAudio'),presenceAudioDeviceUID:audioUID,presenceAudioThreshold:number('PRESENCE_AUDIO_THRESHOLD_DB',-42,-75,-15),presenceAudioMargin:number('PRESENCE_AUDIO_MARGIN_DB',8,4,25),presenceIntervalMS:number('PRESENCE_INTERVAL_MS',1000,500,5000),presenceCameraX:Math.max(-155,Math.min(155,number('PRESENCE_CAMERA_X',126,-170,170))),presenceCameraZ:Math.max(-175,Math.min(175,number('PRESENCE_CAMERA_Z',147,-285,285))),presenceCameraYaw:number('PRESENCE_CAMERA_YAW_DEGREES',-13,-180,180),presenceCameraHFOV:number('PRESENCE_CAMERA_HFOV',70,35,110),presenceCameraVFOV:number('PRESENCE_CAMERA_VFOV',55,25,100),presenceCameraMirrored:bool('PRESENCE_CAMERA_MIRRORED'),presenceEnabled:demo||bool('PRESENCE_ENABLED'),presenceActions:demo||bool('PRESENCE_ACTIONS_ENABLED'),presenceURL,presenceTargets,presenceUsername:demo?'':secret(env,'PRESENCE_CAMERA_USERNAME',root),presencePassword:demo?'':secret(env,'PRESENCE_CAMERA_PASSWORD',root),presenceHelper:path.join(root,'.presence/presence-vision'),presenceEmptySeconds:number('PRESENCE_EMPTY_SECONDS',10,10,600),presenceDimSeconds:number('PRESENCE_DIM_SECONDS',3,2,30),presenceDimLevel:number('PRESENCE_DIM_LEVEL',15,1,50),presenceOnLevel:number('PRESENCE_ON_LEVEL',70,1,100),presenceManualSeconds:number('PRESENCE_MANUAL_SECONDS',600,30,3600),presenceConfidence:number('PRESENCE_CONFIDENCE_PERCENT',60,30,95)/100};
  return {ambilightEnabled:env.AMBILIGHT_ENABLED?bool('AMBILIGHT_ENABLED'):true,ambilightFPS:number('AMBILIGHT_FPS',4,1,5),ambilightHelper:path.join(root,'.presence/ambilight-colour'),showWeather:env.SHOW_WEATHER_ENABLED?bool('SHOW_WEATHER_ENABLED'):true,showCards:demo?[]:readShowCards(env.SHOW_CONTENT_FILE,root), ...devicesConfig,...presenceConfig,editorRoot:demo?path.join(root,'data/demo-editor-workspace'):env.EDITOR_ROOT?path.resolve(root,env.EDITOR_ROOT):null,editorWrite:demo||bool('EDITOR_WRITE_ENABLED'),editorLabel:env.EDITOR_LABEL||'Workspace',editorMaxBytes:number('EDITOR_MAX_KIB',1024,64,2048)*1024,observerFilesLimit:number('OBSERVER_FILES_LIMIT',250000,1000,1000000),observerFilesRoot:observerPath('OBSERVER_FILES_ROOT'),observerFilesManifest:observerPath('OBSERVER_FILES_MANIFEST'),observerFlowFile:observerPath('OBSERVER_FLOW_FILE'),observerLabel:env.OBSERVER_FILES_LABEL||'Datei-Atlas',energyZone,energyPoll:number('ENERGY_POLL_SECONDS',30,5,300),energyRetention:number('ENERGY_RETENTION_DAYS',90,7,365),energyDirectory:path.resolve(root,demo?'data/demo-energy':env.ENERGY_DATA_DIR||'data/energy'),services, root, demo, bind, port, hosts, cidrs, idracHost, idracUser: env.IDRAC_USER || 'root',
    idracPassword: demo ? '' : secret(env,'IDRAC_PASSWORD',root), ipmitool: env.IPMITOOL_PATH || '/opt/homebrew/bin/ipmitool',
    actions: demo || bool('ACTIONS_ENABLED'), hardPower: bool('ALLOW_HARD_POWER'),
    pveURL, tokenID, tokenSecret: demo ? '' : secret(env,'PVE_TOKEN_SECRET',root), pveActions: demo || bool('PVE_ACTIONS_ENABLED'),
    insecureTLS: bool('PVE_TLS_INSECURE'), ca: env.PVE_CA_FILE ? fs.readFileSync(path.resolve(root,env.PVE_CA_FILE)) : undefined,
    poll: number('POLL_SECONDS',15,5,120), timeout: number('COMMAND_TIMEOUT_MS',15000,1000,60000) };
}
