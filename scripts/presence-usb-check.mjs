import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {readEnv,makeConfig} from '../server/config.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
try{
 const c=makeConfig({...readEnv(path.join(root,'.env')),...process.env},root),mode=process.argv.includes('--authorize')?'--authorize':process.argv.includes('--list')?'--list':'--check';
 if(mode==='--check'&&!c.presenceUSBDeviceUID)throw Error('UID');
 const result=spawnSync(c.presenceUSBHelper,[mode,...(mode==='--check'?['--device',c.presenceUSBDeviceUID]:[])],{stdio:'inherit',timeout:mode==='--authorize'?120000:18000});
 if(result.error){console.error('USB-Helfer fehlt oder antwortet nicht. presence:usb:setup auf dem Mac mini ausführen.');process.exitCode=1;}else process.exitCode=result.status??1;
}catch{console.error('USB-Konfiguration prüfen. CAMERA_USB.md: Geräte-UID auf dem Mac mini auswählen.');process.exitCode=1;}
