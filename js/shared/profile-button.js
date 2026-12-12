// Sports Algo: the profile button in the header, next to the light/dark switch (name, record and P&L from the bet tracker).
// every page: the header's height as --hh, so sticky section headers sit right under it
{const top=document.getElementById('top');if(top&&'ResizeObserver'in window){const f=()=>document.documentElement.style.setProperty('--hh',top.getBoundingClientRect().height+'px');new ResizeObserver(f).observe(top,{box:'border-box'});addEventListener('resize',f);f()}}
const PCHIP=(()=>{
const PERSON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6z" fill="currentColor"/></svg>';
const initials=n=>String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
const money=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(Math.abs(v)<1000?2:0);
// your photo (img/avatar.jpg); if it can't load, your initials
const PHOTO='img/avatar.jpg';
function avatar(el,name){if(!el)return;const i=initials(name),fb=i?i:PERSON;if(typeof BT!=='undefined'&&BT.OWNER&&String(name||'').trim()!==BT.OWNER){el.classList.remove('photo');el.classList.toggle('ini',!!i);el.innerHTML=fb;return}el.innerHTML=`<img class="av-img" src="${PHOTO}" alt="" onerror="this.parentNode.classList.remove('photo');this.replaceWith(document.createRange().createContextualFragment(this.dataset.fb))" data-fb="${String(fb).replace(/"/g,'&quot;')}">`;el.classList.add('photo');el.classList.toggle('ini',!!i)}
function fill(){const a=document.getElementById('mprof');if(!a||typeof BT==='undefined')return;
 const P=BT.profile(),name=(P.name||'').trim(),S=BT.stats(BT.load()),done=S.wins+S.losses+S.pushes;
 avatar(document.getElementById('mpAv'),name);
 const has=loaded()||(loggedIn()&&!!BT.profile().id);a.classList.toggle('empty',!has);if(!has)a.setAttribute('aria-haspopup','dialog');else a.removeAttribute('aria-haspopup');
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
// ---------- logging in: your bet file is your passkey ----------
// Each visit (a new browser session; a reload doesn't count) starts with a log-in card. Everyone keeps their own
// sports-algo-bets.json: opening it logs you in as its owner. The same person's file is combined with what this
// browser already has; someone else's replaces it. No file yet: create one (it downloads, or in Chrome and Edge
// saves where you choose). This tells the site whose bets these are; it isn't security, so anyone with the file is "you".
const SKEY='sa-login',LKEY='sa-last';
const loggedIn=()=>{try{return !!sessionStorage.getItem(SKEY)}catch(e){return true}};
const newId=()=>(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const nrmN=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const sameUser=(a,b)=>!!(a&&b)&&(a.id&&b.id?a.id===b.id:nrmN(a.name)===nrmN(b.name));
const last=()=>{try{return JSON.parse(localStorage.getItem(LKEY)||'null')||null}catch(e){return null}};
const kvDel=k=>idb().then(d=>new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}));
// log in with a file's content (o from BT.fromFile); h is its handle when the browser can save into it
function login(o,h){const me=BT.profile(),who=o.owner&&o.owner.name?{name:o.owner.name,id:o.owner.id||''}:{name:me.name,id:me.id||''};
 const had=BT.load().length>0||BT.loadDel().length>0,same=!had||sameUser(me,who);
 if(same){const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted)}
 else{BT.save(o.bets);BT.saveDel(o.deleted);try{localStorage.removeItem(BT.PKEY)}catch(e){}}
 const P=BT.setProfile({name:who.name||me.name,id:who.id||(same&&me.id)||newId()});
 try{sessionStorage.setItem(SKEY,P.id);sessionStorage.setItem('sa-asked','1');localStorage.setItem(LKEY,JSON.stringify({name:P.name,file:h&&h.name||BT.FILE}))}catch(e){}
 return{n:o.bets.length,switched:!same,name:P.name}}
const writeTo=async h=>{const w=await h.createWritable();await w.write(JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n');await w.close()};
// a file with no owner id gets one written back (so it stays your passkey), and the browser remembers the file
async function loginFile(h,write){const o=BT.fromFile(await(await h.getFile()).text());const r=login(o,h);await kvSet('betFile',h).catch(()=>{});await kvDel('logDir').catch(()=>{});
 let saved=false;if(write){try{await writeTo(h);saved=true}catch(e){}}return Object.assign(r,{saved})}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
// a new person: an empty bet file with their name and a fresh id
async function create(name){name=String(name||'').trim().slice(0,40);if(!name)throw new Error('Type your name first.');
 const id=newId();BT.save([]);BT.saveDel([]);try{localStorage.removeItem(BT.PKEY)}catch(e){}BT.setProfile({name,id});
 const text=JSON.stringify(BT.toFile([],[],{name,id}),null,2)+'\n';let h=null;
 if(typeof window.showSaveFilePicker==='function'&&!BT.FRAMED){h=await window.showSaveFilePicker({id:'sportsbetting-log',startIn:'documents',suggestedName:BT.FILE,types:[{description:'Sports Algo bet file',accept:{'application/json':['.json']}}]});
  const w=await h.createWritable();await w.write(text);await w.close();await kvSet('betFile',h).catch(()=>{});await kvDel('logDir').catch(()=>{})}
 else{download(BT.FILE,text);await kvDel('betFile').catch(()=>{});await kvDel('logDir').catch(()=>{})}
 try{sessionStorage.setItem(SKEY,id);sessionStorage.setItem('sa-asked','1');localStorage.setItem(LKEY,JSON.stringify({name,file:h?h.name:BT.FILE}))}catch(e){}
 return{name,saved:!!h}}
// log out: save into the file if this browser can, then forget this person's bets, name and file here
async function logout(){try{const r=await remembered();if(r&&await r.h.queryPermission({mode:'readwrite'})==='granted')await writeTo(await fileOf(r))}catch(e){}
 BT.save([]);BT.saveDel([]);try{localStorage.removeItem(BT.PKEY);localStorage.removeItem(LKEY);sessionStorage.removeItem(SKEY);sessionStorage.removeItem('sa-asked')}catch(e){}
 await kvDel('betFile').catch(()=>{});await kvDel('logDir').catch(()=>{});location.reload()}
// the log-in card. forced: the start of a visit (it can't be dismissed); otherwise from the profile button
let dlg=null;
function ask(forced){if(BT.FRAMED)return;forced=forced===true;
 if(!dlg){dlg=document.createElement('dialog');dlg.className='tkt sa-ask sa-login';dlg.setAttribute('aria-labelledby','saAskT');document.body.appendChild(dlg);
  dlg.addEventListener('cancel',e=>{if(dlg.dataset.forced==='1')e.preventDefault()})}
 dlg.dataset.forced=forced?'1':'';
 remembered().then(r=>{const L=last(),nm=L&&L.name||'',first=nm.split(/\s+/)[0];
  dlg.innerHTML=`<form method="dialog"><p class="tkt-k">${first?`Welcome back, ${esc(first)}`:'Sports Algo'}</p><h3 id="saAskT">Log in with your passkey</h3>
  <p class="sa-ask-p">Your passkey is your own bet file, <b>${BT.FILE}</b> (yours is in Documents/SportbettingAlgo/Logs). Open it and your bets and name load; every bet you log saves back into it. Each person has their own file.</p>
  <div class="sa-ask-a sa-login-a">${r&&PICK?`<button type="button" class="btn tkt-go" data-a="re">Continue${nm?` as ${esc(nm)}`:''}<small>${esc(fileLabel(r))}</small></button>`:''}
   <button type="button" class="btn${r&&PICK?'':' tkt-go'}" data-a="pick">Open my passkey file…</button>
   <button type="button" class="btn" data-a="new">I don't have one: create a new passkey</button>
   ${forced?'':'<button type="button" class="btn" data-a="no">Not now</button>'}</div>
  <div class="sa-new" hidden><label for="saNewName">Your name</label><div class="sa-new-r"><input id="saNewName" maxlength="40" autocomplete="name" placeholder="First and last name"><button type="button" class="btn tkt-go" data-a="make">Create and save my file</button></div>
   <p class="cap">${typeof window.showSaveFilePicker==='function'?'Choose where to save it (Documents/SportbettingAlgo/Logs works). ':`It downloads as ${BT.FILE}; move it somewhere safe. `}Keep it: it's how you log in next time. This browser's current bets stay in their own file.</p></div>
  <p class="sa-ask-m" aria-live="polite"></p><p class="cap sa-note">This only tells the site whose bets these are. It isn't a password: anyone with your file can open your bets.</p><input type="file" accept=".json,application/json" hidden></form>`;
  const msg=(t,bad)=>{const m=dlg.querySelector('.sa-ask-m');m.textContent=t;m.classList.toggle('bad',!!bad)};
  const fin=t=>{msg(t);setTimeout(()=>location.reload(),900)};
  const said=x=>`Logged in as ${x.name}. ${x.n} bet${x.n===1?'':'s'} loaded.`;
  const fail=x=>msg(x&&x.name==='NotFoundError'?"That file isn't where it was (moved or renamed). Press Open my passkey file and pick it.":x instanceof SyntaxError?"That file isn't valid JSON.":x&&x.name==='AbortError'?'':x&&x.message==='Not a Sports Algo bet file'?"That isn't a Sports Algo bet file.":x&&x.message||"Couldn't open that file.",true);
  dlg.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',async()=>{const a=b.dataset.a;
   if(a==='no'){dlg.close();return}
   if(a==='new'){const n=dlg.querySelector('.sa-new');n.hidden=false;const i=n.querySelector('input');i.focus();return}
   try{if(a==='make'){const x=await create(dlg.querySelector('#saNewName').value);fin(`Welcome, ${x.name}. ${x.saved?'Your passkey is saved':'Your passkey downloaded'}; new bets save into it.`);return}
    if(a==='re'){const p=await r.h.requestPermission({mode:'readwrite'});if(p!=='granted'){msg('Opening the file needs your OK. Press Continue and choose Allow, or open the file instead.',true);return}
     const x=await loginFile(await fileOf(r),true);fin(said(x));return}
    if(!PICK){dlg.querySelector('input[type=file]').click();return}
    const f=await pickFile(),x=await loginFile(f.h,f.write);fin(said(x)+(f.write?'':' Chrome didn\'t allow saving yet: press Reconnect in the Bets tab later.'))}catch(x){fail(x)}}));
  dlg.querySelector('#saNewName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();dlg.querySelector('[data-a=make]').click()}});
  dlg.querySelector('input[type=file]').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
   try{const x=login(BT.fromFile(await f.text()),null);await kvDel('betFile').catch(()=>{});fin(said(x))}catch(x){fail(x)}});
  if(!dlg.open)dlg.showModal()})}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// on load: not logged in this visit → the log-in card; logged in and the file is connected → sync it
