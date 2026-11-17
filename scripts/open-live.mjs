import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {readEnv} from '../server/config.mjs';
try{
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),env=readEnv(path.join(root,'.env'));
 const port=Number(process.env.PORT||env.PORT||3100);if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('PORT prüfen.');
 const mode=process.argv.includes('--show')?'show':process.argv.includes('--room')?'room':'live',url='http://127.0.0.1:'+port+'/'+mode;
 console.log('Anzeige: '+url+'\nDer Node-Server muss bereits laufen.');
 if(process.platform==='darwin')execFile('open',[url],err=>{if(err){console.error('Browser konnte nicht geöffnet werden. Adresse manuell aufrufen.');process.exitCode=1;}});
}catch{console.error('Live-Raum konnte nicht geöffnet werden. Node, .env-Dateirechte und PORT prüfen.');process.exitCode=1;}
