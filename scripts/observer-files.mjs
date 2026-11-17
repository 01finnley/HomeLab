import fs from 'node:fs/promises';
import path from 'node:path';
import {scanFiles} from '../server/observer-files.mjs';
const args=process.argv.slice(2),get=key=>args[args.indexOf(key)+1];
if(!args.includes('--root')||!args.includes('--output')){console.log('Datei-Metadaten exportieren (keine Inhalte):\nnode scripts/observer-files.mjs --root /eigener/datenordner --output /ziel/files.json --label "Ubuntu VM 101" [--watch] [--limit 250000] [--allow-home]');process.exit(1);}
const output=path.resolve(get('--output'));
async function run(){const report=await scanFiles(get('--root'),{allowHome:args.includes('--allow-home'),label:args.includes('--label')?get('--label'):'Datei-Inventar',limit:args.includes('--limit')?Number(get('--limit')):250000});await fs.mkdir(path.dirname(output),{recursive:true,mode:0o700});const temp=output+'.tmp';await fs.writeFile(temp,JSON.stringify(report),{mode:0o600});await fs.chmod(temp,0o600);await fs.rename(temp,output);console.log(`${report.entries.length} Metadaten-Einträge aktualisiert${report.truncated?' (begrenzt)':''}.`);}
try{await run();if(args.includes('--watch')){const tick=async()=>{try{await run();}catch{console.error('Inventar nicht aktualisiert. Ordner und Rechte prüfen.');}setTimeout(tick,60000);};setTimeout(tick,60000);}}catch{console.error('Datei-Inventar konnte nicht erstellt werden. Einen eigenen Datenordner ohne Symlinks verwenden.');process.exitCode=1;}
