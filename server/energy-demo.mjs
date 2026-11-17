// Only used by --demo in its separate data/demo-energy folder. No real meter data.
export function seedDemoEnergy(store){
 if(store.state.firstAt!==null)return;
 const originalNow=store.now,originalPoll=store.poll,end=Date.now()-60000;
 let tick=end-7*86400000;store.now=()=>tick;store.poll=3600;
 try{
  store.setTariff(.35);
  for(;tick<=end;tick+=3600000){const hour=new Date(tick).getUTCHours(),guests=hour>=6&&hour<=22?3:0,watts=guests?160+Math.sin(tick/5400000)*22:105+Math.sin(tick/7200000)*8;store.record({at:tick,watts,cpu:guests?.18:.04,guests,power:'on'});}
  store.checkpoint();
 }finally{store.now=originalNow;store.poll=originalPoll;store.previous=null;}
}
