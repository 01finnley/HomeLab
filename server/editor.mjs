import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {ServiceError} from './providers.mjs';
import {allowedName,safeRelative} from './observer-files.mjs';
const inside=(root,file)=>file===root||file.startsWith(root+path.sep);
const fail=(message,status=400)=>{throw new ServiceError(message,status);};
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const protectedName=n=>!allowedName(n)||/^(?:logs|node_modules|certs|\.git)$/i.test(n)||/\.(?:sqlite3?|db|exe|dmg|zip|gz|pdf|png|jpe?g|gif|webp|mp[34]|mov|woff2?|ttf|o|so|dylib)$/i.test(n);
export function editorPath(value,{root=false}={}){
 if(root&&value==='')return '';
 if(!safeRelative(value)||value.split('/').some(protectedName))fail('Dieser Pfad ist nicht für den Editor freigegeben.',403);
 return value;
}
function decode(bytes){
 let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{fail('Nur UTF-8-Textdateien können bearbeitet werden.',415);}
 if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text))fail('Binärdateien werden nicht im Editor geöffnet.',415);
 return text;
}
function identity(stat){return `${stat.dev}:${stat.ino}:${stat.mode}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}`;}
function revision(bytes,stat){return digest(Buffer.concat([Buffer.from(identity(stat)),bytes]));}
export function createEditor(c){
 const root=c.editorRoot,limit=c.editorMaxBytes||1048576,locks=new Set();
 const backupRoot=path.join(c.root,'data',c.demo?'demo-editor-backups':'editor-backups');
 let ready=null;
 async function init(){
  if(!root)fail('Editor noch nicht freigegeben. EDITOR_ROOT in .env setzen und neu starten.',403);
  if(!ready)ready=(async()=>{
   if(c.demo){
    await fs.mkdir(root,{recursive:true,mode:0o700});
    if((await fs.lstat(root)).isSymbolicLink()||await fs.realpath(root)!==root)fail('Demo-Workspace darf keine Verknüpfung sein.',403);
    const seed={'README.md':'# Dein neuer Workspace\n\nWillkommen im Editor. Diese Dateien sind ausschließlich Demo-Daten.\n\n- Links einen Ordner öffnen\n- Dateien in Tabs bearbeiten\n- Mit ⌘S speichern\n\nDeine echten Ordner bleiben unberührt.\n',
     'src/hello.js':'// Ein kleiner Anfang.\nexport function greet(name) {\n  const message = `Hallo, ${name}!`;\n  return { message, ready: true };\n}\n\nconsole.log(greet("Finn"));\n',
     'src/theme.css':':root {\n  color-scheme: dark;\n  --background: #101113;\n  --text: #e6e7eb;\n}\n\nbody {\n  margin: 0;\n  background: var(--background);\n  color: var(--text);\n}\n',
     'notes/ideas.md':'# Ideen\n\nEin Ort für alles, was als Nächstes kommt.\n\n- [ ] Ein neues Projekt anfangen\n- [ ] Die Galaxie weiter erkunden\n'};
    for(const [name,content] of Object.entries(seed)){
     const dest=path.join(root,name);await fs.mkdir(path.dirname(dest),{recursive:true,mode:0o700});
     if(await fs.realpath(path.dirname(dest))!==path.dirname(dest))fail('Demo-Unterordner darf keine Verknüpfung sein.',403);
     try{await fs.writeFile(dest,content,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
    }
   }
   const s=await fs.lstat(root);const real=await fs.realpath(root);
   if(s.isSymbolicLink()||!s.isDirectory()||real!==root||root===path.parse(root).root||root===os.homedir())fail('Einen eigenen Projektordner ohne Symlinks als EDITOR_ROOT wählen.',403);
   if(!c.demo&&(inside(root,c.root)||inside(c.root,root)))fail('Editorordner und Management-App müssen getrennte Ordner sein.',403);
   if(root.split(path.sep).slice(1).some(n=>!allowedName(n)))fail('Editorordner enthält einen geschützten Pfad.',403);
   return {dev:s.dev,ino:s.ino};
  })().catch(err=>{ready=null;throw err;});
  return ready;
 }
 async function resolve(relative,{directory=false,missing=false}={}){
  const original=await init();editorPath(relative,{root:directory});
  const current=await fs.lstat(root);
  if(current.isSymbolicLink()||current.dev!==original.dev||current.ino!==original.ino||await fs.realpath(root)!==root)fail('Der freigegebene Ordner hat sich geändert. Server neu starten.',409);
  let full=root;const parts=relative?relative.split('/'):[];
  for(let i=0;i<parts.length;i++){
   full=path.join(full,parts[i]);let s;
   try{s=await fs.lstat(full);}catch(e){if(missing&&i===parts.length-1&&e.code==='ENOENT')return full;throw e;}
   if(s.isSymbolicLink()||await fs.realpath(full)!==full||!inside(root,full))fail('Verknüpfungen und Pfade außerhalb des Projektordners sind gesperrt.',403);
   if(i<parts.length-1&&!s.isDirectory())fail('Übergeordneter Pfad ist kein Ordner.',400);
   if(i===parts.length-1&&(directory?!s.isDirectory():!s.isFile()))fail(directory?'Kein Ordner.':'Keine reguläre Datei.',400);
   if(s.isFile()&&s.nlink!==1)fail('Dateien mit mehreren Hardlinks sind gesperrt.',403);
  }
  return full;
 }
 async function read(relative){
  const full=await resolve(relative);const handle=await fs.open(full,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
   const stat=await handle.stat({bigint:true});if(!stat.isFile()||stat.nlink!==1n)fail('Keine reguläre freigegebene Datei.',403);
   if(stat.size>BigInt(limit))fail(`Datei zu groß. Maximum ${limit/1024} KiB.`,413);
   // Bounded read even when another process grows the file concurrently.
   const bytes=Buffer.alloc(limit+1);let length=0;
   while(length<bytes.length){const r=await handle.read(bytes,length,bytes.length-length,length);if(!r.bytesRead)break;length+=r.bytesRead;}
   if(length>limit)fail('Datei während des Lesens zu groß geworden.',413);
   const after=await handle.stat({bigint:true}),named=await fs.lstat(await resolve(relative),{bigint:true});
   if(identity(stat)!==identity(after)||identity(after)!==identity(named))fail('Datei wird gerade verändert. Erneut öffnen.',409);
   const data=bytes.subarray(0,length),text=decode(data);
   return {path:relative,text,revision:revision(data,after),bytes:length,modifiedAt:Number(after.mtimeMs),mode:Number(after.mode&0o777n),bom:data[0]===239&&data[1]===187&&data[2]===191};
  }finally{await handle.close();}
 }
 async function tree(relative=''){
  const full=await resolve(relative,{directory:true});const entries=[];let truncated=false,visited=0;
  for await(const child of await fs.opendir(full)){
   if(++visited>10000){truncated=true;break;}
   if(protectedName(child.name)||child.isSymbolicLink()||!child.isFile()&&!child.isDirectory())continue;
   if(entries.length>=2000){truncated=true;break;}
   entries.push({name:child.name,path:relative?relative+'/'+child.name:child.name,kind:child.isDirectory()?'directory':'file'});
  }
  entries.sort((a,b)=>(a.kind==='directory'?0:1)-(b.kind==='directory'?0:1)||a.name.localeCompare(b.name,'de',{numeric:true}));
  return {path:relative,entries,truncated};
 }
 async function search(query){
  if(typeof query!=='string'||query.length>200)fail('Suchtext ist zu lang.');
  const q=query.toLocaleLowerCase('de'),stack=[''],items=[];let visited=0,truncated=false;
  while(stack.length){const dir=stack.pop();let listing;try{listing=await tree(dir);}catch{continue;}
   if(listing.truncated)truncated=true;
   for(const e of listing.entries){if(++visited>20000){truncated=true;break;}if(e.kind==='directory')stack.push(e.path);else if(e.path.toLocaleLowerCase('de').includes(q)){items.push(e);if(items.length>=100){truncated=true;break;}}}
   if(visited>20000||items.length>=100)break;
  }
  return {items,truncated,visited};
 }
 async function backup(relative,old){
  await fs.mkdir(backupRoot,{recursive:true,mode:0o700});
  if(await fs.realpath(backupRoot)!==backupRoot||(await fs.lstat(backupRoot)).isSymbolicLink())fail('Sicherungsordner ist ungültig.',503);
  const id=digest(Buffer.from(root+'\0'+relative)).slice(0,32),dir=path.join(backupRoot,id);
  await fs.mkdir(dir,{mode:0o700}).catch(e=>{if(e.code!=='EEXIST')throw e;});
  if(await fs.realpath(dir)!==dir)fail('Sicherungsordner ist ungültig.',503);
  // Same original revision only needs one backup, never overwrite another file.
  const data=Buffer.concat([old.bom?Buffer.from([239,187,191]):Buffer.alloc(0),Buffer.from(old.text)]);
  const name=path.join(dir,Date.now()+'-'+crypto.randomBytes(6).toString('hex')+'.json');
  await fs.writeFile(name,JSON.stringify({path:relative,revision:old.revision,at:new Date().toISOString(),base64:data.toString('base64')}),{flag:'wx',mode:0o600});
  const files=(await fs.readdir(dir)).filter(n=>/^\d+-[a-f0-9]+\.json$/.test(n)).sort();
  for(const file of files.slice(0,-10))await fs.unlink(path.join(dir,file));
 }
 async function save(relative,text,expected){
  if(!c.editorWrite)fail('Schreiben ist gesperrt. EDITOR_WRITE_ENABLED=true setzen.',403);
  editorPath(relative);if(typeof text!=='string'||typeof expected!=='string'||!/^[a-f0-9]{64}$/.test(expected))fail('Inhalt und gültige Dateiversion erforderlich.');
  if(Buffer.byteLength(text)>limit)fail('Datei ist zu groß.',413);decode(Buffer.from(text));
  if(locks.has(relative))fail('Diese Datei wird gerade gespeichert.',409);locks.add(relative);
  let temporary;
  try{
   const old=await read(relative);if(old.revision!==expected)fail('Die Datei wurde außerhalb dieses Tabs geändert. Dein Entwurf bleibt erhalten. Neu laden oder Entwurf herunterladen.',409);
   if(old.text===text)return old;
   const full=await resolve(relative),parent=path.dirname(full),parentStat=await fs.stat(parent);
   await fs.access(full,constants.W_OK);await fs.access(parent,constants.W_OK);
   const bytes=Buffer.concat([old.bom?Buffer.from([239,187,191]):Buffer.alloc(0),Buffer.from(text)]);if(bytes.length>limit)fail('Datei ist zu groß.',413);
   await backup(relative,old);
   temporary=path.join(parent,'.editor-'+crypto.randomBytes(16).toString('hex')+'.tmp');
   const h=await fs.open(temporary,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,old.mode);
   try{await h.chmod(old.mode);await h.writeFile(bytes);await h.sync();}finally{await h.close();}
   const latest=await read(relative),p=await fs.stat(parent);
   if(latest.revision!==expected||p.dev!==parentStat.dev||p.ino!==parentStat.ino)fail('Die Datei oder ihr Ordner wurde zwischenzeitlich geändert. Entwurf bleibt erhalten.',409);
   await resolve(relative);await fs.rename(temporary,full);temporary=null;
   return await read(relative);
  }finally{if(temporary)await fs.unlink(temporary).catch(()=>{});locks.delete(relative);}
 }
 async function create(relative,kind){
  if(!c.editorWrite)fail('Schreiben ist gesperrt.',403);editorPath(relative);
  if(!['file','directory'].includes(kind))fail('Datei oder Ordner wählen.');
  await resolve(path.posix.dirname(relative)==='.'?'':path.posix.dirname(relative),{directory:true});
  const full=await resolve(relative,{missing:true,directory:kind==='directory'});
  if(kind==='directory')await fs.mkdir(full,{mode:0o700});else{const h=await fs.open(full,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);await h.close();}
  return {path:relative,kind};
 }
 async function resolveAtlas(relative){
  if(typeof relative!=='string'||relative!==''&&!safeRelative(relative))fail('Ungültiger Atlas-Pfad.');
  if(c.demo)return {available:false,reason:'Die Atlas-Demo zeigt simulierte Dateinamen. Im Editor wartet ein eigener beschreibbarer Demo-Workspace.'};
  if(!root||!c.observerFilesRoot||c.observerFilesManifest)return {available:false,reason:'Nur lokale Dateien innerhalb von EDITOR_ROOT können geöffnet werden. Importierte VM-Inventare enthalten keine Dateiinhalte.'};
  const absolute=path.resolve(c.observerFilesRoot,relative);if(!inside(root,absolute))return {available:false,reason:'Diese Ressource liegt außerhalb des freigegebenen Editorordners.'};
  const rel=path.relative(root,absolute).split(path.sep).join('/');
  try{await resolve(rel,{directory:true});return {available:true,path:rel,kind:'directory'};}catch(e){if(e.code==='ENOENT')throw e;}
  await resolve(rel);return {available:true,path:rel,kind:'file'};
 }
 async function info(){
  if(!root)return {enabled:false,writable:false,maxBytes:limit,label:c.editorLabel||'Workspace',demo:c.demo};
  await init();return {enabled:true,writable:c.editorWrite===true,maxBytes:limit,label:(c.editorLabel||path.basename(root)).slice(0,80),demo:c.demo};
 }
 async function call(method,...args){try{return await ({info,tree,read,save,create,search,resolveAtlas})[method](...args);}catch(e){if(e instanceof ServiceError)throw e;
  if(e.code==='ENOENT')fail('Datei oder Ordner nicht gefunden. Baum aktualisieren.',404);
  if(e.code==='EEXIST')fail('Dieser Name ist bereits vorhanden.',409);
  if(['EACCES','EPERM','EROFS'].includes(e.code))fail('macOS verweigert den Zugriff. Ordnerrechte für den Benutzer des Node-Prozesses prüfen (EDITOR.md).',403);
  if(e.code==='ELOOP')fail('Symlinks sind gesperrt.',403);
  fail('Editorzugriff fehlgeschlagen. Ordner, Rechte und freien Speicher prüfen.',503);
 }}
 return {call};
}
