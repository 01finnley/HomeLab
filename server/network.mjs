import net from 'node:net';
export function ipv4Number(ip) {
  if (net.isIP(ip) !== 4) return null;
  return ip.split('.').reduce((n, v) => (n * 256 + Number(v)) >>> 0, 0);
}
export function allowedIP(ip, cidrs) {
  if (ip === '::1') return true;
  ip = ip?.replace(/^::ffff:/, '');
  const number = ipv4Number(ip);
  if (number === null) return false;
  return cidrs.some(cidr => {
    const [base, bits] = cidr.split('/');
    const mask = Number(bits) === 0 ? 0 : (0xffffffff << (32 - Number(bits))) >>> 0;
    return ((number & mask) >>> 0) === ((ipv4Number(base) & mask) >>> 0);
  });
}
