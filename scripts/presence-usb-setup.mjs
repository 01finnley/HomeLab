import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
if(process.platform!=='darwin'){console.error('USB-Kamera benötigt macOS.');process.exit(1);}
const contents=path.join(root,'.presence/ObserverCamera.app/Contents'),bin=path.join(contents,'MacOS/ObserverCamera');
fs.mkdirSync(path.dirname(bin),{recursive:true,mode:0o700});
const plist=path.join(contents,'Info.plist');fs.writeFileSync(plist,`<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>local.idrac.observer-camera</string><key>CFBundleExecutable</key><string>ObserverCamera</string><key>CFBundleName</key><string>Observer Camera</string><key>CFBundleVersion</key><string>19</string><key>CFBundlePackageType</key><string>APPL</string><key>LSUIElement</key><true/><key>NSCameraUsageDescription</key><string>Lokale anonyme Anwesenheitserkennung mit der ausgewählten USB-Kamera. Optional speichert das Anwesenheitsjournal lokale Momentaufnahmen. Kein Cloud-Upload.</string></dict></plist>`);
const result=spawnSync('/usr/bin/xcrun',['swiftc','-O','-framework','AVFoundation','-framework','CoreImage','-framework','CoreMedia','-framework','ImageIO','-Xlinker','-sectcreate','-Xlinker','__TEXT','-Xlinker','__info_plist','-Xlinker',plist,path.join(root,'scripts/presence-usb.swift'),'-o',bin],{stdio:'inherit',timeout:180000});
if(result.status!==0){console.error('USB-Helfer konnte nicht gebaut werden. Command Line Tools prüfen.');process.exit(1);}
fs.chmodSync(bin,0o700);
const signed=spawnSync('/usr/bin/codesign',['--force','--sign','-','--identifier','local.idrac.observer-camera',path.dirname(contents)],{stdio:'inherit',timeout:30000});if(signed.status!==0)process.exit(1);
console.log('USB-Helfer eingerichtet; noch keine Kamera geöffnet. Auf dem Mac mini: npm run presence:usb:list und npm run presence:usb:authorize. CAMERA_USB.md lesen.');
