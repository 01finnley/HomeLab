// A failed module or asset must produce a recoverable startup screen.
import('./app.js').catch(()=>{
 const screen=document.getElementById('startup');
 screen.hidden=false;screen.classList.add('failed');screen.setAttribute('aria-busy','false');
 document.getElementById('app-shell').hidden=true;
 document.getElementById('startup-message').textContent='Die Oberfläche konnte nicht geladen werden.';
 const error=document.getElementById('startup-error');error.textContent='App-Dateien sind unvollständig oder der Browser ist zu alt. ZIP vollständig entpacken und einen aktuellen Browser verwenden.';error.hidden=false;
 const retry=document.getElementById('startup-retry');retry.hidden=false;retry.addEventListener('click',()=>location.reload());
});
