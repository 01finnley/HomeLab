import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readEnv, makeConfig } from './config.mjs';
import { realProviders, demoProviders } from './providers.mjs';
import { createApp } from './app.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
try {
  const demo=process.argv.includes('--demo');
  // Demo does not read .env or secret files and never instantiates hardware providers.
  const env=demo?{PORT:process.env.PORT||'3100'}:{...readEnv(path.join(root,'.env')),...process.env};
  const config=makeConfig(env,root,demo);
  const server=createApp(config,demo?demoProviders():realProviders(config));
  server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Port belegt. PORT ändern oder andere Instanz stoppen.':'Server konnte nicht gestartet werden. Bind-Adresse und Rechte prüfen.');process.exitCode=1;});
  server.listen(config.port,"0.0.0.0",()=>{
    console.log(`iDrac_management v0.21.0 • ${demo?'DEMO — keine Hardware':'LAN/VPN'}\nhttp://${config.bind==='0.0.0.0'?'localhost':config.bind}:${config.port}`);
    if(config.bind==='0.0.0.0')console.log('LAN aktiviert. Firewall, ALLOWED_HOSTS und ALLOWED_CIDRS beachten.');
  });
  let stopping=false;for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(stopping)return;stopping=true;server.close(async()=>{await server.finalize();process.exit(0);});setTimeout(()=>process.exit(0),25000).unref();});
} catch(err){console.error(`Start abgebrochen: ${err.message}`);process.exitCode=1;}
