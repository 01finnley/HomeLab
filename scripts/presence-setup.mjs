import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
if(process.platform!=='darwin'){console.error('Die lokale Personenerkennung benötigt macOS 12 oder neuer (Apple Vision).');process.exit(1);}
const destination=path.join(root,'.presence');fs.mkdirSync(destination,{recursive:true,mode:0o700});
const result=spawnSync('/usr/bin/xcrun',['swiftc','-O','-framework','Vision','-framework','ImageIO','-framework','CoreGraphics','-framework','CoreImage',path.join(root,'scripts/presence-vision.swift'),'-o',path.join(destination,'presence-vision')],{stdio:'inherit',timeout:180000});
if(result.status!==0){console.error('Compiler fehlt oder Einrichtung fehlgeschlagen. Einmal xcode-select --install ausführen, Installation abschließen und erneut versuchen.');process.exit(1);}
fs.chmodSync(path.join(destination,'presence-vision'),0o700);
console.log('Lokale Personenerkennung eingerichtet. CAMERA.md enthält die .env-Einstellungen und den Verbindungstest.');
