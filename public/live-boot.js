import('./live.js').catch(()=>{
 const boot=document.getElementById('live-boot');boot.replaceChildren();
 const title=document.createElement('strong');title.textContent='Live-Raum nicht bereit';
 const note=document.createElement('small');note.textContent='Dateien vollständig entpacken und einen aktuellen Browser verwenden.';
 const retry=document.createElement('button');retry.textContent='Neu laden';retry.addEventListener('click',()=>location.reload());
 const back=document.createElement('a');back.textContent='Zur App';back.href='/';boot.append(title,note,retry,back);boot.hidden=false;
});
