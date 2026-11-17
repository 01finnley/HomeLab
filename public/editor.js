import {Documents,position,findMatch,replaceLiteral,language,highlight} from './editor-model.mjs';
const $=id=>document.getElementById(id),docs=new Documents(),code=$('code');
let config=null,info=null,selectedFolder='',font=14,caseSensitive=false,toastTimer,paintTimer,createKind='file',starting=false,opening=new Set(),treeGeneration=0,quickGeneration=0,quickTimer,quickAbort=null;
const expanded=new Set(['']),listings=new Map(),treeErrors=new Map();
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,5000);}
async function request(url,body,{signal}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);let abort;
 if(signal){abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)controller.abort();}
 try{const res=await fetch(url,{signal:controller.signal,cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':config.csrf},body:JSON.stringify(body)}:{})});const data=await res.json();if(!res.ok){const err=new Error(data.error||'Anfrage fehlgeschlagen.');err.status=res.status;throw err;}return data;}
 catch(err){if(err.name==='AbortError')throw new Error(signal?.aborted?'Anfrage ersetzt.':'Zeitüberschreitung. Verbindung prüfen.');throw err;}
 finally{clearTimeout(timer);if(abort)signal.removeEventListener('abort',abort);}
}
function sidebar(show){document.body.dataset.sidebar=show?'open':'closed';$('sidebar-button').setAttribute('aria-expanded',String(show));if(show&&matchMedia('(max-width:650px)').matches)$('quick-button').focus();}
sidebar(!matchMedia('(max-width:899px)').matches);
function tabIcon(path){const lang=language(path);return ['JavaScript','TypeScript','JSX','TSX'].includes(lang)?'JS':lang==='CSS'?'#':lang==='Markdown'?'M↓':lang==='JSON'?'{}':lang==='Python'?'Py':'◇';}
function renderTabs(){
 const currentFocus=document.activeElement?.dataset?.tab;
 $('tabs').innerHTML=[...docs.items.values()].map(d=>`<div class="tab ${d.path===docs.active?'active':''}"><button role="tab" aria-selected="${d.path===docs.active}" aria-controls="code-viewport" tabindex="${d.path===docs.active?0:-1}" data-tab="${escape(d.path)}" title="${escape(d.path)}${docs.dirty(d)?' · Ungespeichert':''}"><span class="file-icon">${tabIcon(d.path)}</span><span class="tab-name">${escape(d.path.split('/').at(-1))}</span>${docs.dirty(d)?'<span class="dirty-dot" aria-label="Ungespeichert"></span>':''}</button><button class="close-tab" data-tab-close="${escape(d.path)}" aria-label="${escape(d.path.split('/').at(-1))} schließen">×</button></div>`).join('');
 if(currentFocus)for(const b of $('tabs').querySelectorAll('[data-tab]'))if(b.dataset.tab===currentFocus)b.focus();
}
function remember(){const d=docs.current;if(d){d.selection=[code.selectionStart,code.selectionEnd];d.scroll=[code.scrollLeft,code.scrollTop];}}
function activate(path,{focus=true,rememberCurrent=true}={}){if(rememberCurrent)remember();docs.active=path;const d=docs.current;renderDocument();if(d){code.setSelectionRange(...d.selection);code.scrollLeft=d.scroll[0];code.scrollTop=d.scroll[1];syncScroll();if(focus)code.focus({preventScroll:true});}renderTree();renderTabs();}
function renderDocument(){
 const d=docs.current,active=!!d;$('welcome').hidden=active;$('code-viewport').hidden=!active;$('document-toolbar').hidden=!active;if(!active){$('find-panel').hidden=true;$('document-notice').hidden=true;status();return;}
 if(code.value!==d.text)code.value=d.text;
 code.readOnly=!info?.writable;code.setAttribute('aria-label',d.path+' · Dateiinhalt');
 $('breadcrumbs').innerHTML=d.path.split('/').map((part,i,a)=>i===a.length-1?'<strong>'+escape(part)+'</strong>':escape(part)).join(' <span> / </span> ');
 $('save-file').disabled=!info?.writable||d.saving||!docs.dirty(d);$('save-file').innerHTML=d.saving?'Speichert …':'Speichern <kbd>⌘S</kbd>';
 $('document-notice').hidden=!d.error;$('notice-text').textContent=d.error||'';paint();status();
}
function paint(){clearTimeout(paintTimer);const d=docs.current;if(!d)return;$('highlight').innerHTML=highlight(d.text,language(d.path));syncScroll();}
function syncScroll(){const d=docs.current;if(!d)return;$('highlight').style.transform=`translate(${-code.scrollLeft}px,${-code.scrollTop}px)`;
 const lineHeight=24,first=Math.max(0,Math.floor((code.scrollTop-18)/lineHeight)),count=Math.ceil(code.clientHeight/lineHeight)+3,lines=d.text.split('\n').length,cur=position(d.text,code.selectionStart).line;
 $('gutter').innerHTML='<section>'+Array.from({length:Math.max(0,Math.min(count,lines-first))},(_,i)=>`<div class="${first+i+1===cur?'current':''}">${first+i+1}</div>`).join('')+'</section>';
 // Keep the visible gutter small, even for very long documents.
 const section=$('gutter').firstElementChild;if(section)section.style.transform=`translateY(${18+first*lineHeight-code.scrollTop}px)`;
}
function status(){const d=docs.current;$('save-state').textContent=d?d.saving?'Speichert …':d.error?'Entwurf erhalten · Aktion erforderlich':docs.dirty(d)?'● Ungespeicherte Änderungen':info?.writable?'Alle Änderungen gespeichert':'Schreibgeschützt':info?.enabled?'Bereit. Dein nächster Gedanke wartet.':'Ordnerfreigabe erforderlich';
 $('cursor-position').textContent=d?`Z ${position(d.text,code.selectionStart).line}, S ${position(d.text,code.selectionStart).column}`:'';
 $('document-language').textContent=d?language(d.path)+' · '+d.eol:'';
 $('save-file').disabled=!d||!info?.writable||d.saving||!docs.dirty(d);
}
code.addEventListener('input',()=>{docs.update(code.value);renderTabs();status();clearTimeout(paintTimer);paintTimer=setTimeout(paint,code.value.length>120000?180:40);});
code.addEventListener('scroll',syncScroll);for(const e of ['click','keyup','select'])code.addEventListener(e,()=>{status();syncScroll();});
code.addEventListener('keydown',e=>{if(e.key==='Escape')code.blur();if(e.key==='Tab'&&!code.readOnly&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();insertText('  ');}});
function insertText(text,start=code.selectionStart,end=code.selectionEnd){code.focus();code.setSelectionRange(start,end);if(!document.execCommand('insertText',false,text)){code.setRangeText(text,start,end,'end');code.dispatchEvent(new Event('input',{bubbles:true}));}status();syncScroll();}
function decision(text,label='Änderungen verwerfen'){
 return new Promise(resolve=>{const dialog=$('decision-dialog');$('decision-text').textContent=text;$('decision-confirm').textContent=label;let result=false;
 const done=()=>{dialog.removeEventListener('close',done);$('decision-confirm').onclick=null;$('decision-cancel').onclick=null;resolve(result);};dialog.addEventListener('close',done);$('decision-confirm').onclick=()=>{result=true;dialog.close();};$('decision-cancel').onclick=()=>dialog.close();dialog.showModal();$('decision-cancel').focus();});
}
async function closeTab(path){const d=docs.items.get(path);if(!d)return;if(d.saving){toast('Bitte das Speichern abwarten.');return;}if(docs.dirty(d)&&!await decision('„'+path+'“ enthält Änderungen, die noch nicht gespeichert wurden.'))return;remember();docs.close(path);renderTabs();renderDocument();if(docs.current){code.setSelectionRange(...docs.current.selection);code.scrollTop=docs.current.scroll[1];code.scrollLeft=docs.current.scroll[0];syncScroll();}renderTree();}
$('tabs').addEventListener('click',e=>{const close=e.target.closest('[data-tab-close]'),tab=e.target.closest('[data-tab]');if(close)closeTab(close.dataset.tabClose);else if(tab)activate(tab.dataset.tab);});
$('tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const paths=[...docs.items.keys()],i=paths.indexOf(docs.active);if(!paths.length)return;e.preventDefault();activate(paths[e.key==='Home'?0:e.key==='End'?paths.length-1:(i+(e.key==='ArrowLeft'?-1:1)+paths.length)%paths.length],{focus:false});$('tabs').querySelector('[aria-selected=true]')?.focus();});
async function openFile(path){
 if(docs.items.has(path)){activate(path);if(matchMedia('(max-width:650px)').matches)sidebar(false);return;}
 if(opening.has(path))return;if(docs.items.size>=12){toast('Zuerst einen Tab schließen (maximal 12).');return;}opening.add(path);toast('Datei wird geöffnet …');
 try{const data=await request('/api/editor/file?'+new URLSearchParams({path}));remember();docs.open(data);activate(path,{rememberCurrent:false});selectedFolder=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';if(matchMedia('(max-width:650px)').matches)sidebar(false);toast('Datei geöffnet.');}
 catch(e){toast(e.message);}finally{opening.delete(path);}
}
async function saveFile(){const d=docs.current;if(!d||!docs.dirty(d)||d.saving||!info?.writable)return;
 if(d.eol==='MIX'&&!await decision('Diese Datei enthält gemischte Zeilenenden. Beim Speichern werden sie zu LF vereinheitlicht.','Mit LF speichern'))return;
 const sentText=d.text;d.saving=true;renderDocument();
 try{const response=await request('/api/editor/save',{path:d.path,text:docs.serialized({...d,text:sentText}),revision:d.revision});docs.saved(d,response,sentText);toast(docs.dirty(d)?'Version gespeichert. Neuere Änderungen sind noch offen.':'Gespeichert. Vorherige Version gesichert.');}
 catch(e){d.error=e.message;toast(e.message);}
 finally{d.saving=false;if(docs.current===d)renderDocument();renderTabs();}
}
$('save-file').addEventListener('click',saveFile);
$('reload-file').addEventListener('click',async()=>{const d=docs.current;if(!d||d.saving)return;if(docs.dirty(d)&&!await decision('Neu laden verwirft deinen Entwurf und liest den aktuellen Stand von der Festplatte.'))return;
 const draftBeforeReload=d.text;try{const response=await request('/api/editor/file?'+new URLSearchParams({path:d.path}));if(docs.current!==d)return;if(d.text!==draftBeforeReload){toast('Während des Ladens geändert. Dein Entwurf bleibt erhalten; erneut laden, wenn du ihn verwerfen möchtest.');return;}docs.close(d.path);docs.open(response);activate(response.path,{rememberCurrent:false});toast('Aktuelle Version geladen.');}catch(e){toast(e.message);}
});
$('download-draft').addEventListener('click',()=>{const d=docs.current;if(!d)return;const blob=new Blob([docs.serialized(d)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=d.path.split('/').at(-1)+'.draft.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);});
async function loadTree(path='',generation=treeGeneration){
 try{const data=await request('/api/editor/tree?'+new URLSearchParams({path}));if(generation!==treeGeneration)return;listings.set(path,data);treeErrors.delete(path);}
 catch(e){if(generation!==treeGeneration)return;treeErrors.set(path,e.message);}
 if(generation===treeGeneration)renderTree();
}
function renderTree(){
 const fragment=document.createDocumentFragment();function branch(path,depth){const listing=listings.get(path);if(treeErrors.has(path)){const note=document.createElement('p');note.className='tree-note';note.textContent=treeErrors.get(path);fragment.append(note);return;}
 if(!listing){const note=document.createElement('p');note.className='tree-note';note.textContent='Lädt …';fragment.append(note);return;}
 for(const item of listing.entries){const button=document.createElement('button');button.className='tree-item'+(docs.active===item.path?' selected':'');button.dataset.path=item.path;button.dataset.kind=item.kind;button.style.setProperty('--depth',depth);button.title=item.path;const icon=document.createElement('span');icon.className='file-icon';icon.textContent=item.kind==='directory'?expanded.has(item.path)?'⌄':'›':tabIcon(item.path);const name=document.createElement('span');name.textContent=item.name;button.append(icon,name);if(item.kind==='directory')button.setAttribute('aria-expanded',String(expanded.has(item.path)));fragment.append(button);if(item.kind==='directory'&&expanded.has(item.path))branch(item.path,depth+1);}
 if(listing.truncated){const note=document.createElement('p');note.className='tree-note';note.textContent='Mehr als 2.000 sichtbare Einträge in diesem Ordner. Einen kleineren Projektordner freigeben.';fragment.append(note);}
 if(!listing.entries.length&&path===''){const note=document.createElement('p');note.className='tree-note';note.textContent='Dieser Ordner ist noch leer oder enthält nur geschützte Dateien.';fragment.append(note);}
 }
 const focused=document.activeElement?.dataset?.path,top=$('file-tree').scrollTop;if(expanded.has(''))branch('',0);$('file-tree').replaceChildren(fragment);$('file-tree').scrollTop=top;if(focused)for(const button of $('file-tree').querySelectorAll('button'))if(button.dataset.path===focused)button.focus({preventScroll:true});
}
$('file-tree').addEventListener('click',e=>{const button=e.target.closest('[data-path]');if(!button)return;const path=button.dataset.path;if(button.dataset.kind==='file'){openFile(path);return;}selectedFolder=path;if(expanded.has(path))expanded.delete(path);else{expanded.add(path);if(!listings.has(path))loadTree(path);}renderTree();});
$('root-folder').addEventListener('click',()=>{selectedFolder='';if(expanded.has(''))expanded.delete('');else expanded.add('');renderTree();});
$('refresh-tree').addEventListener('click',()=>{treeGeneration++;listings.clear();treeErrors.clear();renderTree();for(const path of expanded)loadTree(path,treeGeneration);});
function toggleFind(show=true){if(!docs.current)return;$('find-panel').hidden=!show;if(show){$('find-text').focus();$('find-text').select();}else code.focus();}
function nextMatch(backward=false){const d=docs.current;if(!d)return;const query=$('find-text').value,match=findMatch(d.text,query,backward?code.selectionStart:code.selectionEnd,{backward,caseSensitive});$('find-result').textContent=match?'Treffer in Zeile '+position(d.text,match[0]).line:query?'Kein Treffer.':'Suchbegriff eingeben.';
 if(match){code.focus();code.setSelectionRange(...match);code.scrollTop=Math.max(0,(position(d.text,match[0]).line-4)*24);syncScroll();status();}return match;}
$('find-button').addEventListener('click',()=>toggleFind());$('close-find').addEventListener('click',()=>toggleFind(false));$('find-next').addEventListener('click',()=>nextMatch());$('find-prev').addEventListener('click',()=>nextMatch(true));$('find-text').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nextMatch(e.shiftKey);}});
$('find-case').addEventListener('click',()=>{caseSensitive=!caseSensitive;$('find-case').setAttribute('aria-pressed',String(caseSensitive));});
$('replace-one').addEventListener('click',()=>{if(!docs.current||!info?.writable)return;const selected=code.value.slice(code.selectionStart,code.selectionEnd),q=$('find-text').value;if(q&&(caseSensitive?selected===q:selected.toLocaleLowerCase()===q.toLocaleLowerCase())){insertText($('replace-text').value);nextMatch();}else nextMatch();});
$('replace-all').addEventListener('click',()=>{if(!docs.current||!info?.writable)return;const result=replaceLiteral(docs.current.text,$('find-text').value,$('replace-text').value,caseSensitive);if(result.count){insertText(result.text,0,code.value.length);$('find-result').textContent=result.count+' Treffer ersetzt · noch nicht gespeichert.';}else $('find-result').textContent='Kein Treffer.';});
async function quickSearch(){const generation=++quickGeneration;quickAbort?.abort();quickAbort=new AbortController();$('quick-note').textContent='Projekt wird durchsucht …';
 try{const data=await request('/api/editor/search?'+new URLSearchParams({q:$('quick-query').value}),null,{signal:quickAbort.signal});if(generation!==quickGeneration)return;$('quick-results').replaceChildren(...data.items.map(item=>{const b=document.createElement('button');b.className='quick-result';b.dataset.open=item.path;const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=item.name;small.textContent=item.path;b.append(strong,small);return b;}));$('quick-note').textContent=data.items.length+' Treffer'+(data.truncated?' · Auswahl begrenzt (100 Treffer / 20.000 Einträge). Suche eingrenzen oder Dateibaum nutzen.':' · Suche nach Dateinamen und Pfaden.');}
 catch(e){if(generation===quickGeneration)$('quick-note').textContent=e.message;}
}
function quickOpen(){if(!info?.enabled)return;$('quick-dialog').showModal();$('quick-query').focus();$('quick-query').select();quickSearch();}
for(const id of ['quick-button','quick-tab','welcome-open'])$(id).addEventListener('click',quickOpen);
$('quick-query').addEventListener('input',()=>{clearTimeout(quickTimer);quickGeneration++;quickAbort?.abort();quickTimer=setTimeout(quickSearch,200);});
$('quick-query').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();$('quick-results').querySelector('button')?.focus();}if(e.key==='Enter'){$('quick-results').querySelector('button')?.click();}});
$('quick-results').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){$('quick-dialog').close();openFile(b.dataset.open);}});
$('quick-results').addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();const buttons=[...$('quick-results').querySelectorAll('button')],index=buttons.indexOf(document.activeElement);buttons[Math.max(0,Math.min(buttons.length-1,index+(e.key==='ArrowDown'?1:-1)))]?.focus();});
$('quick-dialog').addEventListener('close',()=>{quickGeneration++;quickAbort?.abort();clearTimeout(quickTimer);});
function newItem(kind){if(!info?.writable)return;createKind=kind;$('create-title').textContent=kind==='file'?'Neue Datei':'Neuer Ordner';$('create-path').value=selectedFolder?selectedFolder+'/':'';$('create-error').textContent='';$('create-dialog').showModal();$('create-path').focus();}
$('new-file').addEventListener('click',()=>newItem('file'));$('new-folder').addEventListener('click',()=>newItem('directory'));
$('create-form').addEventListener('submit',async e=>{e.preventDefault();$('create-submit').disabled=true;try{const result=await request('/api/editor/create',{path:$('create-path').value,kind:createKind});$('create-dialog').close();const parent=result.path.includes('/')?result.path.slice(0,result.path.lastIndexOf('/')):'';expanded.add('');for(let path=parent;path;path=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'')expanded.add(path);for(const path of expanded)await loadTree(path);if(result.kind==='file')await openFile(result.path);else{selectedFolder=result.path;toast('Ordner angelegt.');}}catch(err){$('create-error').textContent=err.message;}finally{$('create-submit').disabled=false;}});
$('sidebar-button').addEventListener('click',()=>sidebar(document.body.dataset.sidebar!=='open'));$('close-sidebar').addEventListener('click',()=>sidebar(false));
$('help-button').addEventListener('click',()=>$('help-dialog').showModal());for(const b of document.querySelectorAll('[data-close]'))b.addEventListener('click',()=>$(b.dataset.close).close());
function resizeFont(delta){font=Math.max(11,Math.min(22,font+delta));document.documentElement.style.setProperty('--font',font+'px');syncScroll();}
$('font-smaller').addEventListener('click',()=>resizeFont(-1));$('font-larger').addEventListener('click',()=>resizeFont(1));
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Nutze den Vollbildmodus deines Browsers.');}catch{toast('Vollbild wird von diesem Browser nicht freigegeben.');}});
new ResizeObserver(()=>syncScroll()).observe($('code-viewport'));
window.addEventListener('beforeunload',e=>{if(docs.changed||[...docs.items.values()].some(d=>d.saving)){e.preventDefault();e.returnValue='';}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&document.body.dataset.sidebar==='open'&&matchMedia('(max-width:650px)').matches){sidebar(false);return;}if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!$('find-panel').hidden){toggleFind(false);return;}if(!e.metaKey&&!e.ctrlKey)return;const key=e.key.toLowerCase();if(['p','s','f','b'].includes(key)&&!e.altKey){if(document.querySelector('dialog[open]'))return;e.preventDefault();if(key==='p')quickOpen();if(key==='s')saveFile();if(key==='f')toggleFind();if(key==='b')sidebar(document.body.dataset.sidebar!=='open');}});
async function start(){if(starting)return;starting=true;$('retry-start').hidden=true;
 try{[config,info]=await Promise.all([request('/api/bootstrap'),request('/api/editor/info')]);$('workspace-label').textContent=info.label;$('tree-label').textContent=info.label;$('demo-badge').hidden=!info.demo;$('access-label').textContent=info.demo?'DEMO · Separater Testordner':info.writable?'Lesen & Schreiben freigegeben':'Schreibgeschützt';
 for(const id of ['new-file','new-folder','replace-one','replace-all'])$(id).disabled=!info.writable;
 for(const id of ['quick-button','quick-tab','welcome-open','refresh-tree'])$(id).disabled=!info.enabled;
 $('setup').hidden=info.enabled;$('welcome-open').hidden=!info.enabled;if(!info.enabled){$('welcome-note').textContent='Deine Dateigalaxie bleibt erhalten. Für Dateiinhalte braucht der Editor eine eigene Freigabe.';status();return;}
 if(info.demo)$('welcome-note').textContent='Ein separater Demo-Workspace zum Ausprobieren. Deine echten Dateien bleiben unberührt.';
 await loadTree('');const query=new URLSearchParams(location.search);
 if(query.has('atlas')){const resolved=await request('/api/editor/resolve?'+new URLSearchParams({path:query.get('atlas')}));if(resolved.available){if(resolved.kind==='file')await openFile(resolved.path);else{selectedFolder=resolved.path;await revealFolder(resolved.path);}}else toast(resolved.reason);}
 else if(query.has('file'))await openFile(query.get('file'));else if(query.has('folder')){selectedFolder=query.get('folder');await revealFolder(selectedFolder);}
 status();
 }catch(e){$('workspace-label').textContent='Verbindung prüfen';$('welcome-note').textContent=e.message;$('retry-start').hidden=false;$('save-state').textContent='Editor nicht verfügbar';}finally{starting=false;}
}
async function revealFolder(path){const pieces=path?path.split('/'):[];let current='';for(const name of pieces){current=current?current+'/'+name:name;expanded.add(current);await loadTree(current);}sidebar(true);}
$('retry-start').addEventListener('click',start);start();
