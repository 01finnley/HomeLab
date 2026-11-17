import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readEnv,makeConfig} from '../server/config.mjs';
import {cameraFrame,detectPerson} from '../server/presence-camera.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
try{
 const c=makeConfig({...readEnv(path.join(root,'.env')),...process.env},root);
 const image=await cameraFrame(c);console.log('Kamera: vollständiges JPEG empfangen. Keine Aufnahme gespeichert.');
 if(!process.argv.includes('--camera-only')){const result=await detectPerson(c,image.jpeg);console.log('Erkennung:',result.confidence>=c.presenceConfidence?'Person erkannt':'Keine sichere Personenerkennung','· Sicherheit',Math.round(result.confidence*100)+' %','· Bildhelligkeit',Math.round(result.brightness*100)+' %');}
 console.log('Verbindungstest beendet. Es wurden keine Lichter geschaltet.');
}catch(error){console.error(error.message||'Kameraprüfung fehlgeschlagen.');process.exitCode=1;}
