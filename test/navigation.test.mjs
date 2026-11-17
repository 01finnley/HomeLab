import test from 'node:test';
import assert from 'node:assert/strict';
import {primaryNavigation,resolveRoute,needsStatus,routeGroups,createResource,validateStatus} from '../public/navigation.mjs';
const gate=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
test('exactly four primary categories retain a route to every existing feature area',()=>{
 assert.deepEqual(primaryNavigation.map(x=>x.label),['Home','Server','Dienste','Energie']);
 for(const area of ['home','overview','hardware','monitor','proxmox','energy','activity','settings'])assert.ok(routeGroups[area]);
 for(const hash of ['','#home','#settings','#activity'])assert.equal(resolveRoute(hash).group,'home');
 for(const hash of ['#overview','#hardware','#monitor'])assert.equal(resolveRoute(hash).group,'server');
 assert.equal(resolveRoute('#proxmox').group,'services');assert.equal(resolveRoute('#energy').group,'energy');
});
test('Home and settings require no device snapshot; energy has an independent data route',()=>{
 assert.equal(needsStatus('home'),false);assert.equal(needsStatus('settings'),false);assert.equal(needsStatus('energy'),false);
 for(const page of ['overview','hardware','monitor','proxmox','activity'])assert.equal(needsStatus(page),true);
});
test('guest deep links remain valid and invalid or unsafe destinations fall back to Home',()=>{
 assert.deepEqual(resolveRoute('#guest/prod/lxc/106').guest,{node:'prod',type:'lxc',vmid:106});
 assert.equal(resolveRoute('#guest/prod/lxc/106').group,'services');
 for(const hash of ['#unknown','#guest/../qemu/100','#guest/prod/shell/100','#guest/prod/qemu/1e3','#guest/prod/qemu/1','#guest/prod/qemu/100/extra'])assert.equal(resolveRoute(hash).tab,'home');
});
test('category resource coalesces requests, reuses a fresh snapshot and retains data after a failed refresh',async()=>{
 let now=0,calls=0,request=gate();const resource=createResource(()=>{calls++;return request.promise;},{now:()=>now,ttl:()=>10});
 const a=resource.load(),b=resource.load();assert.equal(a,b);await Promise.resolve();assert.equal(calls,1);assert.equal(resource.snapshot().pending,true);
 request.resolve({value:1});assert.deepEqual(await a,{value:1});assert.equal(resource.snapshot().pending,false);
 assert.deepEqual(await resource.load(),{value:1});assert.equal(calls,1);
 now=11;request=gate();const refresh=resource.load();assert.deepEqual(resource.snapshot().value,{value:1});request.reject(new Error('offline'));await assert.rejects(refresh,/offline/);
 assert.deepEqual(resource.snapshot().value,{value:1});assert.equal(resource.snapshot().stale,true);assert.equal(resource.snapshot().error.message,'offline');
});
test('malformed snapshots cannot replace the last complete data used for controls',async()=>{
 const good={timestamp:1,history:[],idrac:{ok:false,error:'Offline'},proxmox:{ok:true,data:{nodes:[],guests:[],storage:[],nodeDetails:[]}}};
 assert.equal(validateStatus(good),good);
 for(const value of [null,{}, {...good,proxmox:{ok:true,data:{nodes:[]}}}, {...good,idrac:{ok:true,data:{sensors:[]}}}])assert.throws(()=>validateStatus(value),/Statusantwort/);
});
