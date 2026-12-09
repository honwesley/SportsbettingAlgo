// Sports Algo: the profile button in the header, next to the light/dark switch (name, record and P&L from the bet tracker).
const PCHIP=(()=>{
const PERSON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6z" fill="currentColor"/></svg>';
const initials=n=>String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
const money=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(Math.abs(v)<1000?2:0);
function avatar(el,name){if(!el)return;const i=initials(name);el.innerHTML=i?i:PERSON;el.classList.toggle('ini',!!i)}
function fill(){const a=document.getElementById('mprof');if(!a||typeof BT==='undefined')return;
 const P=BT.profile(),name=(P.name||'').trim(),S=BT.stats(BT.load()),done=S.wins+S.losses+S.pushes;
 avatar(document.getElementById('mpAv'),name);
 const has=loaded();a.classList.toggle('empty',!has);if(!has)a.setAttribute('aria-haspopup','dialog');else a.removeAttribute('aria-haspopup');
 document.getElementById('mpName').textContent=!has?'Load profile':name?name.split(/\s+/)[0]:'Profile';
 const pl=document.getElementById('mpPl');pl.textContent=done?(S.profit>0?'+':'')+money(S.profit):'';pl.hidden=!done;pl.className='mp-pl'+(S.profit>0?' pos':S.profit<0?' neg':'');
 const rec=!S.bets?'No bets loaded. Click to load your profile file':`${S.wins}–${S.losses}${S.pushes?'–'+S.pushes:''}${S.open?`, ${S.open} open`:''}${done?`, ${(S.profit>0?'+':'')+money(S.profit)}`:''}`;
 a.title=`${name||'Your profile'} · ${rec}`;a.setAttribute('aria-label',`${name||'Your profile'}: ${rec}`)}
// not loaded yet (no bets in this browser): the button offers to load a profile from sports-algo-bets.json
const loaded=()=>BT.load().length>0;
const kvSet=(k,v)=>new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>rej(r.error);r.onsuccess=()=>{const t=r.result.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}});
function take(o,dir){const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted);if(o.owner&&o.owner.name&&!BT.profile().name)BT.setProfile({name:o.owner.name});
 fill();window.dispatchEvent(new CustomEvent('sa-bets',{detail:{dir:dir||null}}));return o.bets.length}
let pop=null;
function popup(){if(pop)return pop;const a=document.getElementById('mprof');pop=document.createElement('div');pop.className='hpop';pop.id='hpop';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Load your profile');
 const FS=typeof window.showDirectoryPicker==='function';
 pop.innerHTML=`<b>Load your profile</b><p>Bring in your bets and results from <b>${BT.FILE}</b>.</p>
  ${FS?'<button type="button" class="btn sm" id="hpDir">Use my Sportsbetting Log folder</button>':''}<button type="button" class="btn sm" id="hpFile">Choose a profile file</button><input type="file" id="hpIn" accept=".json,application/json" hidden>
  <p class="hp-msg" id="hpMsg" aria-live="polite"></p><a href="profile.html">Open the Profile page →</a>`;
 a.parentNode.appendChild(pop);const msg=(t,bad)=>{const m=pop.querySelector('#hpMsg');m.textContent=t;m.classList.toggle('bad',!!bad)};
 const done=n=>{msg(n?`Loaded ${n} bet${n===1?'':'s'}.`:'That file has no bets yet.');setTimeout(()=>show(false),1400)};
 pop.querySelector('#hpFile').addEventListener('click',()=>pop.querySelector('#hpIn').click());
 pop.querySelector('#hpIn').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;try{done(take(BT.fromFile(await f.text())))}catch(x){msg(x.message||"That isn't a Sports Algo profile file.",true)}});
 if(FS)pop.querySelector('#hpDir').addEventListener('click',async()=>{try{const dir=await window.showDirectoryPicker({id:'sportsbetting-log',mode:'readwrite',startIn:'documents'});await kvSet('logDir',dir).catch(()=>{});
   let t='';try{t=await(await(await dir.getFileHandle(BT.FILE)).getFile()).text()}catch(x){}
   if(!t.trim()){window.dispatchEvent(new CustomEvent('sa-bets',{detail:{dir}}));msg(`No ${BT.FILE} in ${dir.name} yet, so it starts there with your next bet.`);return}
   done(take(BT.fromFile(t),dir))}catch(x){if(!(x&&x.name==='AbortError'))msg(x.message||'Could not use that folder.',true)}});
 document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('#mprof'))show(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){show(false);a.focus()}});
 return pop}
function show(o){const p=popup();p.hidden=!o;document.getElementById('mprof').setAttribute('aria-expanded',o)}
document.addEventListener('click',e=>{const a=e.target.closest('#mprof');if(!a||loaded())return;e.preventDefault();show(popup().hidden)});
fill();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fill()});
window.addEventListener('storage',e=>{if(e.key===BT.KEY||e.key===BT.PKEY)fill()});
window.addEventListener('sa-bets',fill);
return{fill,avatar,initials,show}})();
