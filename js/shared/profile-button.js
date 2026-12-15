// Sports Algo: the profile button in the header, next to the light/dark switch (name, record and P&L from the bet tracker).
// every page: the header's height as --hh, so sticky section headers sit right under it
{const top=document.getElementById('top');if(top&&'ResizeObserver'in window){const f=()=>document.documentElement.style.setProperty('--hh',top.getBoundingClientRect().height+'px');new ResizeObserver(f).observe(top,{box:'border-box'});addEventListener('resize',f);f()}}
const PCHIP=(()=>{
// the home page, wherever this page is (guides/ sit one folder down): where you land after logging in
const HOME=(()=>{try{return new URL('../../index.html',document.currentScript.src).href}catch(e){return 'index.html'}})();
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
// ---------- your profile folder (Logs): every part of your profile in its own file (bets.js FOLDER) ----------
// The rest of the site reads and writes "the file" with getFile().text() and createWritable(); a folder answers the
// same way: reading joins its files into one bet file, writing splits one into its files (only the ones that changed).
const DIRP=typeof window.showDirectoryPicker==='function'&&!BT.FRAMED;
const PF=(()=>{const seen=new WeakMap(); // folder → {file name: the text last read or written}
 const rd=async(dir,n,S)=>{try{const t=await(await(await dir.getFileHandle(n)).getFile()).text();S[n]=t;return t.trim()?JSON.parse(t):undefined}catch(e){if(e&&(e.name==='NotFoundError'||e.name==='TypeMismatchError'))return undefined;throw e}};
 // which kind of profile a folder holds: 'folder' (account.json), 'file' (only an older sports-algo-bets.json) or null
 async function kind(dir){for(const[n,k]of[[BT.FOLDER.account,'folder'],[BT.FILE,'file']]){try{await dir.getFileHandle(n);return k}catch(e){}}return null}
 async function text(dir){const S=seen.get(dir)||{};seen.set(dir,S);const F={};
  for(const n of Object.values(BT.FOLDER))F[n]=await rd(dir,n,S);
  const o=BT.fromFolder(F);if(o){if(!o.premiumCodeHash){try{const bf=JSON.parse(await(await(await dir.getFileHandle(BT.FILE)).getFile()).text());Object.assign(o,BT.premOf(bf))}catch(e){}}return JSON.stringify(o)}
  try{return await(await(await dir.getFileHandle(BT.FILE)).getFile()).text()}catch(e){return ''}}
 // nothing is written for someone who isn't logged in this visit (their teams and settings are put away)
 async function write(dir,t){if(!loggedIn()||!t.trim())return;const S=seen.get(dir)||{};seen.set(dir,S);const F=BT.toFolder(JSON.parse(t));
  for(const[n,v]of Object.entries(F)){const x=JSON.stringify(v,null,2)+'\n';if(S[n]===x)continue;const w=await(await dir.getFileHandle(n,{create:true})).createWritable();await w.write(x);await w.close();S[n]=x}}
 const handle=dir=>({kind:'folder',name:dir.name,dir,getFile:async()=>({text:()=>text(dir)}),createWritable:async()=>{let buf='';return{write:async t=>{buf+=t},close:()=>write(dir,buf)}},
  queryPermission:o=>dir.queryPermission(o),requestPermission:o=>dir.requestPermission(o)});
 // the folder you picked, or the Logs folder inside it (picking SportbettingAlgo itself works too)
 async function logsOf(dir){if(await kind(dir))return dir;try{const l=await dir.getDirectoryHandle('Logs');if(await kind(l))return l}catch(e){}return dir}
 // where a new profile goes: the folder if it's a Logs folder, else its Logs folder (made if need be);
 // picking Documents makes Documents/SportbettingAlgo/Logs
 async function home(dir){if(/^logs$/i.test(dir.name))return dir;try{return await dir.getDirectoryHandle('Logs')}catch(e){}
  const base=/sport/i.test(dir.name)?dir:await dir.getDirectoryHandle('SportbettingAlgo',{create:true});return base.getDirectoryHandle('Logs',{create:true})}
 return{handle,text,write,kind,logsOf,home}})();
const fileOf=r=>r.kind==='file'?r.h:PF.handle(r.h);
const fileLabel=r=>r.kind==='file'?r.h.name:`your ${r.h.name} folder`;
const premTake=o=>{if(!o)return;if(o.premiumCodeHash)BT.setProfile({premiumCodeHash:o.premiumCodeHash,premiumName:o.premiumName||(o.owner&&o.owner.name)||''});if(window.Premium)Premium.autoUnlockFromBets(o)}; // loading a profile JSON grants at least Silver
function take(o,detail){premTake(o);const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted);if(o.owner&&o.owner.name&&!BT.profile().name)BT.setProfile({name:o.owner.name});
 fill();window.dispatchEvent(new CustomEvent('sa-bets',{detail:detail||{}}));return o.bets.length}
// read the file into this browser and write the combined record back
async function syncFile(fh){const t=await(await fh.getFile()).text();const o=t.trim()?BT.fromFile(t):null;if(o){premTake(o);const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted);if(o.owner&&o.owner.name&&!BT.profile().name)BT.setProfile({name:o.owner.name});
  // keep the file's password (a login from before passwords, or set in another browser)
  if(o.owner&&o.owner.pass&&sameUser(BT.profile(),o.owner)&&(!BT.profile().pass||BT.profile().pass.sha256!==o.owner.pass.sha256))BT.setProfile({pass:o.owner.pass})}
 try{const w=await fh.createWritable();await w.write(JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n');await w.close();return{n:o?o.bets.length:0,saved:true}}catch(e){return{n:o?o.bets.length:0,saved:false}}}
const ready=r=>{fill();window.dispatchEvent(new CustomEvent('sa-bets',{detail:{[r.kind]:r.h}}))};
// pick the file (Chrome, Edge): remembered, read, and allowed to save
async function pickFile(){if(DIRP){const d=await PF.logsOf(await window.showDirectoryPicker({id:'sportsbetting-logs',mode:'readwrite',startIn:'documents'}));
  let p='prompt';try{p=await d.queryPermission({mode:'readwrite'})}catch(e){}await kvSet('logDir',d).catch(()=>{});await kvDel('betFile').catch(()=>{});return{h:PF.handle(d),dir:d,write:p==='granted'}}
 const[h]=await window.showOpenFilePicker({id:'sportsbetting-log',startIn:'documents',types:[{description:'Sports Algo bet file',accept:{'application/json':['.json']}}]});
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
// ---------- the password: kept in the file as a salted SHA-256 (owner.pass), so the file never shows it ----------
// It keeps people out of each other's bets on a shared computer. It isn't real security: the check runs in the browser.
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hashPw(pw,salt){const t=salt+':'+pw;
 if(window.crypto&&crypto.subtle)return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
 let h=2166136261;for(const c of t){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}return 'fnv-'+h.toString(16)}
async function makePass(pw){const salt=newId().replace(/-/g,'').slice(0,16);return{salt,sha256:await hashPw(pw,salt)}}
const checkPass=async(p,pw)=>!!(p&&p.salt)&&await hashPw(pw,p.salt)===p.sha256;
const PWMIN=4;
// log in with a file's content (o from BT.fromFile); h is its handle when the browser can save into it.
// pass: the password block (the file's, or a new one). The file's "user" block (My Teams, follows, settings) comes in too.
function login(o,h,pass){const me=BT.profile(),who=o.owner&&o.owner.name?{name:o.owner.name,id:o.owner.id||''}:{name:me.name,id:me.id||''};
 const had=BT.load().length>0||BT.loadDel().length>0,same=!had||sameUser(me,who);
 if(same){const M=BT.merge(BT.load(),BT.loadDel(),o.bets,o.deleted);BT.save(M.bets);BT.saveDel(M.deleted)}
 else{BT.save(o.bets);BT.saveDel(o.deleted);try{localStorage.removeItem(BT.PKEY)}catch(e){}}
 // your teams and settings: from the file, else (an older file) what this browser put away for you at the log-in card
 BT.applyPrefs(o.user||BT.stashFor(who),!same);BT.dropStash();
 const P=BT.setProfile({name:who.name||me.name,id:who.id||(same&&me.id)||newId(),pass:pass||(o.owner&&o.owner.pass)||null,...(o.owner&&o.owner.bank?{bank:o.owner.bank}:{}),premiumCodeHash:o.premiumCodeHash||(same?me.premiumCodeHash:null)||null,premiumName:o.premiumName||(same?me.premiumName:'')||''});if(!same)try{localStorage.removeItem('sa-premium')}catch(e){} if(window.Premium)Premium.autoUnlockFromBets(o); // profile JSON loaded: at least Silver, file hash can raise (Wesley=mod)
 try{sessionStorage.setItem(SKEY,P.id);sessionStorage.setItem('sa-asked','1');localStorage.setItem(LKEY,JSON.stringify({name:P.name,file:h&&h.name||BT.FILE}))}catch(e){}
 return{n:o.bets.length,switched:!same,name:P.name}}
const fileText=()=>JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n';
const writeTo=async h=>{const w=await h.createWritable();await w.write(fileText());await w.close()};
const readH=async h=>BT.fromFile(await(await h.getFile()).text());
// after the password: log in, remember the file, and save back into it (a new password, an id, your settings)
async function finish(o,h,write,pass){const r=login(o,h,pass);
 if(h&&h.dir){await kvSet('logDir',h.dir).catch(()=>{});await kvDel('betFile').catch(()=>{})}
 else if(h){await kvSet('betFile',h).catch(()=>{});await kvDel('logDir').catch(()=>{})}else await kvDel('betFile').catch(()=>{});
 let saved=false;if(h&&write){try{await writeTo(h);saved=true}catch(e){}}
 // a browser that can't save into the file: a new password goes out as a fresh download to replace the old file
 let dl=false;if(!saved&&pass&&!(o.owner&&o.owner.pass)){download(BT.FILE,fileText());dl=true}
 return Object.assign(r,{saved,dl})}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
// a new person: an empty bet file with their name, a fresh id and their password
async function create(name,pw,pw2,dir){name=String(name||'').trim().slice(0,25);if(!name)throw new Error('Type your name first.');
 if(String(pw||'').length<PWMIN)throw new Error(`Choose a password (at least ${PWMIN} characters).`);if(pw!==pw2)throw new Error("The two passwords don't match.");
 const id=newId(),pass=await makePass(pw);let h=null;
 // Chrome and Edge: a profile folder. Pick where it goes (Documents makes Documents/SportbettingAlgo/Logs) and every file is written there
 if(DIRP){const logs=await PF.home(dir||await window.showDirectoryPicker({id:'sportsbetting-logs',mode:'readwrite',startIn:'documents'}));
  if(await PF.kind(logs))throw new Error(`There's already a profile in that ${logs.name} folder. Press Open my Logs folder and log in with it.`);
  BT.save([]);BT.saveDel([]);try{localStorage.removeItem(BT.PKEY)}catch(e){}BT.applyPrefs(null,true);BT.dropStash();BT.setProfile({name,id,pass});
  try{sessionStorage.setItem(SKEY,id);sessionStorage.setItem('sa-asked','1');localStorage.setItem(LKEY,JSON.stringify({name,file:logs.name}))}catch(e){}
  const o=BT.toFile([],[],{name,id,pass});o.user=o.user||{};await PF.write(logs,JSON.stringify(o)); // every file, even the empty onesawait kvSet('logDir',logs).catch(()=>{});await kvDel('betFile').catch(()=>{});
  if(window.Premium)Premium.grantProfileTier({owner:{name}});return{name,saved:true,folder:logs.name}}
 const text=()=>JSON.stringify(BT.toFile([],[],{name,id,pass}),null,2)+'\n';
 if(typeof window.showSaveFilePicker==='function'&&!BT.FRAMED)h=await window.showSaveFilePicker({id:'sportsbetting-log',startIn:'documents',suggestedName:BT.FILE,types:[{description:'Sports Algo bet file',accept:{'application/json':['.json']}}]});
 BT.save([]);BT.saveDel([]);try{localStorage.removeItem(BT.PKEY)}catch(e){}BT.applyPrefs(null,true);BT.dropStash();BT.setProfile({name,id,pass});
 if(h){const w=await h.createWritable();await w.write(text());await w.close();await kvSet('betFile',h).catch(()=>{});await kvDel('logDir').catch(()=>{})}
 else{download(BT.FILE,text());await kvDel('betFile').catch(()=>{});await kvDel('logDir').catch(()=>{})}
 try{sessionStorage.setItem(SKEY,id);sessionStorage.setItem('sa-asked','1');localStorage.setItem(LKEY,JSON.stringify({name,file:h?h.name:BT.FILE}))}catch(e){}
 if(window.Premium)Premium.grantProfileTier({owner:{name}});return{name,saved:!!h}}
// log out: save into the file if this browser can, then forget this person's bets, name, teams and file here
async function logout(){try{const r=await remembered();if(r&&await r.h.queryPermission({mode:'readwrite'})==='granted')await writeTo(await fileOf(r))}catch(e){}
 BT.save([]);BT.saveDel([]);BT.applyPrefs(null,true);BT.dropStash();try{localStorage.removeItem(BT.PKEY);localStorage.removeItem('sa-premium');localStorage.removeItem(LKEY);sessionStorage.removeItem(SKEY);sessionStorage.removeItem('sa-asked')}catch(e){}
 await kvDel('betFile').catch(()=>{});await kvDel('logDir').catch(()=>{});location.reload()}
// the profile card: 1) pick your profile JSON/passkey file, 2) type its password (or set one).
// Optional: everyone is Bronze with no file; loading a profile JSON grants Silver. Always dismissible.
let dlg=null;
const NOTE='<p class="cap sa-note">Your password is kept in your passkey file, scrambled. It keeps people sharing this computer out of each other\'s bets, but it isn\'t real security.</p>';
function ask(forced,mode){ // mode: 'upload' (passkey JSON) | 'create' (new account), from the Bronze->Silver locked popupif(BT.FRAMED)return;forced=false; // never forced: Bronze access needs no passkey
 if(!dlg){dlg=document.createElement('dialog');dlg.className='tkt sa-ask sa-login';dlg.setAttribute('aria-labelledby','saAskT');document.body.appendChild(dlg);
  dlg.addEventListener('cancel',e=>{if(dlg.dataset.forced==='1')e.preventDefault()})}
 dlg.dataset.forced=forced?'1':'';
 const msg=(t,bad)=>{const m=dlg.querySelector('.sa-ask-m');if(m){m.textContent=t;m.classList.toggle('bad',!!bad)}};
 // after login: the home page, unless this page was opened for something (a game sent to the lab, a team's page)
 const deep=()=>{try{const p=JSON.parse(localStorage.getItem('lll-pending')||'null');if(p&&Date.now()-p.at<15*60e3)return true}catch(e){}return !!location.search&&!/index\.html$|\/$/.test(location.pathname)};
 const fin=t=>{msg(t);setTimeout(()=>{if(deep())location.reload();else location.assign(HOME)},900)};
 const fail=x=>msg(x&&x.name==='NotFoundError'?"That file isn't where it was (moved or renamed). Press Open my passkey file and pick it.":x instanceof SyntaxError?"That file isn't valid JSON.":x&&x.name==='AbortError'?'':x&&x.message==='Not a Sports Algo bet file'?"That isn't a Sports Algo bet file.":x&&x.message||"Couldn't open that file.",true);
 // step 2: the password for the file you picked
 function pwStep(o,h,write){const has=!!(o.owner&&o.owner.pass),nm=o.owner&&o.owner.name||BT.profile().name||'you';
  dlg.innerHTML=`<form method="dialog"><p class="tkt-k">${esc(h&&h.name||BT.FILE)}</p><h3 id="saAskT">${has?`Password for ${esc(nm)}`:`Set a password for ${esc(nm)}`}</h3>
  <p class="sa-ask-p">${has?'Type the password for this passkey.':`This passkey doesn't have a password yet. Choose one (at least ${PWMIN} characters); you'll type it each time you open the site.`}</p>
  <input type="text" autocomplete="username" value="${esc(nm)}" hidden>
  <div class="sa-new"><label for="saPw">Password</label><div class="sa-new-r"><input id="saPw" type="password" autocomplete="${has?'current-password':'new-password'}">${has?'<button type="button" class="btn tkt-go" data-a="go">Log in</button>':''}</div>
   ${has?'':`<label for="saPw2">Type it again</label><div class="sa-new-r"><input id="saPw2" type="password" autocomplete="new-password"><button type="button" class="btn tkt-go" data-a="go">Set password and log in</button></div>`}</div>
  <p class="sa-ask-m" aria-live="polite"></p><div class="sa-ask-a"><button type="button" class="btn" data-a="back">Use a different file</button></div>${NOTE}</form>`;
  const pw=dlg.querySelector('#saPw'),pw2=dlg.querySelector('#saPw2');
  const said=x=>`Logged in as ${x.name}. ${x.n} bet${x.n===1?'':'s'} loaded.${x.dl?` Your passkey with its new password just downloaded: replace your old ${BT.FILE} with it.`:''}`;
  const go=async()=>{try{
   if(has){if(!await checkPass(o.owner.pass,pw.value)){msg('Wrong password. Try again.',true);pw.value='';pw.focus();return}fin(said(await finish(o,h,write,null)));return}
   if(pw.value.length<PWMIN){msg(`Use at least ${PWMIN} characters.`,true);pw.focus();return}
   if(pw.value!==pw2.value){msg("The two passwords don't match.",true);pw2.value='';pw2.focus();return}
   const x=await finish(o,h,write,await makePass(pw.value));fin(said(x)+(h&&!x.saved&&!x.dl?' Chrome didn\'t allow saving the password into the file yet: allow it next time.':''))}catch(x){fail(x)}};
  dlg.querySelector('[data-a=go]').addEventListener('click',go);
  [pw,pw2].forEach(i=>i&&i.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();if(i===pw&&pw2&&!pw2.value)pw2.focus();else go()}));
  dlg.querySelector('[data-a=back]').addEventListener('click',()=>start());
  if(!dlg.open)dlg.showModal();pw.focus()}
 // step 1: which passkey file
 function start(mode){remembered().then(r=>{const L=last(),nm=L&&L.name||'',first=nm.split(/\s+/)[0];let NEWDIR=null;const can=r&&(PICK||DIRP);
  const W=DIRP?{h:'Log in with your profile folder',p:`Your profile is a folder, <b>Documents/SportbettingAlgo/Logs</b>, with each part in its own file: your account, password, bankroll, open and settled bets, settings, theme, My Teams, followed games and more. Open the folder, then type your password. Everything loads from those files and saves back into them. Each person has their own folder.`,pick:'Open my Logs folder…',new:"I don't have one: create a new profile",make:'Create my profile folder',cap:'Pick where it goes: Documents makes <b>Documents/SportbettingAlgo/Logs</b>, or pick a SportbettingAlgo or Logs folder. The site writes all your files there; keep the folder, it\'s how you log in next time.'}
   :{h:'Log in with your passkey',p:`Your passkey is your own bet file, <b>${BT.FILE}</b>. Open it, then type its password. Your bets, My Teams, followed games and settings load from it and save back into it. (In Chrome or Edge your profile is a whole folder of files instead.)`,pick:'Open my passkey file…',new:"I don't have one: create a new passkey",make:'Create and save my file',cap:`${typeof window.showSaveFilePicker==='function'?'Choose where to save it. ':`It downloads as ${BT.FILE}; move it somewhere safe. `}Keep it: it's how you log in next time.`};
  dlg.innerHTML=`<form method="dialog"><p class="tkt-k">${first?`Welcome back, ${esc(first)}`:'Sports Algo'}</p><h3 id="saAskT">${W.h}</h3>
  <p class="sa-ask-p">${W.p}</p>
  <div class="sa-ask-a sa-login-a">${can?`<button type="button" class="btn tkt-go" data-a="re">Continue${nm?` as ${esc(nm)}`:''}<small>${esc(fileLabel(r))}</small></button>`:''}
   <button type="button" class="btn${can?'':' tkt-go'}" data-a="pick">${W.pick}</button>
   <button type="button" class="btn" data-a="new">${W.new}</button>
   <button type="button" class="btn" data-a="no">Not now — stay Bronze</button></div>
  <div class="sa-new" hidden><p class="sa-new-w" hidden></p><label for="saNewName">Your name</label><input id="saNewName" class="sa-in" maxlength="25" title="25 characters max" autocomplete="username" placeholder="First and last name">
   <label for="saNewPw">Password</label><input id="saNewPw" class="sa-in" type="password" autocomplete="new-password" placeholder="At least ${PWMIN} characters">
   <label for="saNewPw2">Type it again</label><div class="sa-new-r"><input id="saNewPw2" type="password" autocomplete="new-password"><button type="button" class="btn tkt-go" data-a="make">${W.make}</button></div>
   <p class="cap sa-new-cap">${W.cap}</p></div>
  <p class="sa-ask-m" aria-live="polite"></p>${NOTE}<input type="file" accept=".json,application/json" hidden></form>`;
  const newForm=(dir)=>{const n=dlg.querySelector('.sa-new');n.hidden=false;NEWDIR=dir||null;const w=n.querySelector('.sa-new-w');w.hidden=!dir;
   if(dir){w.innerHTML=`There's no profile in <b>${esc(dir.name)}</b> yet. Make one there:`;n.querySelector('.sa-new-cap').textContent='The site writes all your files into that folder.'}n.querySelector('input').focus()};
  // a folder: log in with its profile, or offer to make one there when it has none
  const openDir=async(h,dir,write)=>{if(dir&&!(await PF.kind(dir))){msg('');newForm(dir);return}pwStep(await readH(h),h,write)};
  dlg.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',async()=>{const a=b.dataset.a;
   if(a==='no'){dlg.close();return}
   if(a==='new'){newForm(null);return}
   try{if(a==='make'){const x=await create(dlg.querySelector('#saNewName').value,dlg.querySelector('#saNewPw').value,dlg.querySelector('#saNewPw2').value,NEWDIR);
     fin(`Welcome, ${x.name}. ${x.folder?`Your profile is saved in your ${x.folder} folder`:x.saved?'Your passkey is saved':'Your passkey downloaded'}; everything saves into it.`);return}
    if(a==='re'){const p=await r.h.requestPermission({mode:'readwrite'});if(p!=='granted'){msg('Opening it needs your OK. Press Continue and choose Allow, or open it again instead.',true);return}
     const h=await fileOf(r);await openDir(h,r.kind==='dir'?r.h:null,true);return}
    if(!PICK&&!DIRP){dlg.querySelector('input[type=file]').click();return}
    const f=await pickFile();await openDir(f.h,f.dir||null,f.write)}catch(x){fail(x)}}));
  const nx=(id,to)=>dlg.querySelector(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();to()}});
  nx('#saNewName',()=>dlg.querySelector('#saNewPw').focus());nx('#saNewPw',()=>dlg.querySelector('#saNewPw2').focus());nx('#saNewPw2',()=>dlg.querySelector('[data-a=make]').click());
  dlg.querySelector('input[type=file]').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
   try{pwStep(BT.fromFile(await f.text()),null,false)}catch(x){fail(x)}});
  if(!dlg.open)dlg.showModal();
  if(mode==='create')newForm(null);
  else if(mode==='upload'){const pk=dlg.querySelector('[data-a=pick]');if(pk){pk.focus();pk.click()}}})}
 start(mode)}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// on load: no file = Bronze, site fully accessible; logged in + file connected → sync it (Silver+)
