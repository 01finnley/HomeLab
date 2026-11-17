import test from 'node:test';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeConfig, allowedIP, readEnv } from '../server/config.mjs';
import { createApp } from '../server/app.mjs';
import { demoProviders, realProviders, parseSensors, ServiceError } from '../server/providers.mjs';
const rawGet=(url,headers={})=>new Promise((resolve,reject)=>{const req=http.get(url,{headers},res=>{res.resume();res.on('end',()=>resolve(res));});req.on('error',reject);});
const root=fs.mkdtempSync(path.join(os.tmpdir(),'idrac-tests-'));
fs.mkdirSync(path.join(root,'public'));fs.writeFileSync(path.join(root,'public','index.html'),'test');
process.on('exit',()=>fs.rmSync(root,{recursive:true,force:true}));
async function fixture(env={},providers=demoProviders()){
 const c=makeConfig(env,root);const server=createApp(c,providers);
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
