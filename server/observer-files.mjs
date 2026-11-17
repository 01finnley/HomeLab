import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
// The selected data root is explicit; ordinary data/log/vendor folders are included.
const blocked=/^(?:\.|System$|Library$|secrets?$|credentials?$|certificates?$)/i;
const secretName=/(?:^|[._-])(?:env|password|passwd|credentials?|secrets?|tokens?|id_rsa|id_ed25519)(?:[._-]|$)|\.(?:pem|key|p12|pfx|kdbx)$/i;
export const MAX_FILES=1000000;
export const allowedName=name=>typeof name==='string'&&name.length>0&&name.length<=255&&!/[\x00-\x1f\x7f\\/]/.test(name)&&!blocked.test(name)&&!secretName.test(name);
export function safeRelative(value){return typeof value==='string'&&value.length<=4096&&!path.posix.isAbsolute(value)&&value.split('/').every(allowedName);}
const created=v=>Number.isFinite(v)&&v>0?v:null;
export async function scanFiles(directory,{label='Datei-Atlas',limit=250000,depth=Infinity,allowHome=false,now=Date.now(),onProgress=()=>{}}={}){
 if(!Number.isSafeInteger(limit)||limit<1||limit>MAX_FILES)throw new Error('Ungültige Inventargrenze.');
 const absolute=path.resolve(directory),root=await fs.realpath(absolute),stat=await fs.lstat(absolute);
 if(stat.isSymbolicLink()||!stat.isDirectory()||root!==absolute||(root===path.parse(root).root||root===os.homedir()&&!allowHome)||root.split(path.sep).slice(1).some(p=>!allowedName(p)))throw new Error('Nur einen eigenen, nicht versteckten Datenordner freigeben. Keine Symlinks, Home- oder Systemordner.');
 const entries=[],directories=[{full:root,relative:'',level:0}];let skipped=0,truncated=false,visited=0;
 while(directories.length){
  const dir=directories.pop();if(dir.level>depth){truncated=true;continue;}
  let handle;try{if(await fs.realpath(dir.full)!==dir.full){skipped++;continue;}handle=await fs.opendir(dir.full);}catch{skipped++;continue;}
  try{for await(const child of handle){
   if(++visited>Math.max(limit*4,1000000)||entries.length>=limit){truncated=true;break;}
   if(!allowedName(child.name)||child.isSymbolicLink()||!child.isFile()&&!child.isDirectory()){skipped++;continue;}
   const full=path.join(dir.full,child.name),rel=dir.relative?dir.relative+'/'+child.name:child.name;
   if(!safeRelative(rel)){skipped++;continue;}
   try{
    const s=await fs.lstat(full);if(s.isSymbolicLink()||!s.isDirectory()&&!s.isFile()||await fs.realpath(full)!==full){skipped++;continue;}
    entries.push({path:rel,kind:s.isDirectory()?'directory':'file',size:s.isFile()?s.size:0,createdAt:created(s.birthtimeMs),modifiedAt:s.mtimeMs});
    if(s.isDirectory())directories.push({full,relative:rel,level:dir.level+1});
    if(entries.length%250===0)onProgress({entries:entries.length,visited,skipped});
   }catch{skipped++;}
  }}catch{skipped++;}
  if(entries.length>=limit||visited>Math.max(limit*4,1000000)){if(directories.length)truncated=true;break;}
 }
 return {version:1,label:String(label).slice(0,80),generatedAt:now,entries,skipped,truncated,limit,source:'local-metadata'};
}
export function validateManifest(raw,{limit=250000}={}){
 if(!raw||raw.version!==1||!Number.isFinite(raw.generatedAt)||!Array.isArray(raw.entries)||raw.entries.length>limit||raw.entries.length>MAX_FILES)throw new Error('Ungültiges Datei-Inventar oder Inventargrenze überschritten.');
 const paths=new Set(),entries=[];
 for(const e of raw.entries){if(!e||!safeRelative(e.path)||paths.has(e.path)||!['file','directory'].includes(e.kind)||!Number.isFinite(e.size)||e.size<0||!Number.isFinite(e.modifiedAt))throw new Error('Ungültiger Eintrag im Datei-Inventar.');paths.add(e.path);entries.push({path:e.path,kind:e.kind,size:e.kind==='file'?e.size:0,createdAt:created(e.createdAt),modifiedAt:e.modifiedAt});}
 const kinds=new Map(entries.map(e=>[e.path,e.kind]));for(const e of entries){const parts=e.path.split('/');for(let i=1;i<parts.length;i++)if(kinds.get(parts.slice(0,i).join('/'))!=='directory')throw new Error('Übergeordneter Ordner fehlt im Inventar.');}
 return {version:1,label:typeof raw.label==='string'?raw.label.slice(0,80):'Datei-Inventar',generatedAt:raw.generatedAt,entries,skipped:Number.isSafeInteger(raw.skipped)&&raw.skipped>=0?raw.skipped:0,truncated:raw.truncated===true,limit,source:'imported-metadata'};
}
export async function readJSON(file,max=2*1024*1024){
 const handle=await fs.open(file,'r');try{const s=await handle.stat();if(!s.isFile()||s.size>max)throw new Error('Quelldatei zu groß.');const chunks=[];let total=0;for await(const chunk of handle.createReadStream({autoClose:false})){total+=chunk.length;if(total>max)throw new Error('Quelldatei zu groß.');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks,total).toString('utf8'));}finally{await handle.close();}
}
