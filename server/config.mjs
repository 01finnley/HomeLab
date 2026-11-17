import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import {allowedIP,ipv4Number} from './network.mjs';
export {allowedIP,ipv4Number} from './network.mjs';
import {readServices} from './services.mjs';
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
  return { energyZone,energyPoll:number('ENERGY_POLL_SECONDS',30,5,300),energyRetention:number('ENERGY_RETENTION_DAYS',90,7,365),energyDirectory:path.resolve(root,demo?'data/demo-energy':env.ENERGY_DATA_DIR||'data/energy'),services, root, demo, bind, port, hosts, cidrs, idracHost, idracUser: env.IDRAC_USER || 'root',
    idracPassword: demo ? '' : secret(env,'IDRAC_PASSWORD',root), ipmitool: env.IPMITOOL_PATH || '/opt/homebrew/bin/ipmitool',
    actions: demo || bool('ACTIONS_ENABLED'), hardPower: bool('ALLOW_HARD_POWER'),
    pveURL, tokenID, tokenSecret: demo ? '' : secret(env,'PVE_TOKEN_SECRET',root), pveActions: demo || bool('PVE_ACTIONS_ENABLED'),
    insecureTLS: bool('PVE_TLS_INSECURE'), ca: env.PVE_CA_FILE ? fs.readFileSync(path.resolve(root,env.PVE_CA_FILE)) : undefined,
    poll: number('POLL_SECONDS',15,5,120), timeout: number('COMMAND_TIMEOUT_MS',15000,1000,60000) };
}
