import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),directory=path.join(root,'.venv-lsc');
function run(file,args){const r=spawnSync(file,args,{cwd:root,stdio:'inherit',timeout:240000});if(r.status!==0){console.error('LSC-Einrichtung fehlgeschlagen. Python 3 und Zertifikate prüfen.');process.exit(1);}}
run('python3',['-m','venv',directory]);run(path.join(directory,'bin/python'),['-m','pip','install','tinytuya==1.20.0']);fs.chmodSync(directory,0o700);console.log('LSC-Helfer eingerichtet. Noch kein Gerät angesprochen. LSC.md erklärt VirtualID und Local Key.');