async function boot(){if(BT.FRAMED)return;if(!loggedIn()){ask(true);return}const r=await remembered();
 if(r){try{if(await r.h.queryPermission({mode:'readwrite'})==='granted'){await syncFile(await fileOf(r));ready(r);return}}catch(e){}}}
// pages without their own file sync (home) save settled games into the file too
async function autosave(){if(document.getElementById('bfSave'))return;const r=await remembered();if(!r)return;
 try{if(await r.h.queryPermission({mode:'readwrite'})!=='granted')return;const w=await(await fileOf(r)).createWritable();await w.write(JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n');await w.close()}catch(e){}}
let asT=null;window.addEventListener('sa-bets',e=>{if(e.detail&&(e.detail.file||e.detail.dir))return;clearTimeout(asT);asT=setTimeout(autosave,600)});
document.addEventListener('click',e=>{const a=e.target.closest('#mprof');if(!a||loaded()||loggedIn()&&BT.profile().id)return;e.preventDefault();ask()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,0);
// a yellow outline on any day picker that's showing today
const todayKey=()=>ptKey(Date.now());
const markToday=()=>{const t=todayKey();document.querySelectorAll('input[type=date]').forEach(i=>i.classList.toggle('is-today',i.value===t))};
document.addEventListener('input',markToday);document.addEventListener('click',()=>setTimeout(markToday,0));setInterval(markToday,500);setTimeout(markToday,0);
fill();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fill()});
window.addEventListener('storage',e=>{if(e.key===BT.KEY||e.key===BT.PKEY)fill()});
window.addEventListener('sa-bets',fill);
return{fill,avatar,initials,ask,login,logout,loggedIn,remembered,fileOf,fileLabel,pickFile,syncFile}})();
