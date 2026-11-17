import test from 'node:test';
import assert from 'node:assert/strict';
import {loadInitialState} from '../public/startup.mjs';
import {preferences,currentAlerts,summarizeHistory,historyCSV,csv,browserBackup} from '../public/insights.mjs';
import {selectPower,sampleSnapshot} from '../server/telemetry.mjs';
const config={poll:15,csrf:'fixture'};
const snapshot={timestamp:1000,history:[],idrac:{ok:true,data:{power:'on',sensors:[],warnings:[]}},proxmox:{ok:true,data:{nodes:[],guests:[],storage:[]}}};
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
test('startup cannot finish before assets and the initial snapshot have both settled',async()=>{
 const assets=deferred(),status=deferred(),phases=[];let loaded=false,statusCalled=false;
 const load=loadInitialState({bootstrap:async()=>config,assets:()=>assets.promise,status:()=>{statusCalled=true;return status.promise;},phase:p=>phases.push(p)}).then(r=>{loaded=true;return r;});
 await Promise.resolve();await Promise.resolve();assert.equal(loaded,false);assert.equal(statusCalled,false);
 assets.resolve();await new Promise(r=>setImmediate(r));assert.equal(statusCalled,true);assert.equal(loaded,false);
 status.resolve(snapshot);assert.equal((await load).data,snapshot);assert.deepEqual(phases,['connect','devices','ready']);
});
test('startup accepts settled integration failure but rejects missing or broken backend replies; retry succeeds',async()=>{
 const partial={...snapshot,idrac:{ok:false,error:'Offline',data:null}};
 assert.equal((await loadInitialState({bootstrap:async()=>config,status:async()=>partial})).data.idrac.ok,false);
 await assert.rejects(loadInitialState({bootstrap:async()=>{throw new Error('Backend offline');},status:async()=>snapshot}),/Backend offline/);
 await assert.rejects(loadInitialState({bootstrap:async()=>config,status:async()=>({})}),/Statusantwort/);
 await assert.rejects(loadInitialState({bootstrap:async()=>({}),status:async()=>snapshot}),/Startkonfiguration/);
 await assert.rejects(loadInitialState({bootstrap:async()=>config,status:async()=>snapshot,assets:async()=>{throw new Error('Logo unavailable');}}),/Logo unavailable/);
 assert.equal((await loadInitialState({bootstrap:async()=>config,status:async()=>snapshot})).data,snapshot);
});
test('telemetry weights CPU across nodes and preserves zero versus unavailable readings',()=>{
 const pve={ok:true,data:{nodes:[{cpu:.5,maxcpu:4,mem:10,maxmem:20},{cpu:.1,maxcpu:12,mem:40,maxmem:80}],guests:[{status:'running'},{status:'stopped'}]}};
 const s=sampleSnapshot(1,{ok:true,data:{sensors:[{name:'Pwr Consumption',unit:'Watts',value:0},{name:'Inlet Temp',unit:'degrees C',value:24}]}},pve);
 assert.equal(s.cpu,.2);assert.equal(s.memory,.5);assert.equal(s.power,0);assert.equal(s.temperature,24);assert.equal(s.running,1);
 const offline=sampleSnapshot(2,{ok:false},{ok:false});assert.equal(offline.cpu,null);assert.equal(offline.memory,null);assert.equal(offline.power,null);assert.equal(offline.running,null);
});
test('energy integrates real intervals, omits missing readings and long gaps, and never extrapolates',()=>{
 const rows=[{time:0,power:100},{time:15000,power:200},{time:30000,power:null},{time:45000,power:200},{time:300000,power:100},{time:315000,power:100}];
 const s=summarizeHistory(rows,15);assert.equal(s.seconds,30);assert.equal(s.kwh,3750/3600000);assert.equal(s.averagePower,125);
 assert.equal(summarizeHistory([{time:0,power:100}]).kwh,null);
 assert.equal(summarizeHistory([{time:0,power:0},{time:15000,power:0}]).kwh,0);
});
test('alerts cover independent service failures, raw sensor status, configured thresholds and storage',()=>{
 const s=structuredClone(snapshot);s.idrac.data.sensors=[{name:'CPU Temp',status:'cr'},{name:'Inlet Temp',unit:'degrees C',value:35,status:'ok'}];
 s.proxmox.data.nodes=[{node:'pve',status:'online',cpu:.95,mem:95,maxmem:100}];s.proxmox.data.storage=[{node:'pve',storage:'local',disk:90,maxdisk:100}];
 const alerts=currentAlerts(s,preferences(),{stale:true,paused:true});
 for(const id of ['backend','paused','sensor-CPU Temp','temp-Inlet Temp','cpu-pve','ram-pve','storage-pve-local'])assert.equal(alerts.some(a=>a.id===id),true);
 assert.equal(alerts[0].severity,'danger');
 assert.equal(currentAlerts({...snapshot,proxmox:{ok:false,error:'TLS'}}).some(a=>a.description==='TLS'),true);
});
test('export keeps missing cells empty and neutralizes spreadsheet formula injection',()=>{
 const output=csv([['=HYPERLINK("http://example.invalid")','+cmd','@sum','-cmd','hello;"quoted"']]);
 assert.ok(output.includes('"\'=HYPERLINK'));assert.ok(output.includes('"\'+cmd"'));assert.ok(output.includes('"hello;""quoted"""'));
 const history=historyCSV([{time:0,cpu:null,memory:.5,power:0,temperature:null,running:0}]);
 assert.match(history,/"";"50";"0";"";"0"/);
});
test('preferences apply useful defaults and clamp malformed or out-of-range imported values',()=>{
 assert.equal(preferences({cpu:-20,memory:101,price:NaN}).cpu,85);assert.equal(preferences({price:0}).price,0);assert.equal(preferences({temperature:33}).temperature,33);
 assert.equal(preferences(null).cpu,85);
});

test('browser backup imports only supported local settings, caps notes and rejects unrelated files',()=>{
 const raw={format:'idrac-browser-v1',limits:{cpu:95},favorites:['pve/qemu/100','bad'],notes:{'pve/qemu/100':{text:'x'.repeat(5000),updated:'2026-10-15'},bad:{text:'ignore'}},password:'must_not_survive',appearance:'solid',layout:'list'};
 const safe=browserBackup(raw);assert.equal(safe.notes['pve/qemu/100'].text.length,4000);assert.equal(safe.notes.bad,undefined);assert.deepEqual(safe.favorites,['pve/qemu/100']);assert.equal(safe.password,undefined);assert.equal(safe.limits.cpu,95);assert.equal(safe.layout,'list');
 for(const value of [null,{},[],{...raw,notes:[]},{...raw,format:'unknown'}])assert.throws(()=>browserBackup(value),/Sicherung/);
});

test('power measurement selects named total consumption and ignores PSU ratings or ambiguous inputs',()=>{
 const rows=[{name:'PS1 Input Power',unit:'Watts',value:80},{name:'Power Cap',unit:'Watts',value:750},{name:'Pwr Consumption',unit:'Watts',value:142}];
 assert.equal(selectPower(rows).value,142);assert.equal(selectPower(rows.slice(0,2)).value,null);assert.match(selectPower(rows.slice(0,2)).notice,/Gesamtleistung/);assert.equal(selectPower([{name:'Pwr Consumption',unit:'Watts',value:0}]).value,0);
});
