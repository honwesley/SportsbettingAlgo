// Sports Algo: the profile button in the header, next to the light/dark switch (name, record and P&L from the bet tracker).
// every page: the header's height as --hh, so sticky section headers sit right under it
{const top=document.getElementById('top');if(top&&'ResizeObserver'in window){const f=()=>document.documentElement.style.setProperty('--hh',top.getBoundingClientRect().height+'px');new ResizeObserver(f).observe(top,{box:'border-box'});addEventListener('resize',f);f()}}
const PCHIP=(()=>{
const PERSON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6z" fill="currentColor"/></svg>';
const initials=n=>String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
const money=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(Math.abs(v)<1000?2:0);
// your photo (img/avatar.jpg); if it can't load, your initials
const PHOTO='img/avatar.jpg';
function avatar(el,name){if(!el)return;const i=initials(name),fb=i?i:PERSON;el.innerHTML=`<img class="av-img" src="${PHOTO}" alt="" onerror="this.parentNode.classList.remove('photo');this.replaceWith(document.createRange().createContextualFragment(this.dataset.fb))" data-fb="${String(fb).replace(/"/g,'&quot;')}">`;el.classList.add('photo');el.classList.toggle('ini',!!i)}
function fill(){const a=document.getElementById('mprof');if(!a||typeof BT==='undefined')return;
 const P=BT.profile(),name=(P.name||'').trim(),S=BT.stats(BT.load()),done=S.wins+S.losses+S.pushes;
 avatar(document.getElementById('mpAv'),name);
 const has=loaded();a.classList.toggle('empty',!has);if(!has)a.setAttribute('aria-haspopup','dialog');else a.removeAttribute('aria-haspopup');
 document.getElementById('mpName').textContent=!has?'Load profile':name||'Profile';
 const pl=document.getElementById('mpPl');pl.textContent=done?(S.profit>0?'+':'')+money(S.profit):'';pl.hidden=!done;pl.className='mp-pl'+(S.profit>0?' pos':S.profit<0?' neg':'');
 const rec=!S.bets?'No bets loaded. Click to load your profile file':`${S.wins}–${S.losses}${S.pushes?'–'+S.pushes:''}${S.open?`, ${S.open} open`:''}${done?`, ${(S.profit>0?'+':'')+money(S.profit)}`:''}`;
 a.title=`${name||'Your profile'} · ${rec}`;a.setAttribute('aria-label',`${name||'Your profile'}: ${rec}`)}
// ---------- your bet file (sports-algo-bets.json): pick it once, then it loads and saves by itself ----------
const loaded=()=>BT.load().length>0;
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>rej(r.error);r.onsuccess=()=>res(r.result)});
const kvSet=(k,v)=>idb().then(d=>new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}));
const kvGet=k=>idb().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
const PICK=typeof window.showOpenFilePicker==='function'&&!BT.FRAMED;
// the file this browser remembers: the file itself (picked), or a folder holding it (older way)
async function remembered(){try{const h=await kvGet('betFile');if(h)return{kind:'file',h}}catch(e){}try{const d=await kvGet('logDir');if(d)return{kind:'dir',h:d}}catch(e){}return null}
const fileOf=r=>r.kind==='file'?r.h:r.h.getFileHandle(BT.FILE,{create:true});
const fileLabel=r=>r.kind==='file'?r.h.name:`${BT.FILE} in ${r.h.name}`;
function take(o,detail){const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted);if(o.owner&&o.owner.name&&!BT.profile().name)BT.setProfile({name:o.owner.name});
 fill();window.dispatchEvent(new CustomEvent('sa-bets',{detail:detail||{}}));return o.bets.length}
