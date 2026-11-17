import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createShow,weatherData,readShowCards,WEATHER_URL} from '../server/show.mjs';
import {showPreferences,createShowTimeline,weatherWords,slideList,CITY_STORIES,daylightOverview,systemOverview} from '../public/show-model.mjs';
import {createPresenceJournal} from '../server/presence-journal.mjs';
import {createApp} from '../server/app.mjs';
import {makeConfig} from '../server/config.mjs';
import {demoProviders} from '../server/providers.mjs';

const start=Date.UTC(2026,9,30,8),jpeg=fs.readFileSync(new URL('../server/demo-tablet.jpg',import.meta.url));
const weather=(at=start)=>({current:{time:at/1000,temperature_2m:12,apparent_temperature:10,relative_humidity_2m:70,wind_speed_10m:15,weather_code:3,is_day:1},hourly:{time:[at/1000,at/1000+3600],temperature_2m:[12,14],weather_code:[3,2],precipitation_probability:[10,20]},daily:{time:[at/1000],temperature_2m_min:[7],temperature_2m_max:[14],sunrise:[at/1000-3600],sunset:[at/1000+6*3600]}});
function fixture(t,extra={},recorder=null){const root=fs.mkdtempSync(path.join(os.tmpdir(),'show-v21-'));let at=start,journal;const c={...makeConfig({PRESENCE_ENABLED:'true'},root),...extra};const init=()=>journal=createPresenceJournal(c,{now:()=>at,recorder});init();t.after(async()=>{journal.close();await journal.finished();fs.rmSync(root,{recursive:true,force:true});});return {root,c,get journal(){return journal;},get at(){return at;},advance(ms=1000){at+=ms;},observe(confirmed=true){journal.observe({kind:'present',at,confirmed,frames:['tablet','usb'].map(id=>({id,jpeg,at}))});},async restart(){journal.close();await journal.finished();init();}};}

