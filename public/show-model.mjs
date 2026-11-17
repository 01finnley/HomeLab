export const CITY_STORIES=Object.freeze([
 {id:'quarters',label:'VIERSEN / STADTGESCHICHTEN',title:'Vier Stadtteile.\nEin Zuhause.',text:'Alt-Viersen, Dülken, Süchteln und Boisheim prägen gemeinsam Viersen. Zwischen Stadtleben und grünem Umland hat jeder Stadtteil seinen eigenen Charakter.',mark:'04',caption:'STADTTEILE',source:'Stadt Viersen · Viersenplan',url:'https://www.viersen.de/system/files/2024-07/Leitbild_Viersenplan_Langfassung%20.pdf'},
 {id:'sculptures',label:'VIERSEN / KUNST IM FREIEN',title:'Kunst begegnet\ndir im Park.',text:'Rund um die Galerie im Park wächst seit 1989 die Viersener Skulpturensammlung. Zeitgenössische Kunst wird hier Teil eines Spaziergangs durch die Stadt.',mark:'1989',caption:'BEGINN DER SAMMLUNG',source:'Heimatverein Viersen',url:'https://heimatverein-viersen.de/skulpturen/'},
 {id:'culture',label:'VIERSEN / KULTUR',title:'Ein Abend\nmit Perspektive.',text:'Festhalle und Galerie im Park sind zwei feste Kulturorte der Stadt. Musik und Bühne treffen auf Kunst in einer klassizistischen Villa und ihrem Park.',mark:'VIE',caption:'KULTUR VOR ORT',source:'Stadt Viersen · Vierfalt',url:'https://vierfalt-viersen.de/locations/'}
]);
export const SHOW_SLIDES=Object.freeze([{id:'room',label:'Dein Zimmer',weight:2},{id:'weather',label:'Wetter',weight:1},{id:'daylight',label:'Dein Tageslicht',weight:1},{id:'brief',label:'Raumüberblick',weight:1},{id:'system',label:'Deine Systeme',weight:1},{id:'city',label:'Viersen',weight:1},{id:'lights',label:'Lichtstimmung',weight:1}]);
export function showPreferences(value){
 const obj=value&&typeof value==='object'?value:{};
 return {seconds:[20,35,60].includes(obj.seconds)?obj.seconds:35,weather:obj.weather!==false,daylight:obj.daylight!==false,brief:obj.brief!==false,system:obj.system!==false,city:obj.city!==false,lights:obj.lights!==false,notes:obj.notes!==false};
}
export function slideList(prefs,notes=[]){return [...SHOW_SLIDES.filter(s=>s.id==='room'||prefs[s.id]),...(prefs.notes?notes.map(n=>({id:n.id,label:n.label,weight:1})):[])];}
// Delta uses the monotonic frame clock. Hidden time never advances the slideshow.
export function createShowTimeline(prefs,notes=[]){
 let slides=slideList(prefs,notes),index=0,elapsed=0;
 return {tick(delta,paused=false){if(!paused&&Number.isFinite(delta)&&delta>=0)elapsed+=Math.min(delta,2);if(elapsed>=prefs.seconds*slides[index].weight){elapsed=0;index=(index+1)%slides.length;return true;}return false;},
  move(step){index=((index+step)%slides.length+slides.length)%slides.length;elapsed=0;},
  select(id){const next=slides.findIndex(s=>s.id===id);if(next<0)return;index=next;elapsed=0;},
  configure(next,newNotes=notes){const id=slides[index].id;prefs=showPreferences(next);notes=newNotes;slides=slideList(prefs,notes);index=Math.max(0,slides.findIndex(s=>s.id===id));elapsed=0;},
  snapshot(){return {slide:slides[index],index,slides,progress:Math.min(1,elapsed/(prefs.seconds*slides[index].weight))};}
 };
}
export function weatherWords(code,day=true){
 if(code===0)return {label:day?'Klarer Himmel':'Klare Nacht',kind:day?'sun':'moon'};
 if(code===1)return {label:'Überwiegend klar',kind:day?'sun':'moon'};
 if(code===2)return {label:'Wolkig mit Auflockerungen',kind:'partly'};
 if(code===3)return {label:'Bedeckt',kind:'cloud'};
 if([45,48].includes(code))return {label:'Nebel',kind:'fog'};
 if([51,53,55].includes(code))return {label:'Nieselregen',kind:'rain'};
 if([56,57,66,67].includes(code))return {label:'Gefrierender Niederschlag',kind:'rain'};
 if([61,63,65,80,81,82].includes(code))return {label:'Regen / Schauer',kind:'rain'};
 if([71,73,75,77,85,86].includes(code))return {label:'Schnee',kind:'snow'};
 if([95,96,97,99].includes(code))return {label:'Gewitter',kind:'storm'};
 return {label:'Wetter nicht verfügbar',kind:'cloud'};
}

export function systemOverview(report,{now=Date.now()}={}){
 const fresh=Number.isFinite(report?.timestamp)&&now-report.timestamp>=-5000&&now-report.timestamp<=90000,power=fresh&&report.idrac?.ok&&['on','off'].includes(report.idrac.data.power)?report.idrac.data.power:'unknown',sample=fresh&&power!=='off'?report.history?.at(-1):null;
 return {fresh,power,cpu:Number.isFinite(sample?.cpu)?sample.cpu:null,memory:Number.isFinite(sample?.memory)?sample.memory:null,watts:Number.isFinite(sample?.power)&&sample.serverPower==='on'?sample.power:null,running:Number.isInteger(sample?.running)?sample.running:null};
}
export function daylightOverview(weather,{now=Date.now()}={}){
 const date=at=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin'}).format(at),day=weather?.data?.days?.find(d=>date(d.at)===date(now));
 if(!day||!Number.isFinite(day.sunrise)||!Number.isFinite(day.sunset)||day.sunset<=day.sunrise)return null;
 return {sunrise:day.sunrise,sunset:day.sunset,hours:(day.sunset-day.sunrise)/3600000,progress:Math.max(0,Math.min(1,(now-day.sunrise)/(day.sunset-day.sunrise))),next:now<day.sunrise?'sunrise':now<day.sunset?'sunset':'tomorrow',minutes:Math.max(0,Math.round(((now<day.sunrise?day.sunrise:day.sunset)-now)/60000))};
}
