import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
if(process.platform!=='darwin'){console.error('Mikrofon-Unterstützung benötigt macOS.');process.exit(1);}
const contents=path.join(root,'.presence/ObserverAudio.app/Contents'),bin=path.join(contents,'MacOS/ObserverAudio');
fs.mkdirSync(path.dirname(bin),{recursive:true,mode:0o700});
const plist=path.join(contents,'Info.plist');
fs.writeFileSync(plist,`<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>local.idrac.observer-audio</string><key>CFBundleExecutable</key><string>ObserverAudio</string><key>CFBundleName</key><string>Observer Audio</string><key>CFBundleVersion</key><string>17</string><key>CFBundlePackageType</key><string>APPL</string><key>LSUIElement</key><true/><key>NSMicrophoneUsageDescription</key><string>Optionale lokale Pegelerkennung zur Unterstützung der letzten Kamera-Sichtung. Keine Aufnahme oder Spracherkennung.</string></dict></plist>`);
const result=spawnSync('/usr/bin/xcrun',['swiftc','-O','-framework','AVFoundation','-framework','CoreMedia','-Xlinker','-sectcreate','-Xlinker','__TEXT','-Xlinker','__info_plist','-Xlinker',plist,path.join(root,'scripts/presence-audio.swift'),'-o',bin],{stdio:'inherit',timeout:180000});
if(result.status!==0){console.error('Einrichtung fehlgeschlagen. Command Line Tools mit xcode-select --install einrichten.');process.exit(1);}
fs.chmodSync(bin,0o700);
const signed=spawnSync('/usr/bin/codesign',['--force','--sign','-','--identifier','local.idrac.observer-audio',path.dirname(contents)],{stdio:'inherit',timeout:30000});
if(signed.status!==0)process.exit(1);
console.log('Pegel-Helfer gebaut. Noch kein Mikrofon geöffnet. Auf dem Mac mini: npm run presence:audio:authorize; danach npm run presence:audio:check. AUDIO.md lesen.');
