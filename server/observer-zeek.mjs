import net from 'node:net';
export function zeekReport(lines,{now=Date.now(),windowSeconds=300,scope='Zeek-Sensor'}={}){
 const connections=new Map();let malformed=0;
 for(const line of lines){if(!line.trim()||line.startsWith('#'))continue;let r;try{r=JSON.parse(line);}catch{malformed++;continue;}
  if(!r||typeof r!=='object'||Array.isArray(r)){malformed++;continue;}
  const lastAt=(r.ts+(Number.isFinite(r.duration)&&r.duration>=0?r.duration:0))*1000;
  if(!Number.isFinite(r.orig_bytes)||r.orig_bytes<0||!Number.isFinite(r.resp_bytes)||r.resp_bytes<0||!Number.isFinite(r.ts)||lastAt<now-windowSeconds*1000||lastAt>now+30000||!net.isIP(r['id.orig_h'])||!net.isIP(r['id.resp_h']))continue;
  const transport=['tcp','udp','icmp'].includes(r.proto)?r.proto:'other',service=typeof r.service==='string'&&/^[a-z0-9_,.-]{1,32}$/i.test(r.service)?r.service.toUpperCase():transport.toUpperCase(),bytes=v=>Number.isFinite(v)&&v>=0?v:0;
  const row={src:r['id.orig_h'],dst:r['id.resp_h'],port:r['id.resp_p'],protocol:service,transport,origBytes:bytes(r.orig_bytes),respBytes:bytes(r.resp_bytes),lastAt};connections.set(r.uid||JSON.stringify(row),row);
 }
 const protocols=new Map();for(const row of connections.values()){const key=row.protocol+'/'+row.transport,p=protocols.get(key)||{name:row.protocol,transport:row.transport,bytes:0,connections:0};p.bytes+=row.origBytes+row.respBytes;p.connections++;protocols.set(key,p);}
 return {version:1,label:'Zeek conn.log',scope,generatedAt:now,windowSeconds,protocols:[...protocols.values()].sort((a,b)=>b.bytes-a.bytes).slice(0,32),flows:[...connections.values()].sort((a,b)=>b.origBytes+b.respBytes-a.origBytes-a.respBytes).slice(0,80),truncated:connections.size>80||protocols.size>32,malformed};
}
