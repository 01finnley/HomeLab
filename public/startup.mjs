// The shell is revealed only after the first settled snapshot and visual assets exist.
export async function loadInitialState({bootstrap,status,assets=async()=>{},phase=()=>{}}){
  phase('connect');
  const visual=Promise.resolve().then(assets);
  // Attach a rejection handler immediately, even if bootstrap is slower than the assets.
  const ready=Promise.all([bootstrap(),visual]);
  const [config]=await ready;
  if(!config||!Number.isFinite(config.poll)||typeof config.csrf!=='string')throw new Error('Startkonfiguration ist unvollständig. Backend neu starten.');
  phase('devices');
  const snapshot=await status(config);
  if(!snapshot||!Number.isFinite(snapshot.timestamp)||typeof snapshot.idrac?.ok!=='boolean'||typeof snapshot.proxmox?.ok!=='boolean'||!Array.isArray(snapshot.history))throw new Error('Statusantwort ist unvollständig. Erneut versuchen.');
  phase('ready');
  return {config,data:snapshot};
}
