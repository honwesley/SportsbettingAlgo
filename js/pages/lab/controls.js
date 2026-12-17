// Sports Algo lab, part 4 of 7: Tabs, chapters, Player Stats minimize, Model and Staking, team colors, the header menu.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
// tabs: Current State · Line (Rate a Line or Other bets, picked with the switch under the tabs) · Bets.
// Model and Staking lives in the Menu.
function setTab(t){if(t==='line')t=st.line==='other'?'other':'rate';if(t==='model'){t='state';$('menuBtn').click();$('modelDrop').open=true}if(t==='rate'||t==='other')st.line=t;st.tab=t;
 const tabOf=x=>x==='rate'||x==='other'?'line':x;document.querySelectorAll('#inputs [role=tab]').forEach(b=>{const on=b.dataset.t===tabOf(t);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
 ['state','rate','other','bets'].forEach(k=>{$('p_'+k).hidden=k!==t});$('lineSw').hidden=tabOf(t)!=='line';$('lineSw').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===t));$('t_line').setAttribute('aria-controls','p_'+(t==='other'?'other':'rate'));if(t==='bets'){btRender();bfUI();btSweep()}if(t==='other'){try{otPlayers();plPicks();plRender()}catch(e){}}$('inputs').scrollTop=0;try{localStorage.setItem('lll',JSON.stringify(st))}catch(e){}}

// ---------- chapters: hover the scoreboard (tap on a phone) for a list of the lab's sections ----------
{const w=$('sbw'),nav=$('chap'),hov=matchMedia('(hover:hover)');let t=0;
 const show=o=>{clearTimeout(t);if(o){nav.querySelectorAll('a').forEach(a=>{const el=$(a.dataset.k);a.hidden=!el||el.offsetParent===null&&a.dataset.k!=='work'});let n=0;nav.querySelectorAll('a:not([hidden]) .chap-n').forEach(x=>{x.textContent=++n});nav.hidden=false}else nav.hidden=true;$('sb').setAttribute('aria-expanded',o)};
 w.addEventListener('mouseenter',()=>{if(hov.matches)show(true)});
 w.addEventListener('mouseleave',()=>{if(hov.matches){clearTimeout(t);t=setTimeout(()=>show(false),220)}});
 $('sb').addEventListener('click',e=>{if(!hov.matches)show(nav.hidden)});
 $('sb').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(nav.hidden);if(!nav.hidden)nav.querySelector('a:not([hidden])').focus()}});
 nav.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();show(false);
  // the Main feed is the top of the page; the rest scroll to their section (and open Player Stats if it was minimized)
  if(a.dataset.k==='work'){window.scrollTo({top:0,behavior:'smooth'});return}if(a.dataset.k==='psBand'&&st.psMin)psMinSet(false);$(a.dataset.k).scrollIntoView({behavior:'smooth',block:'start'})});
 document.addEventListener('click',e=>{if(!nav.hidden&&!w.contains(e.target))show(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!nav.hidden){show(false);$('sb').focus()}})}
