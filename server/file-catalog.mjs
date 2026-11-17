import crypto from 'node:crypto';
import {safeRelative} from './observer-files.mjs';
import {ServiceError} from './errors.mjs';
export class FileCatalog{
 constructor(manifest){
  this.manifest=manifest;this.entries=manifest.entries.slice().sort((a,b)=>a.path.localeCompare(b.path,'de'));this.files=this.entries.filter(e=>e.kind==='file');this.byPath=new Map(this.entries.map(e=>[e.path,e]));this.children=new Map();this.sizes=new Map([['',0]]);this.counts=new Map([['',0]]);this.types=new Map();
  for(const e of this.entries){const parent=e.path.includes('/')?e.path.slice(0,e.path.lastIndexOf('/')):'';if(!this.children.has(parent))this.children.set(parent,[]);this.children.get(parent).push(e);
   if(e.kind==='file'){const parts=e.path.split('/');for(let i=0;i<parts.length;i++){const p=parts.slice(0,i).join('/');this.sizes.set(p,(this.sizes.get(p)||0)+e.size);this.counts.set(p,(this.counts.get(p)||0)+1);}const ext=e.path.split('/').at(-1).split('.');const type=ext.length>1?ext.at(-1).toUpperCase():'OHNE TYP';this.types.set(type,(this.types.get(type)||0)+e.size);}}
  for(const children of this.children.values())children.sort((a,b)=>(b.kind==='directory')-(a.kind==='directory')||a.path.localeCompare(b.path,'de'));
  this.summary={count:this.files.length,directories:this.entries.length-this.files.length,bytes:this.sizes.get('')||0,types:[...this.types].sort((a,b)=>b[1]-a[1]).slice(0,6)};
  const hash=crypto.createHash('sha256');hash.update(manifest.label||'');for(const e of this.entries)hash.update(JSON.stringify(e));this.revision=hash.digest('hex').slice(0,24);
 }
 full(){if(!this.complete)this.complete={...this.page({limit:1}),version:2,items:this.entries.map(e=>this.item(e)),total:this.entries.length,offset:0,limit:this.entries.length,nextOffset:null};return this.complete;}
 preview(){return {...this.manifest,entries:this.entries.slice(0,1200),summary:this.summary,totalEntries:this.entries.length,previewOnly:this.entries.length>1200,revision:this.revision};}
 item(e){return {...e,totalSize:e.kind==='file'?e.size:this.sizes.get(e.path)||0,fileCount:e.kind==='directory'?this.counts.get(e.path)||0:1};}
 page(params={}){
  if(Object.keys(params).some(k=>!['path','recursive','offset','limit','query','kind','revision','focus'].includes(k)))throw new ServiceError('Ungültige Inventarabfrage.',400);
  const path=params.path||'',query=String(params.query||'').trim().toLocaleLowerCase('de'),recursive=params.recursive!=='0',kind=params.kind||'all';
  const offset=Number(params.offset||0),limit=Number(params.limit||80);
  if(path&&!safeRelative(path)||query.length>180||!['all','file','directory'].includes(kind)||!Number.isSafeInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||limit>200||params.recursive&&!['0','1'].includes(params.recursive))throw new ServiceError('Ungültige Inventarabfrage.',400);
  if(params.revision&&params.revision!==this.revision)throw new ServiceError('Datei-Inventar wurde aktualisiert. Liste neu laden.',409);
  if(path&&this.byPath.get(path)?.kind!=='directory')throw new ServiceError('Verzeichnis nicht im freigegebenen Inventar.',404);
  let list=recursive?(kind==='file'?this.files:this.entries):(this.children.get(path)||[]);
  if(recursive&&path)list=list.filter(e=>e.path.startsWith(path+'/'));
  if(kind!=='all'&&!(recursive&&kind==='file'))list=list.filter(e=>e.kind===kind);
  if(query)list=list.filter(e=>e.path.toLocaleLowerCase('de').includes(query));
  let start=!list.length?0:offset>=list.length?Math.floor((list.length-1)/limit)*limit:offset;if(params.focus){if(!safeRelative(params.focus))throw new ServiceError('Ungültiger Dateipfad.',400);const index=list.findIndex(e=>e.path===params.focus);if(index<0)throw new ServiceError('Datei nicht im aktuellen Inventar.',404);start=Math.floor(index/limit)*limit;}const items=list.slice(start,start+limit).map(e=>this.item(e));
  return {version:1,revision:this.revision,generatedAt:this.manifest.generatedAt,label:this.manifest.label,source:this.manifest.source,path,recursive,query,kind,offset:start,limit,total:list.length,nextOffset:start+items.length<list.length?start+items.length:null,items,rootSize:this.sizes.get(path)||0,rootFiles:this.counts.get(path)||0,summary:this.summary,skipped:this.manifest.skipped||0,truncated:this.manifest.truncated===true,inventoryLimit:this.manifest.limit||100000};
 }
}