async function boot(){if(BT.FRAMED)return;if(!loggedIn())return; // Bronze by default, no passkey required
 const r=await remembered();
 if(r){try{if(await r.h.queryPermission({mode:'readwrite'})==='granted'){await syncFile(await fileOf(r));ready(r);return}}catch(e){}}}
// pages without their own file sync (home) save settled games into the file too
async function autosave(){if(document.getElementById('bfSave')||!loggedIn())return;const r=await remembered();if(!r)return;
 try{if(await r.h.queryPermission({mode:'readwrite'})!=='granted')return;const w=await(await fileOf(r)).createWritable();await w.write(JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n');await w.close()}catch(e){}}
let asT=null;window.addEventListener('sa-bets',e=>{if(e.detail&&(e.detail.file||e.detail.dir))return;clearTimeout(asT);asT=setTimeout(autosave,600)});
// My Teams and followed games are in the file too
window.addEventListener('sa-myteams',()=>{clearTimeout(asT);asT=setTimeout(autosave,600)});window.addEventListener('sa-follow',()=>{clearTimeout(asT);asT=setTimeout(autosave,600)});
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
return{PF,DIRP,fill,avatar,initials,ask,login,logout,hashPw,makePass,checkPass,loggedIn,remembered,fileOf,fileLabel,pickFile,syncFile}})();