// read the file into this browser and write the combined record back
async function syncFile(fh){const t=await(await fh.getFile()).text();const o=t.trim()?BT.fromFile(t):null;if(o){const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted);if(o.owner&&o.owner.name&&!BT.profile().name)BT.setProfile({name:o.owner.name})}
 try{const w=await fh.createWritable();await w.write(JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n');await w.close();return{n:o?o.bets.length:0,saved:true}}catch(e){return{n:o?o.bets.length:0,saved:false}}}
const ready=r=>{fill();window.dispatchEvent(new CustomEvent('sa-bets',{detail:{[r.kind]:r.h}}))};
// pick the file (Chrome, Edge): remembered, read, and allowed to save
async function pickFile(){const[h]=await window.showOpenFilePicker({id:'sportsbetting-log',startIn:'documents',types:[{description:'Sports Algo bet file',accept:{'application/json':['.json']}}]});
 let p='prompt';try{p=await h.requestPermission({mode:'readwrite'})}catch(e){}await kvSet('betFile',h).catch(()=>{});return{h,write:p==='granted'}}
// the welcome card: once per tab, unless the file is already connected
let dlg=null;
function ask(){if(BT.FRAMED)return;try{sessionStorage.setItem('sa-asked','1')}catch(e){}
 if(!dlg){dlg=document.createElement('dialog');dlg.className='tkt sa-ask';dlg.setAttribute('aria-labelledby','saAskT');document.body.appendChild(dlg)}
 remembered().then(r=>{const name=(BT.profile().name||'').split(/\s+/)[0];
  dlg.innerHTML=`<form method="dialog"><p class="tkt-k">${name?`Welcome back, ${esc(name)}`:'Welcome back'}</p><h3 id="saAskT">Load your profile</h3>
  <p class="sa-ask-p">${r?`Pick up where you left off: reconnect <b>${esc(fileLabel(r))}</b>. Your bets load from it, and every bet you log saves back into it by itself.`:`Choose <b>${BT.FILE}</b> (in Documents/SportbettingAlgo/Logs). Your bets load from it, and every bet you log saves back into it by itself.`}${PICK?'':` ${esc(BT.browserName)} can only read the file; saves download a new copy. Chrome saves straight into it.`}</p>
  <div class="sa-ask-a">${r&&PICK?`<button type="button" class="btn tkt-go" data-a="re">Reconnect</button><button type="button" class="btn" data-a="pick">Choose a different file</button>`:`<button type="button" class="btn tkt-go" data-a="pick">Choose my bet file</button>`}<button type="button" class="btn" data-a="no">Not now</button></div>
  <p class="sa-ask-m" aria-live="polite"></p><input type="file" accept=".json,application/json" hidden></form>`;
  const msg=(t,bad)=>{const m=dlg.querySelector('.sa-ask-m');m.textContent=t;m.classList.toggle('bad',!!bad)};
  const done=(n,saved)=>{msg(`Loaded ${n} bet${n===1?'':'s'}.${saved?' New bets save into the file automatically.':''}`);setTimeout(()=>{if(dlg.open)dlg.close()},1300)};
  const fail=x=>msg(x&&x.name==='NotFoundError'?"That file isn't where it was (moved or renamed). Press Choose a different file and pick it in Documents/SportbettingAlgo/Logs.":x instanceof SyntaxError?"That file isn't valid JSON.":x&&x.name==='AbortError'?'':x&&x.message||"Couldn't open that file.",true);
  dlg.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',async()=>{const a=b.dataset.a;
   if(a==='no'){dlg.close();return}
   try{if(a==='re'){const p=await r.h.requestPermission({mode:'readwrite'});if(p!=='granted'){msg('Saving to the file needs your OK. Press Reconnect and choose Allow.',true);return}
     const x=await syncFile(await fileOf(r));ready(r);done(x.n,x.saved);return}
    if(!PICK){dlg.querySelector('input[type=file]').click();return}
    const f=await pickFile(),x=await syncFile(f.h);ready({kind:'file',h:f.h});done(x.n,x.saved&&f.write);
    if(!f.write)msg(`Loaded ${x.n} bet${x.n===1?'':'s'}. Chrome didn't allow saving yet: press Reconnect in the Bets tab and choose Allow.`,true)}catch(x){fail(x)}}));
  dlg.querySelector('input[type=file]').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;try{done(take(BT.fromFile(await f.text())),false)}catch(x){fail(x)}});
  if(!dlg.open)dlg.showModal()})}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// on load: already connected → just sync; otherwise ask once per tab
async function boot(){if(BT.FRAMED)return;const r=await remembered();
 if(r){try{if(await r.h.queryPermission({mode:'readwrite'})==='granted'){await syncFile(await fileOf(r));ready(r);return}}catch(e){}}
 let asked=false;try{asked=!!sessionStorage.getItem('sa-asked')}catch(e){}if(!asked)ask()}
// pages without their own file sync (home) save settled games into the file too
async function autosave(){if(document.getElementById('bfSave'))return;const r=await remembered();if(!r)return;
 try{if(await r.h.queryPermission({mode:'readwrite'})!=='granted')return;const w=await(await fileOf(r)).createWritable();await w.write(JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n');await w.close()}catch(e){}}
let asT=null;window.addEventListener('sa-bets',e=>{if(e.detail&&(e.detail.file||e.detail.dir))return;clearTimeout(asT);asT=setTimeout(autosave,600)});
document.addEventListener('click',e=>{const a=e.target.closest('#mprof');if(!a||loaded())return;e.preventDefault();ask()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,0);
// a yellow outline on any day picker that's showing today
const todayKey=()=>ptKey(Date.now());
const markToday=()=>{const t=todayKey();document.querySelectorAll('input[type=date]').forEach(i=>i.classList.toggle('is-today',i.value===t))};
document.addEventListener('input',markToday);document.addEventListener('click',()=>setTimeout(markToday,0));setInterval(markToday,500);setTimeout(markToday,0);
fill();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fill()});
window.addEventListener('storage',e=>{if(e.key===BT.KEY||e.key===BT.PKEY)fill()});
window.addEventListener('sa-bets',fill);
return{fill,avatar,initials,ask,remembered,fileOf,fileLabel,pickFile,syncFile}})();
