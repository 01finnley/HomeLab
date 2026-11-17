import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),directory=path.join(root,'.presence'),bin=path.join(directory,'ambilight-colour');
if(process.platform!=='darwin'){console.error('Ambilight-Farbauswertung benötigt macOS.');process.exit(1);}
fs.mkdirSync(directory,{recursive:true,mode:0o700});
const result=spawnSync('/usr/bin/xcrun',['swiftc','-O','-framework','CoreImage','-framework','Vision','-framework','ImageIO',path.join(root,'scripts/ambilight-colour.swift'),'-o',bin],{stdio:'inherit',timeout:180000});
if(result.status!==0){console.error('Farbauswertung konnte nicht gebaut werden. Command Line Tools prüfen.');process.exit(1);}
fs.chmodSync(bin,0o700);const signed=spawnSync('/usr/bin/codesign',['--force','--sign','-',bin],{stdio:'inherit',timeout:30000});if(signed.status!==0)process.exit(1);
const check=spawnSync(bin,['--self-test'],{encoding:'utf8',timeout:10000});if(check.status!==0){console.error('Selbstprüfung fehlgeschlagen.');process.exit(1);}
console.log('Ambilight-Auswertung eingerichtet. Keine Kamera geöffnet, keine Bilder gespeichert. App neu starten und /ambilight öffnen.');
