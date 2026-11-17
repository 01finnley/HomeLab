export const normalize=text=>text.replace(/\r\n?/g,'\n');
export function lineEnding(text){const crlf=(text.match(/\r\n/g)||[]).length,lf=(text.match(/(?<!\r)\n/g)||[]).length,cr=(text.match(/\r(?!\n)/g)||[]).length;return crlf&&!lf&&!cr?'CRLF':cr&&!lf&&!crlf?'CR':crlf||cr?'MIX':'LF';}
export function position(text,offset){const prefix=text.slice(0,Math.max(0,offset));return {line:prefix.split('\n').length,column:prefix.length-prefix.lastIndexOf('\n')};}
export class Documents {
 constructor(){this.items=new Map();this.active=null;}
 open(file){if(this.items.has(file.path)){this.active=file.path;return this.items.get(file.path);}if(this.items.size>=12)throw new Error('Maximal 12 Tabs. Zuerst einen Tab schließen.');const text=normalize(file.text);const doc={...file,text,base:text,eol:lineEnding(file.text),saving:false,error:null,selection:[0,0],scroll:[0,0]};this.items.set(file.path,doc);this.active=file.path;return doc;}
 get current(){return this.items.get(this.active);}
 dirty(doc=this.current){return !!doc&&doc.text!==doc.base;}
 update(text){if(this.current){this.current.text=text;this.current.error=null;}}
 serialized(doc=this.current){return doc.text.replace(/\n/g,doc.eol==='CRLF'?'\r\n':doc.eol==='CR'?'\r':'\n');}
 saved(doc,response,sentText){doc.base=sentText;doc.revision=response.revision;doc.modifiedAt=response.modifiedAt;doc.bytes=response.bytes;doc.error=null;if(doc.eol==='MIX')doc.eol='LF';}
 close(key){this.items.delete(key);if(this.active===key)this.active=[...this.items.keys()].at(-1)||null;}
 get changed(){return [...this.items.values()].some(d=>this.dirty(d));}
}
export function findMatch(text,query,offset=0,{backward=false,caseSensitive=false}={}){
 if(!query)return null;const hay=caseSensitive?text:text.toLocaleLowerCase(),needle=caseSensitive?query:query.toLocaleLowerCase();
 const at=backward?(offset<=0?-1:hay.lastIndexOf(needle,offset-1)):hay.indexOf(needle,offset);
 const index=at<0?(backward?hay.lastIndexOf(needle):hay.indexOf(needle)):at;return index<0?null:[index,index+query.length];
}
export function replaceLiteral(text,query,replacement,caseSensitive=false){if(!query)return {text,count:0};const hay=caseSensitive?text:text.toLocaleLowerCase(),needle=caseSensitive?query:query.toLocaleLowerCase();let at=0,index,count=0,out='';while((index=hay.indexOf(needle,at))>=0){out+=text.slice(at,index)+replacement;at=index+query.length;count++;}return {text:out+text.slice(at),count};}
export function language(file){const ext=file.split('.').at(-1).toLowerCase();return ({js:'JavaScript',mjs:'JavaScript',cjs:'JavaScript',jsx:'JSX',ts:'TypeScript',tsx:'TSX',json:'JSON',css:'CSS',html:'HTML',svg:'SVG',md:'Markdown',py:'Python',sh:'Shell',yml:'YAML',yaml:'YAML',toml:'TOML',txt:'Text',xml:'XML',sql:'SQL',go:'Go',rs:'Rust',c:'C',h:'C',cpp:'C++'})[ext]||'Text';}
const esc=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function highlight(text,lang){
 if(text.length>120000||lang==='Text')return esc(text)+'\n';
 const pattern=/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|<!--[^]*?-->)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|export|import|from|class|new|if|else|for|while|await|async|throw|try|catch|finally|typeof|def|with|as|in|is|None|True|False|true|false|null|undefined|self|public|private|interface|type|extends|SELECT|FROM|WHERE)\b|\b(\d+(?:\.\d+)?)\b/g;
 let out='',at=0;for(const m of text.matchAll(pattern)){out+=esc(text.slice(at,m.index));out+=`<span class="tok-${m[1]?'comment':m[2]?'string':m[3]?'keyword':'number'}">${esc(m[0])}</span>`;at=m.index+m[0].length;}return out+esc(text.slice(at))+'\n';
}
