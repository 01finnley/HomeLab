import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),python=process.env.PYTHON_BIN||'python3',venv=path.join(root,'.venv-tapo');
const run=(file,args)=>{const r=spawnSync(file,args,{cwd:root,stdio:'inherit'});if(r.error||r.status!==0)throw new Error('Einrichtung fehlgeschlagen. Python >=3.11, Internet und Zertifikate prüfen.');};
try{run(python,['-c','import sys; assert sys.version_info >= (3,11), "Python 3.11 oder neuer erforderlich"']);run(python,['-m','venv',venv]);run(path.join(venv,'bin/python'),['-m','pip','install','--only-binary=:all:','-r',path.join(root,'scripts/tapo-requirements.txt')]);console.log('Tapo-Helfer eingerichtet. TAPO_USERNAME/TAPO_PASSWORD lokal in .env setzen; Server neu starten.');}catch(err){console.error(err.message);process.exitCode=1;}