// ---------- Player Stats: minimize to just its header (remembered) ----------
function psMinSet(m){st.psMin=!!m;$('psBody').hidden=st.psMin;$('psTeam').hidden=st.psMin;$('psMin').textContent=st.psMin?'Show':'Minimize';$('psMin').setAttribute('aria-expanded',!st.psMin);$('psBand').classList.toggle('min',st.psMin);try{localStorage.setItem('lll',JSON.stringify(st))}catch(e){}}
$('psMin').addEventListener('click',()=>psMinSet(!st.psMin));psMinSet(!!st.psMin);
const TABS=['state','line','bets'];
$('lineSw').addEventListener('click',e=>{const b=e.target.closest('button[data-l]');if(b)setTab(b.dataset.l)});
// the Model and Staking boxes moved into the Menu: changes there update the model like the tab's inputs do
$('p_model').addEventListener('input',()=>later());$('p_model').addEventListener('change',()=>later());
document.querySelector('#inputs .tabs').addEventListener('click',e=>{const b=e.target.closest('[role=tab]');if(b)setTab(b.dataset.t)});
document.querySelector('#inputs .tabs').addEventListener('keydown',e=>{const i=TABS.indexOf(st.tab==='rate'||st.tab==='other'?'line':st.tab),d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const t=TABS[(i+d+3)%3];setTab(t);$('t_'+t).focus()});
$('runTog').addEventListener('click',()=>{st.runOn=!st.runOn;update()});
$('blowTog').addEventListener('click',()=>{st.blowOn=st.blowOn===false;update()});
$('quick').addEventListener('input',e=>{e.stopPropagation();qDirty=true;quickMsg()});
$('quick').addEventListener('change',e=>e.stopPropagation());
$('quick').addEventListener('blur',()=>{if(!qDirty)syncQuick()});
$('quick').addEventListener('keydown',e=>{if(e.key==='Escape'){qDirty=false;$('quick').value=quickNow();quickMsg()}});
$('qForm').addEventListener('submit',e=>{e.preventDefault();applyQuick()});
$('qUndo').addEventListener('click',undoQuick);
{const msg=(t,err)=>{const m=$('ioMsg');m.textContent=t;m.className='cap'+(err?' err':'')};
 const stamp=()=>new Date().toISOString().slice(0,16).replace('T','_').replace(':','');
 $('ioCopy').addEventListener('click',async()=>{const t=exportEntry();$('ioOut').value=t;try{await navigator.clipboard.writeText(t);msg('Entry copied. Paste it into a note or a .txt file to keep it.')}catch(x){$('ioOut').select();msg('Copy was blocked by the browser. The text is selected: press Cmd+C to copy it.',true)}});
 // Saving into a chosen folder (Documents/SportbettingAlgo/Logs). Chrome and Edge let a page write into a folder
 // the user picks; the choice is remembered in IndexedDB. Other browsers fall back to a normal download.
 const FS=typeof window.showDirectoryPicker==='function';
 const kv=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  return{get:k=>db().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})),
   set:(k,v)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}))}})();
 const where=async()=>{if(!FS){$('ioWhere').textContent='This browser saves to your Downloads folder. In Chrome or Edge you can save straight into Documents/SportbettingAlgo/Logs.';return}
  const h=await kv.get('logDir').catch(()=>null);$('ioDir').hidden=!h;
  $('ioWhere').textContent=h?`Saves to: ${h.name}`:'First save: pick Documents, then SportbettingAlgo, then Logs.'};
 const pickDir=async()=>{const h=await window.showDirectoryPicker({id:'sportsbetting-log',mode:'readwrite',startIn:'documents'});await kv.set('logDir',h).catch(()=>{});where();return h};
 const logDir=async()=>{let h=await kv.get('logDir').catch(()=>null);
  if(h){let p=await h.queryPermission({mode:'readwrite'});if(p!=='granted')p=await h.requestPermission({mode:'readwrite'});if(p==='granted')return h}
  return pickDir()};
 const download=(name,t)=>{const u=URL.createObjectURL(new Blob([t],{type:'text/plain'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};
 $('ioDl').addEventListener('click',async()=>{const N=names(),t=exportEntry(),name=`sports-algo_${N.a}-at-${N.h}_${stamp()}.txt`.replace(/[^\w.@-]+/g,'-');
  if(FS){try{const dir=await logDir(),fh=await dir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(t);await w.close();msg(`Saved ${name} to ${dir.name}.`);return}
   catch(x){if(x&&x.name==='AbortError'){msg('Save cancelled.');return}}}
  try{download(name,t);msg(`Downloading ${name} to your Downloads folder. If nothing downloads (some viewers block it), use Copy instead.`)}catch(x){msg('Saving was blocked here. Use Copy and paste into a .txt file.',true)}});
 $('ioDir').addEventListener('click',async()=>{try{const h=await pickDir();msg(`Entries will save to ${h.name}.`)}catch(x){if(x&&x.name!=='AbortError')msg('Could not use that folder.',true)}});
 $('ioOpen').addEventListener('click',async()=>{if(typeof window.showOpenFilePicker==='function'){try{const dir=await kv.get('logDir').catch(()=>null);
   const[fh]=await window.showOpenFilePicker({id:'sportsbetting-log',startIn:dir||'documents',types:[{description:'Saved entries',accept:{'text/plain':['.txt'],'application/json':['.json']}}]});
   const t=await (await fh.getFile()).text();$('ioIn').value=t;doLoad(t);return}catch(x){if(x&&x.name==='AbortError')return}}
  $('ioFile').click()});
 where();
 const doLoad=t=>{try{const e=importEntry(t);msg(`Loaded ${SPORTS[e.sport].name} entry${e.saved?' saved '+new Date(e.saved).toLocaleString():''}.${qPrev&&qPrev.sport===st.sport&&qPrev.fmt===st.fmt?' Undo last apply in Quick Entry puts back what you had.':''}`)}catch(x){msg(x.message,true)}};
 $('ioLoad').addEventListener('click',()=>{const t=$('ioIn').value;if(!t.trim()){msg('Paste a saved entry first, or open a .txt file.',true);return}doLoad(t)});
 $('ioFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{$('ioIn').value=t;doLoad(t)}).catch(()=>msg('Could not read that file.',true));e.target.value=''})}
$('quad').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.setposs){$('poss').value=b.dataset.setposs;update();return}
 if(b.dataset.hyp==='tog')st.hypOn=!st.hypOn;else if(b.dataset.hteam)st.hypTeam=b.dataset.hteam;else if(b.dataset.hpts)st.hypPts=+b.dataset.hpts;else return;
 save();stats();drawMap()});
// Team colors set automatically from the team name (see teams.js).
for(const[n,c,o]of[['awayName','awayColor','homeColor'],['homeName','homeColor','awayColor']])$(n).addEventListener('input',()=>{if(!$(n).value.trim()){$(c).value=NOCOLOR[n==='awayName'?'away':'home'];return}const hex=teamColor($(n).value,$(o).value,st.sport);if(hex&&$(c).value.toLowerCase()!==hex)$(c).value=hex});
const slipGo=d=>{const{Rc}=R,list=Rc.best?[Rc.best,...Rc.others]:[];if(list.length<2)return;const i=Math.max(0,list.findIndex(x=>x.key===slipKey));slipKey=list[(i+d+list.length)%list.length].key;slip();table();const f=$('slip').querySelector(`.snav button[data-d="${d}"]`);f&&f.focus()};
$('slip').addEventListener('click',e=>{const b=e.target.closest('.snav button');if(b)slipGo(+b.dataset.d);const j=e.target.closest('.sjump');if(j){slipKey=j.dataset.key;slip();table();const r=$('slip').querySelector('.srec');r&&r.focus()}});
$('slip').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(!e.target.closest('.snav'))return;e.preventDefault();slipGo(e.key==='ArrowLeft'?-1:1)}});
$('ladLeg').addEventListener('click',e=>{const b=e.target.closest('.lchip');if(!b)return;const k=b.dataset.k;ladHide.has(k)?ladHide.delete(k):ladHide.add(k);ladder()});
{let tip=null;const show=e=>{const m=e.target.closest('.mk');if(!m)return;const p=m.closest('.lplot'),r=m.getBoundingClientRect(),q=p.getBoundingClientRect();if(!tip||tip.parentNode!==p){tip?.remove();tip=document.createElement('div');tip.className='ltip';p.appendChild(tip);void tip.offsetWidth}tip.textContent=m.dataset.tip;tip.style.left=Math.min(Math.max(r.left+r.width/2-q.left,130),q.width-130)+'px';tip.style.top=(r.top-q.top)+'px';tip.classList.add('show')},hide=()=>{tip&&tip.classList.remove('show')};
 const L=$('ladder');L.addEventListener('mouseover',show);L.addEventListener('focusin',show);L.addEventListener('click',show);L.addEventListener('mouseout',e=>{if(e.target.closest('.mk'))hide()});L.addEventListener('focusout',hide)}
