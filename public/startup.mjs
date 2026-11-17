// The one-time loader prepares the interface. Device data belongs to its category.
export async function loadInitialState({bootstrap,assets=async()=>{},phase=()=>{}}){
 phase('connect');
 const [config]=await Promise.all([bootstrap(),Promise.resolve().then(assets)]);
 if(!config||!Number.isFinite(config.poll)||typeof config.csrf!=='string')throw new Error('Startkonfiguration ist unvollständig. Backend neu starten.');
 phase('interface');
 phase('ready');
 return {config};
}
