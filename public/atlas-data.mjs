export function validateFilePage(p){
 const finite=n=>Number.isFinite(n)&&n>=0;
 if(!p||p.version!==1||typeof p.revision!=='string'||!Array.isArray(p.items)||p.items.length>200||!Number.isSafeInteger(p.total)||p.total<0||!Number.isSafeInteger(p.offset)||p.offset<0||!Number.isInteger(p.limit)||p.limit<1||!finite(p.generatedAt)||!p.items.every(e=>e&&typeof e.path==='string'&&e.path.length<=4096&&['file','directory'].includes(e.kind)&&finite(e.size)&&finite(e.totalSize)&&Number.isFinite(e.modifiedAt)&&(e.createdAt===null||Number.isFinite(e.createdAt)&&e.createdAt>0)))throw new Error('Datei-Inventar ist unvollständig.');
 return p;
}
export function pageNodes(page){
 if(!page)return [];
 const root={id:'atlas:'+page.path,parent:null,kind:'atlas',label:page.path.split('/').at(-1)||page.label,status:'online',filePath:page.path,size:page.rootSize,childCount:page.total};
 return [root,...page.items.map(e=>({id:'file:'+e.path,parent:root.id,kind:e.kind==='directory'?'directory':'file',label:e.path.split('/').at(-1),filePath:e.path,size:e.totalSize,createdAt:e.createdAt,modifiedAt:e.modifiedAt,status:'online'}))];
}
export function fileQuery({path='',view='all',offset=0,limit=80,query='',focus='',revision='',kind=''}={}){const q=new URLSearchParams({path,recursive:view==='folders'?'0':'1',kind:kind||(view==='folders'?'all':'file'),offset:String(offset),limit:String(limit)});if(query)q.set('query',query);if(focus)q.set('focus',focus);if(revision)q.set('revision',revision);return '/api/observer/files?'+q;}
// Each consumer gets its own generation. A slower old search cannot replace a new result.
export function createPageLoader(load,{success=()=>{},failure=()=>{},loading=()=>{}}={}){
 let generation=0;
 return {async request(params){const token=++generation;loading(true);try{let p;try{p=await load(params);}catch(e){if(e.status!==409||!params.revision)throw e;p=await load({...params,revision:''});}p=validateFilePage(p);if(token!==generation)return null;success(p);return p;}catch(e){if(token===generation)failure(e);return null;}finally{if(token===generation)loading(false);}},stop(){generation++;loading(false);}};
}