$('preTog').addEventListener('click',()=>{st.preOn=!st.preOn;update()});
// Header menu: league, odds format, market style, appearance and league guides
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}});
 menu.querySelector('.mlink').addEventListener('click',()=>setOpen(false))}
$('themeBtn').addEventListener('click',()=>{st.theme=st.theme==='light'?'dark':'light';pressed();save();drawAll()});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)});
$('spTeam').addEventListener('change',()=>flip('spLine'));
$('rPick').addEventListener('change',()=>{if($('rMkt').value==='sp')flip('rLine')});
$('rMkt').addEventListener('change',()=>fillRate(true));
$('rFill').addEventListener('click',()=>{fillRate(false);update()});
$('clear').addEventListener('click',()=>{lfSet(null);load(BLANK(st.sport));qPrev=null;$('qUndo').disabled=true;qDirty=false;update()});
$('reset').addEventListener('click',()=>{load(PRESETS[st.sport]);update()});
$('miniBtn').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
$('miniIn').addEventListener('click',()=>{const el=$('inputs'),top=el.getBoundingClientRect().top+window.scrollY-(document.querySelector('header.top')?.offsetHeight||0)-6;window.scrollTo({top,behavior:'smooth'})});
$('copy').addEventListener('click',async()=>{const{I,N,r,P,Rc}=R,b=Rc.best;
 const t=`${SPORTS[st.sport].name}: ${scoreNames(N.a,I.as,N.h,I.hs)}, ${$('period').selectedOptions[0].text}${isHT()?'':' '+$('clock').value}\nModel: ${side(r.meanM,N)}, total ${r.meanT.toFixed(1)}, ${N.h} win ${pct(P.wH)}\n`+(b?`Bet: ${b.label} at ${toAm(b.listed)} (model ${pct(b.mp)}, no-vig ${pct(b.fair)}, edge ${pp(b.edge)} pts, EV ${money(b.ev*100)}/$100)`:'No bet');
 try{await navigator.clipboard.writeText(t);$('copied').textContent='Summary copied.'}catch(e){$('copied').textContent='Copy was blocked by the browser.'}});

st.runOn=false; // recent run always starts off
