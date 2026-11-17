import path from 'node:path';import {fileURLToPath} from 'node:url';import {readEnv,makeConfig} from '../server/config.mjs';import {createLSC} from '../server/lsc.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));let device;
try{const c=makeConfig(readEnv(path.join(root,'.env')),root);device=createLSC(c);const s=await device.request('status');console.log(JSON.stringify({online:true,on:s.on,brightness:s.brightness,rgb:s.rgb,mode:s.mode}));}catch(e){console.error(e.message);process.exitCode=1;}finally{device?.close();}
