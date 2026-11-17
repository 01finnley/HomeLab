import test from 'node:test';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeConfig, allowedIP, readEnv } from '../server/config.mjs';
import {safeGuestConfig,safeGuestStatus,safeRRD,guestIdentity} from '../server/guest.mjs';
import {readServices} from '../server/services.mjs';
import { createApp } from '../server/app.mjs';
import { demoProviders, realProviders, parseSensors, ServiceError } from '../server/providers.mjs';
const rawGet=(url,headers={})=>new Promise((resolve,reject)=>{const req=http.get(url,{headers},res=>{res.resume();res.on('end',()=>resolve(res));});req.on('error',reject);});
const root=fs.mkdtempSync(path.join(os.tmpdir(),'idrac-tests-'));
fs.mkdirSync(path.join(root,'public'));fs.writeFileSync(path.join(root,'public','index.html'),'test');
process.on('exit',()=>fs.rmSync(root,{recursive:true,force:true}));
async function fixture(env={},providers=demoProviders()){
 const c=makeConfig(env,root);const server=createApp(c,providers,{automatic:false});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const host=`127.0.0.1:${server.address().port}`;c.hosts.push(host);const base=`http://${host}`;
 const boot=await (await fetch(base+'/api/bootstrap')).json();
 const post=(url,b,extra={})=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',Origin:base,'X-CSRF-Token':boot.csrf,...extra},body:JSON.stringify(b)});
 return {server,base,boot,post,close:()=>new Promise(resolve=>server.close(resolve))};
}
test('CIDR permits LAN and mapped IPv4; rejects public and IPv6 remote',()=>{
 assert.equal(allowedIP('::ffff:10.0.10.2',['10.0.10.0/24']),true);
 assert.equal(allowedIP('10.0.11.2',['10.0.10.0/24']),false);
 assert.equal(allowedIP('8.8.8.8',['10.0.10.0/24']),false);
 assert.equal(allowedIP('2001:db8::1',['10.0.10.0/24']),false);
 assert.equal(allowedIP('::1',[]),true);
 assert.throws(()=>makeConfig({ALLOWED_CIDRS:'0.0.0.0/0'},root));
 assert.throws(()=>makeConfig({ALLOWED_CIDRS:'172.16.0.0/8'},root));
 assert.throws(()=>makeConfig({ALLOWED_CIDRS:'100.64.0.0/9'},root));
 assert.throws(()=>makeConfig({PVE_URL:'http://10.0.10.100'},root));
 assert.throws(()=>makeConfig({PVE_URL:'https://example.com'},root));
});
test('env parser preserves special characters, rejects insecure files',()=>{
 const file=path.join(root,'credentials');fs.writeFileSync(file,'IDRAC_PASSWORD="literal#password!$"\n',{mode:0o600});
 assert.equal(readEnv(file).IDRAC_PASSWORD,'literal#password!$');fs.chmodSync(file,0o644);assert.throws(()=>readEnv(file));
 fs.chmodSync(file,0o600);assert.equal(makeConfig({IDRAC_PASSWORD_FILE:file},root).idracPassword,'IDRAC_PASSWORD="literal#password!$"');
});
test('sensor parser keeps unreported values and non-ok health visible',()=>{
 const s=parseSensors('Inlet Temp | 24.000 | degrees C | ok\nFan1 RPM | na | RPM | ns\nCPU Temp | 90 | degrees C | cr');
 assert.equal(s[0].value,24);assert.equal(s[1].value,null);assert.equal(s[2].status,'cr');
});
test('security denies DNS rebinding, foreign origins, traversal and missing CSRF',async()=>{
 const f=await fixture({ACTIONS_ENABLED:'true'});
 try{
  assert.equal((await rawGet(f.base+'/api/bootstrap',{Host:'evil.example:3100'})).statusCode,403);
  assert.equal((await fetch(f.base+'/api/status',{headers:{Origin:'https://evil.example'}})).status,403);
  assert.equal((await fetch(f.base+'/api/bootstrap',{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
  assert.equal((await fetch(f.base+'/%2e%2e/.env')).status,404);
  assert.equal((await f.post('/api/confirm',{target:{kind:'idrac',action:'on'}},{'X-CSRF-Token':'bad'})).status,403);
  const res=await fetch(f.base);assert.match(res.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal(res.headers.get('cache-control'),'no-store');
 }finally{await f.close();}
});
test('actions are read-only by default; raw commands and hard power are blocked',async()=>{
 const f=await fixture();try{
  assert.equal((await f.post('/api/confirm',{target:{kind:'idrac',action:'on'}})).status,403);
 }finally{await f.close();}
 const g=await fixture({ACTIONS_ENABLED:'true',PVE_ACTIONS_ENABLED:'true'});try{
  assert.equal((await g.post('/api/confirm',{target:{kind:'idrac',action:'off'}})).status,403);
  assert.equal((await g.post('/api/confirm',{target:{kind:'idrac',action:'on; touch /tmp/pwned'}})).status,400);
  assert.equal((await g.post('/api/confirm',{target:{kind:'guest',node:'../../access',type:'qemu',vmid:100,action:'start'}})).status,400);
  assert.equal((await g.post('/api/confirm',{target:{kind:'guest',node:'pve',type:'qemu',vmid:100,action:'stop'}})).status,400);
 }finally{await g.close();}
});
test('confirmation binds target, verifies phrase, is consumed once; action audit and cooldown',async()=>{
 let calls=0;const providers=demoProviders();providers.idracAction=async()=>{calls++;return {message:'accepted'};};
 const f=await fixture({ACTIONS_ENABLED:'true'},providers);
 const target={kind:'idrac',action:'on'};
 try{
  let ch=await (await f.post('/api/confirm',{target})).json();
  assert.equal((await f.post('/api/action',{target,confirmation:ch.id,phrase:'wrong'})).status,409);
  assert.equal(calls,0);
  ch=await (await f.post('/api/confirm',{target})).json();
  assert.equal((await f.post('/api/action',{target:{kind:'idrac',action:'soft'},confirmation:ch.id,phrase:ch.phrase})).status,409);
  ch=await (await f.post('/api/confirm',{target})).json();const payload={target,confirmation:ch.id,phrase:ch.phrase};
  assert.equal((await f.post('/api/action',payload)).status,200);
  assert.equal((await f.post('/api/action',payload)).status,409);assert.equal(calls,1);
  ch=await (await f.post('/api/confirm',{target})).json();
  assert.equal((await f.post('/api/action',{target,confirmation:ch.id,phrase:ch.phrase})).status,409);
  const audit=await (await fetch(f.base+'/api/audit')).json();assert.equal(audit[0].result,'accepted');
  assert.equal(fs.statSync(path.join(root,'logs','audit.jsonl')).mode&0o077,0);
 }finally{await f.close();}
});
test('parallel status calls coalesce; integrations fail independently without leaking raw errors',async()=>{
 let calls=0;const p=demoProviders();p.idrac=async()=>{calls++;await new Promise(r=>setTimeout(r,30));throw new Error('PASSWORD_SECRET');};
 const f=await fixture({},p);try{
  const statuses=await Promise.all([fetch(f.base+'/api/status').then(r=>r.json()),fetch(f.base+'/api/status').then(r=>r.json())]);
  assert.equal(calls,1);assert.equal(statuses[0].idrac.ok,false);assert.equal(statuses[0].proxmox.ok,true);
  assert.doesNotMatch(JSON.stringify(statuses),/PASSWORD_SECRET/);
  await fetch(f.base+'/api/status');assert.equal(calls,1);
 }finally{await f.close();}
});
test('ipmitool adapter uses fixed args, no shell and password only in child env',async()=>{
 const file=path.join(root,'fake-ipmitool');
 fs.writeFileSync(file,`#!/bin/sh\ncase "$*" in\n *"chassis power status"*) echo 'Chassis Power is on' ;;\n *"sensor list"*) echo 'Inlet Temp | 24 | degrees C | ok' ;;\n *"sel elist"*) echo 'Test event' ;;\n *"mc info"*) echo 'Firmware Revision : 2.65' ;;\n *) echo 'accepted' ;;\nesac\n`,{mode:0o700});
 const p=realProviders(makeConfig({IPMITOOL_PATH:file,IDRAC_PASSWORD:'synthetic_test_secret'},root));
 const s=await p.idrac();assert.equal(s.power,'on');assert.equal(s.sensors[0].value,24);
 assert.equal((await p.idracAction('soft')).message.includes('angenommen'),true);
 const missing=realProviders(makeConfig({},root));await assert.rejects(missing.idrac(),ServiceError);
});
test('adapter keeps credential out of process arguments and enforces timeout',async()=>{
 const c=makeConfig({IDRAC_PASSWORD:'synthetic_test_value'},root);let observed;
 const p=realProviders(c,{runFile:(file,args,options,callback)=>{observed={file,args,options};callback(null,'accepted');}});
 await p.idracAction('soft');assert.equal(observed.options.env.IPMI_PASSWORD,c.idracPassword);
 assert.equal(observed.args.includes(c.idracPassword),false);assert.equal(observed.options.shell,undefined);
 assert.deepEqual(observed.args.slice(-3),['chassis','power','soft']);assert.equal(observed.options.timeout,15000);
});
test('Proxmox token, TLS verification, action route and error sanitization',async()=>{
 const c=makeConfig({PVE_TOKEN_ID:'test@pve!fixture',PVE_TOKEN_SECRET:'synthetic_test_value'},root);let observed;
 const request=(url,options,callback)=>{
  observed={url,options};const req=new EventEmitter();req.destroy=err=>{req.emit('error',err);req.emit('close');};
  req.end=()=>{const res=new EventEmitter();res.statusCode=200;res.setEncoding=()=>{};callback(res);queueMicrotask(()=>{res.emit('data',JSON.stringify({data:'UPID:pve:123:abc'}));res.emit('end');req.emit('close');});};return req;
 };
 const p=realProviders(c,{request});const result=await p.guestAction({node:'pve',type:'qemu',vmid:100,action:'shutdown'});
 assert.equal(result.upid,'UPID:pve:123:abc');assert.equal(observed.url.pathname,'/api2/json/nodes/pve/qemu/100/status/shutdown');
 assert.equal(observed.options.method,'POST');assert.equal(observed.options.rejectUnauthorized,true);
 assert.equal(observed.options.headers.Authorization,`PVEAPIToken=${c.tokenID}=${c.tokenSecret}`);
 const failure=realProviders(c,{request:()=>{const req=new EventEmitter();req.end=()=>queueMicrotask(()=>{req.emit('error',{code:'SELF_SIGNED_CERT_IN_CHAIN',message:'synthetic_test_value'});req.emit('close');});return req;}});
 await assert.rejects(failure.proxmox(),e=>e.message.includes('TLS')&&!e.message.includes(c.tokenSecret));
});


test('guest configuration never returns cloud-init secrets, SSH keys or startup arguments',()=>{
 const safe=safeGuestConfig({name:'Example',cores:2,cipassword:'never_return_this',sshkeys:'never_return_this',args:'never_return_this',hookscript:'never_return_this',scsi0:'local-lvm:vm-100-disk-0,size=32G,password=never_return_this',net0:'virtio=02:00:00:00:00:10,bridge=vmbr0,password=never_return_this',agent:'enabled=1,fstrim_cloned_disks=1'});
 assert.equal(safe.cores,2);assert.equal(safe.agent,true);assert.equal(safe.disks[0].size,'32G');assert.equal(safe.networks[0].bridge,'vmbr0');assert.doesNotMatch(JSON.stringify(safe),/never_return_this/);
 assert.deepEqual(safeGuestStatus({cpu:.1,unknown:'never_return_this'}),{cpu:.1});
 assert.deepEqual(safeRRD([{time:1,cpu:.5,mem:3,secret:'never_return_this'},{cpu:NaN}]),[{time:1,cpu:.5,mem:3},{}]);
 assert.throws(()=>guestIdentity({node:'..',type:'qemu',vmid:'100'}));
 assert.throws(()=>guestIdentity({node:'pve',type:'qemu',vmid:'1e3'}));
});
test('services require a private HTTP(S) link without URL secrets or query',()=>{
 const file=path.join(root,'services.json');
 fs.writeFileSync(file,JSON.stringify([{vmid:100,label:'Home',url:'http://10.0.10.110:8123/'}]));
 assert.equal(readServices(file,root)[0].vmid,100);
 for(const url of ['javascript:alert(1)','https://example.com','https://user:password@10.0.10.110/','https://10.0.10.110/?token=secret']){
  fs.writeFileSync(file,JSON.stringify([{vmid:100,label:'Home',url}]));assert.throws(()=>readServices(file,root));
 }
});
test('guest detail is read-only, caches parallel requests, validates target and invalidates after action',async()=>{
 let calls=0;const p=demoProviders(),original=p.guest;p.guest=async target=>{calls++;await new Promise(r=>setTimeout(r,30));return original(target);};
 const f=await fixture({PVE_ACTIONS_ENABLED:'true'},p);
 try{
  const url=f.base+'/api/guest?node=pve&type=qemu&vmid=100';
  const [a,b]=await Promise.all([fetch(url).then(r=>r.json()),fetch(url).then(r=>r.json())]);
  assert.equal(calls,1);assert.equal(a.status.status,'running');assert.equal(b.config.cores,4);
  assert.equal((await fetch(f.base+'/api/guest?node=..&type=qemu&vmid=100')).status,400);
  assert.equal((await fetch(f.base+'/api/guest?node=pve&type=shell&vmid=100')).status,400);
  assert.equal((await fetch(f.base+'/api/guest?node=pve&type=qemu&vmid=999')).status,404);
  const target={kind:'guest',node:'pve',type:'qemu',vmid:100,action:'shutdown'};
  const ch=await (await f.post('/api/confirm',{target})).json();
  assert.equal((await f.post('/api/action',{target,confirmation:ch.id,phrase:ch.phrase})).status,200);
  const changed=await (await fetch(url)).json();assert.equal(changed.status.status,'stopped');
 }finally{await f.close();}
});
test('optional Proxmox detail failures preserve status, sanitize config and report missing data',async()=>{
 const c=makeConfig({PVE_TOKEN_ID:'test@pve!fixture',PVE_TOKEN_SECRET:'synthetic_test_value'},root);let paths=[];
 const request=(url,options,cb)=>{
  paths.push(url.pathname);const req=new EventEmitter();req.destroy=err=>{req.emit('error',err);req.emit('close');};
  req.end=()=>{
   const res=new EventEmitter();res.setEncoding=()=>{};res.statusCode=url.pathname.endsWith('/rrddata')?403:200;cb(res);
   const data=url.pathname.endsWith('/status/current')?{name:'test',status:'running',cpu:.1}:url.pathname.endsWith('/config')?{cores:2,agent:1,cipassword:'never_return_this'}:url.pathname.endsWith('/snapshot')?[{name:'current'},{name:'snap',snaptime:123}]:url.pathname.endsWith('/network-get-interfaces')?{result:[{name:'ens18','ip-addresses':[{'ip-address':'10.0.10.42',prefix:24,'ip-address-type':'ipv4'}]}]}:[];
   queueMicrotask(()=>{res.emit('data',JSON.stringify({data}));res.emit('end');req.emit('close');});
  };return req;
 };
 const detail=await realProviders(c,{request}).guest({node:'pve',type:'qemu',vmid:100});
 assert.equal(detail.status.status,'running');assert.equal(detail.config.cores,2);assert.equal(detail.snapshots.length,1);
 assert.equal(detail.interfaces[0].addresses[0].address,'10.0.10.42');assert.equal(detail.rrd.length,0);
 assert.match(detail.warnings[0],/Verlauf/);assert.doesNotMatch(JSON.stringify(detail),/never_return_this|synthetic_test_value/);
 assert.equal(paths.includes('/api2/json/nodes/pve/qemu/100/config'),true);
});
test('diagnostic export contains live data but no credentials or CSRF; private files not served',async()=>{
 const f=await fixture({IDRAC_PASSWORD:'synthetic_test_value',PVE_TOKEN_SECRET:'synthetic_test_value'});
 try{
  const res=await fetch(f.base+'/api/diagnostics'),text=await res.text();
  assert.equal(res.status,200);assert.match(res.headers.get('content-disposition'),/attachment/);
  assert.equal(JSON.parse(text).idrac.ok,true);assert.doesNotMatch(text,/synthetic_test_value/);assert.equal(text.includes(f.boot.csrf),false);
  for(const file of ['/services.json','/server/config.mjs','/.env'])assert.equal((await fetch(f.base+file)).status,404);
 }finally{await f.close();}
});
test('manifest and all app icons are served with correct MIME and every declared icon exists',async()=>{
 const manifest=JSON.parse(fs.readFileSync(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
 for(const filename of ['manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'])fs.copyFileSync(new URL('../public/'+filename,import.meta.url),path.join(root,'public',filename));
 const f=await fixture();
 try{
  const res=await fetch(f.base+'/manifest.webmanifest');assert.equal(res.headers.get('content-type'),'application/manifest+json');assert.equal((await res.json()).display,'standalone');
  for(const icon of manifest.icons){const res=await fetch(f.base+icon.src);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/png');const bytes=new Uint8Array(await res.arrayBuffer());assert.equal(bytes[0],137);}
 }finally{await f.close();}
});

test('startup is present in first HTML, shell starts hidden and every client module has JavaScript MIME',async()=>{
 for(const filename of ['index.html','boot.js','app.js','startup.mjs','insights.mjs','navigation.mjs'])fs.copyFileSync(new URL('../public/'+filename,import.meta.url),path.join(root,'public',filename));
 const f=await fixture();
 try{
  const html=await (await fetch(f.base)).text();assert.match(html,/id="startup"/);assert.match(html,/id="app-shell" hidden inert/);assert.match(html,/src="\/boot.js" type="module"/);
  for(const route of ['/boot.js','/app.js','/startup.mjs','/insights.mjs','/navigation.mjs']){const res=await fetch(f.base+route);assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/text\/javascript/);}
 }finally{await f.close();}
});

test('standalone live room and modules use the same LAN, CSP and private-file protections',async()=>{
 for(const name of ['live.html','live.css','live-boot.js','live.js','live-data.mjs','live-scene.mjs'])fs.copyFileSync(new URL('../public/'+name,import.meta.url),path.join(root,'public',name));
 const f=await fixture();try{
  const r=await fetch(f.base+'/live');assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);const html=await r.text();assert.match(html,/id="universe"/);assert.match(html,/src="\/live-boot.js"/);assert.equal((await fetch(f.base+'/live/')).status,200);
  for(const route of ['/live-boot.js','/live.js','/live-data.mjs','/live-scene.mjs']){const r=await fetch(f.base+route);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/javascript/);}
  assert.equal((await rawGet(f.base+'/live',{Host:'evil.example:3100'})).statusCode,403);assert.equal((await fetch(f.base+'/live',{headers:{Origin:'https://evil.example'}})).status,403);assert.equal((await fetch(f.base+'/live/../../.env')).status,404);
 }finally{await f.close();}
});
