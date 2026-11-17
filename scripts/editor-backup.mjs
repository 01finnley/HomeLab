import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
try{
 const args=process.argv.slice(2);if(args.length!==4||args[0]!=='--source'||args[2]!=='--output')throw new Error('Aufruf: node scripts/editor-backup.mjs --source data/editor-backups/HASH/DATEI.json --output /absolut/neue-datei.txt');
 const source=path.resolve(root,args[1]),output=path.resolve(args[3]);
 if(!['editor-backups','demo-editor-backups'].some(dir=>source.startsWith(path.join(root,'data',dir)+path.sep))||await fs.realpath(source)!==source)throw new Error('Nur eine vorhandene lokale Editor-Sicherung ohne Symlinks wählen.');
 const stat=await fs.stat(source);if(!stat.isFile()||stat.size>4*1024*1024)throw new Error('Sicherung zu groß.');
 const raw=JSON.parse(await fs.readFile(source,'utf8'));if(typeof raw.path!=='string'||typeof raw.base64!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(raw.base64)||typeof raw.revision!=='string')throw new Error('Ungültige Sicherung.');
 const bytes=Buffer.from(raw.base64,'base64');if(bytes.toString('base64')!==raw.base64)throw new Error('Ungültige Base64-Daten.');
 await fs.writeFile(output,bytes,{flag:'wx',mode:0o600});console.log('Sicherung in neue Datei exportiert. Original wurde nicht verändert.');
}catch(err){console.error(err.code==='EEXIST'?'Zieldatei existiert bereits. Einen neuen Dateinamen wählen.':err.message);process.exitCode=1;}