test('show slideshow keeps room as anchor, allows all optional pages to be hidden, and normalizes preferences',()=>{
 const prefs=showPreferences({seconds:1,weather:false});assert.equal(prefs.seconds,35);assert.equal(prefs.weather,false);assert.equal(prefs.city,true);
 assert.deepEqual(slideList(showPreferences({weather:false,brief:false,city:false,notes:false,daylight:false,system:false,lights:false}),[{id:'note-0'}]).map(s=>s.id),['room']);
 const t=createShowTimeline(showPreferences({seconds:20}));for(let i=0;i<39;i++)t.tick(1);assert.equal(t.snapshot().slide.id,'room');t.tick(1);assert.equal(t.snapshot().slide.id,'weather');assert.equal(t.snapshot().progress,0);for(let i=0;i<50;i++)t.tick(1,true);assert.equal(t.snapshot().slide.id,'weather');
 t.move(-1);assert.equal(t.snapshot().slide.id,'room');t.move(-1);assert.equal(t.snapshot().slide.id,'lights');t.select('city');t.configure(showPreferences({city:false}));assert.equal(t.snapshot().slide.id,'room');t.tick(600);assert.ok(t.snapshot().progress<=.05);t.tick(NaN);assert.ok(Number.isFinite(t.snapshot().progress));
 const c=createShowTimeline(showPreferences(),[{id:'note-0',label:'Eigener Text'}]);c.select('note-0');assert.equal(c.snapshot().slide.id,'note-0');assert.ok(CITY_STORIES.every(c=>c.url.startsWith('https://')&&c.source));
});
test('weather validates numeric model data, preserves missing fields and uses UTC timestamps across DST',()=>{
 const data=weatherData(weather(),start);assert.equal(data.current.at,start);assert.equal(data.hours[1].at,start+3600000);assert.equal(data.current.temperature,12);
 const r=weather();r.current.wind_speed_10m=null;r.hourly.precipitation_probability=[null,200];assert.equal(weatherData(r,start).current.wind,null);assert.ok(weatherData(r,start).hours.every(h=>h.rain===null));
 for(const value of [null,{}, {...weather(),current:{...weather().current,temperature_2m:'12'}},{...weather(),current:{...weather().current,weather_code:1000}}])assert.throws(()=>weatherData(value,start));
 assert.throws(()=>weatherData(weather(start-7*3600000),start));assert.equal(weatherWords(97).kind,'storm');assert.equal(weatherWords(0,false).kind,'moon');assert.equal(weatherWords(999).label,'Wetter nicht verfügbar');
});
test('weather requests share a bounded cache, throttle failures, mark stale data and never accept upstream URLs',async()=>{
 let at=start,calls=0,fail=false;const service=createShow({}, {now:()=>at,fetchWeather:async(url,options)=>{calls++;assert.equal(url,WEATHER_URL);assert.equal(options.redirect,'error');if(fail)throw Error('offline');return Response.json(weather(at));}});
 const [a,b]=await Promise.all([service.get(),service.get()]);assert.equal(calls,1);assert.equal(a.weather.status,'ready');assert.deepEqual(a,b);await service.get();assert.equal(calls,1);
 at+=16*60000;fail=true;await service.get();await new Promise(r=>setImmediate(r));assert.equal((await service.get()).weather.status,'stale');assert.equal(calls,2);at+=7*3600000;await service.get();await new Promise(r=>setImmediate(r));const r=await service.get();assert.equal(r.weather.status,'unavailable');assert.equal(r.weather.data,null);service.close();
});
test('weather rejects oversize/non-JSON/invalid responses and retries only after a minute; demo and disabled never use network',async()=>{
 for(const response of [new Response('x'.repeat(262145)),new Response('bad'),Response.json({error:true}),new Response('',{status:503})]){
  let calls=0;const s=createShow({}, {now:()=>start,fetchWeather:async()=>{calls++;return response;}});assert.equal((await s.get()).weather.status,'unavailable');await s.get();assert.equal(calls,1);s.close();
 }
 for(const config of [{demo:true},{showWeather:false}]){const s=createShow(config,{now:()=>start,fetchWeather(){assert.fail('unexpected network');}}),r=await s.get();assert.equal(r.weather.status,config.demo?'demo':'disabled');s.close();}
});
test('custom show cards are bounded plain JSON, no symlinks, and invalid setup reports a useful error',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'show-cards-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const file=path.join(root,'show.json');fs.writeFileSync(file,JSON.stringify([{title:'Dein Text',text:'<img src=x onerror=alert(1)>',label:'NOTIZ'}]));assert.equal(readShowCards('show.json',root)[0].text,'<img src=x onerror=alert(1)>');assert.equal(makeConfig({SHOW_CONTENT_FILE:'show.json'},root).showCards.length,1);
 fs.symlinkSync(file,path.join(root,'link'));assert.throws(()=>readShowCards('link',root));fs.writeFileSync(file,JSON.stringify([{title:'Bad',text:'content',url:'http://evil'}]));assert.throws(()=>readShowCards(file,root),/SHOW_CONTENT_FILE/);assert.deepEqual(makeConfig({SHOW_CONTENT_FILE:'missing'},root,true).showCards,[]);assert.throws(()=>makeConfig({SHOW_WEATHER_ENABLED:'yes'},root));
});
test('journal switch persists across restart, stops a live recorder, retains history, and resumes only with new observations',async t=>{
 let began=0,stopped=0;const f=fixture(t,{}, {begin(){began++;},async stop(){stopped++;},close(){}});f.observe(false);f.advance();f.observe();assert.equal(began,1);const id=f.journal.snapshot().entries[0].id;f.advance();const off=await f.journal.setEnabled(false);assert.equal(stopped,1);assert.equal(off.enabled,false);assert.equal(off.configurable,true);assert.equal(off.entries[0].reason,'disabled');assert.equal(off.entries[0].endAt,f.at-1000);assert.equal(f.journal.image(id,'tablet').jpeg.length,jpeg.length);
 for(let i=0;i<3;i++){f.advance();f.observe();}assert.equal(f.journal.snapshot().entries.length,1);await f.restart();assert.equal(f.journal.snapshot().enabled,false);f.advance();f.observe();assert.equal(began,1);await f.journal.setEnabled(true);assert.equal(f.journal.snapshot().entries.length,1);f.advance();f.observe();assert.equal(began,2);assert.equal(f.journal.snapshot().entries[0].startAt,f.at);
});
test('journal switch is idempotent, serializes finalization and respects server opt-out',async t=>{
 let finish;const f=fixture(t,{}, {begin(){},stop:()=>new Promise(r=>finish=r),close(){}});f.observe();const stop=f.journal.setEnabled(false);assert.equal(f.journal.snapshot().changing,true);await assert.rejects(()=>f.journal.setEnabled(true),e=>e.status===409);finish();await stop;const same=await f.journal.setEnabled(false);assert.equal(same.enabled,false);await assert.rejects(()=>f.journal.setEnabled('false'),e=>e.status===400);
 const g=fixture(t,{presenceLogEnabled:false});assert.equal(g.journal.snapshot().configurable,false);await assert.rejects(()=>g.journal.setEnabled(true),e=>e.status===403);
});
test('failed settings save preserves collection and recording; retention continues while disabled',async t=>{
 let stopped=0;const f=fixture(t,{}, {begin(){},stop(){stopped++;},close(){}});f.observe();const index=path.join(f.root,'data/presence/index.json');fs.renameSync(index,index+'.old');fs.mkdirSync(index);await assert.rejects(()=>f.journal.setEnabled(false),e=>e.status===503);assert.equal(f.journal.snapshot().enabled,true);assert.equal(stopped,0);fs.rmdirSync(index);fs.renameSync(index+'.old',index);await f.journal.setEnabled(false);f.advance(49*3600000);assert.equal(f.journal.snapshot().entries.length,0);
});
test('show routes and journal settings require LAN Host Origin CSRF and exact payload, while cinema remains available',async t=>{
 const f=fixture(t);fs.cpSync(new URL('../public',import.meta.url),path.join(f.root,'public'),{recursive:true});const show=createShow({demo:true},{now:()=>start}),server=createApp(f.c,demoProviders(),{automatic:false,journal:f.journal,show});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;f.c.hosts.push(new URL(base).host);t.after(()=>new Promise(r=>{server.closeAllConnections();server.close(r);}));
 for(const route of ['/room','/show','/show/','/show-display.mjs','/show-model.mjs']){const r=await fetch(base+route);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);assert.match(r.headers.get('cache-control'),/no-store/);}
 let r=await fetch(base+'/api/show');assert.equal((await r.json()).weather.status,'demo');assert.equal((await fetch(base+'/api/show?url=http://evil')).status,400);assert.equal((await fetch(base+'/api/show',{headers:{Origin:'http://evil.invalid'}})).status,403);
 const boot=await(await fetch(base+'/api/bootstrap')).json(),headers={Origin:base,'Content-Type':'application/json','X-CSRF-Token':boot.csrf},route=base+'/api/presence/journal/settings';
 assert.equal((await fetch(route,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"enabled":false}'})).status,403);
 for(const body of [{enabled:'false'},{enabled:false,path:'../'},null,[],{}])assert.equal((await fetch(route,{method:'POST',headers,body:JSON.stringify(body)})).status,400);
 r=await fetch(route,{method:'POST',headers,body:'{"enabled":false}'});assert.equal(r.status,200);assert.equal((await r.json()).enabled,false);assert.equal((await(await fetch(base+'/api/presence/journal')).json()).enabled,false);
 r=await fetch(route,{method:'POST',headers:{...headers,Origin:'http://evil.invalid'},body:'{"enabled":true}'});assert.equal(r.status,403);r=await fetch(route,{method:'POST',headers,body:'{"enabled":true}'});assert.equal(r.status,200);assert.equal((await r.json()).enabled,true);assert.equal((await fetch(base+'/server/show.mjs')).status,404);
});

test('expanded show adds daylight, systems and lighting without dropping existing content',()=>{
 const list=slideList(showPreferences());assert.deepEqual(list.map(s=>s.id),['room','weather','daylight','brief','system','city','lights']);const old=showPreferences({seconds:20,city:false});assert.equal(old.daylight,true);assert.equal(old.system,true);assert.equal(old.city,false);
});
test('daylight and system summaries keep missing/stale data unknown',()=>{
 assert.equal(daylightOverview(null,{now:start}),null);const day=daylightOverview({data:{days:[{at:start,sunrise:start-3600000,sunset:start+3600000}]}},{now:start});assert.equal(day.progress,.5);assert.equal(day.next,'sunset');assert.equal(day.minutes,60);
 const r={timestamp:start,idrac:{ok:true,data:{power:'on'}},history:[{cpu:.25,memory:.5,power:150,serverPower:'on',running:3}]};assert.equal(systemOverview(r,{now:start}).watts,150);assert.equal(systemOverview({...r,idrac:{ok:true,data:{power:'off'}}},{now:start}).cpu,null);assert.equal(systemOverview(r,{now:start+100000}).cpu,null);assert.equal(systemOverview({...r,history:[{serverPower:'off',power:999}]},{now:start}).watts,null);
});
