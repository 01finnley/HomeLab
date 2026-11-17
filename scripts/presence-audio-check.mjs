import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {readEnv,makeConfig} from '../server/config.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
try{
 const c=makeConfig({...readEnv(path.join(root,'.env')),...process.env},root);
 const mode=process.argv.includes('--authorize')?'--authorize':process.argv.includes('--list')?'--list':'--check';
 const result=spawnSync(c.presenceAudioHelper,[mode,...(mode==='--check'&&c.presenceAudioDeviceUID?['--device',c.presenceAudioDeviceUID]:[])],{stdio:'inherit',timeout:mode==='--authorize'?120000:15000});
 if(result.error){console.error('Audio-Helfer fehlt oder antwortet nicht. Zuerst npm run presence:audio:setup auf dem Mac mini ausführen.');process.exitCode=1;}
 else process.exitCode=result.status??1;
}catch{console.error('Lokale Konfiguration prüfen. AUDIO.md enthält die Einrichtung.');process.exitCode=1;}
