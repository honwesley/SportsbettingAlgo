// Sports Algo: bet sync between your phone and your computer, through a private (secret) GitHub Gist.
// One file in the gist, sports-algo-bets-sync.json, holds your bets in the bet-file format (documentation/BETS_FORMAT.md),
// without your password or settings. Every browser you connect reads it, combines it with the bets it has (the newest
// edit of each bet wins, removed bets stay removed: BT.merge) and writes the result back. It syncs when a page
// opens, a few seconds after you log or settle a bet, every minute while the page is showing, and when you come back
// to the tab. On the Mac, tools/sync-bets.js does the same for the files in Logs/ (the recorder runs it too).
// The GitHub token is kept in this browser only (localStorage 'sa-sync'); it is never in the bet file or the repo.
// Needs: BT (js/core/bets.js) and PCHIP (js/shared/profile-button.js) loaded first.
const SYNC=(()=>{
const KEY='sa-sync',GFILE='sports-algo-bets-sync.json',API='https://api.github.com',EVERY=60e3,AFTER=2500;
const cfg=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return v&&typeof v==='object'?v:{}}catch(e){return{}}};
const setCfg=p=>{const v=Object.assign(cfg(),p);for(const k of Object.keys(v))if(v[k]==null)delete v[k];try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}return v};
const on=()=>!!cfg().token;
const loggedIn=()=>typeof PCHIP==='undefined'||PCHIP.loggedIn();
// a fingerprint of a record: each bet's id, last edit and result, and the removed list. Equal = nothing to send
const when=b=>String(b.mod||b.setAt||b.at||'');
const sig=(list,del)=>(list||[]).map(b=>b.id+'~'+when(b)+'~'+(b.res||'')).sort().join('|')+'#'+(del||[]).map(d=>d.id+'~'+d.deleted_at).sort().join('|');
const nrm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const same=(a,b)=>!a||!b||(a.id&&b.id?a.id===b.id:nrm(a.name)===nrm(b.name));
// what goes into the gist: the bets and the removed list, with your name and id so another person's gist isn't mixed in
function payload(list,del){const P=BT.profile(),o=BT.toFile(list,del,{name:P.name,id:P.id});delete o.user;
 o.note='Synced by Sports Algo (js/shared/sync.js, tools/sync-bets.js). Keep this gist secret.';return JSON.stringify(o,null,1)+'\n'}

async function api(path,opt={},tok=cfg().token){const r=await fetch(API+path,Object.assign({cache:'no-store'},opt,{headers:Object.assign({Accept:'application/vnd.github+json',Authorization:'Bearer '+tok,'X-GitHub-Api-Version':'2022-11-28'},opt.body?{'Content-Type':'application/json'}:{})}));
 if(!r.ok){const e=new Error(r.status===401?'GitHub turned the token down (wrong, expired or revoked). Make a new one and connect again.':r.status===403||r.status===429?'GitHub says too many requests or no gist permission. Check the token has the gist scope.':r.status===404?'not found':`GitHub answered ${r.status}`);e.status=r.status;throw e}
 return r.status===204?null:r.json()}
// your sync gist: the one remembered here, else the first of your gists holding the sync file, else a new secret one
async function gist(make){const c=cfg();
 if(c.gist){try{return await api('/gists/'+encodeURIComponent(c.gist))}catch(e){if(e.status!==404)throw e;setCfg({gist:null})}}
 for(let p=1;p<=10;p++){const L=await api(`/gists?per_page=100&page=${p}`);const g=(L||[]).find(x=>x.files&&x.files[GFILE]);
  if(g){setCfg({gist:g.id,url:g.html_url});return api('/gists/'+g.id)}if(!L||L.length<100)break}
 if(!make)return null;
 const g=await api('/gists',{method:'POST',body:JSON.stringify({description:'Sports Algo bet sync (secret, do not share)',public:false,files:{[GFILE]:{content:payload(BT.load(),BT.loadDel())}}})});
 setCfg({gist:g.id,url:g.html_url});g.created=true;return g}
async function contentOf(g){const f=g&&g.files&&g.files[GFILE];if(!f)return '';
 if(f.truncated&&f.raw_url){const r=await fetch(f.raw_url,{cache:'no-store'});return r.ok?r.text():''}return f.content||''}

let busy=null,again=false;
const tell=()=>{try{window.dispatchEvent(new CustomEvent('sa-sync',{detail:cfg()}))}catch(e){}};
// one round: read the gist, combine, save here if anything came in, write the gist if anything is new from here
async function sync(why){if(!on()||!loggedIn()||BT.FRAMED)return null;if(busy){again=true;return busy}
 busy=(async()=>{const t0=Date.now();let res=null;
  try{const g=await gist(true);let R=null;const t=(await contentOf(g)).trim();
   if(t){try{R=BT.fromFile(t)}catch(e){R=null}}
   if(R&&R.owner&&!same(R.owner,BT.profile()))throw new Error(`That gist holds ${R.owner.name}'s bets, not yours. Disconnect, or log in as ${R.owner.name}.`);
   const L=BT.load(),D=BT.loadDel(),M=R?BT.merge(L,D,R.bets,R.deleted):{bets:L,deleted:D};
   const got=sig(M.bets,M.deleted)!==sig(L,D),put=g.created?false:!R||sig(M.bets,M.deleted)!==sig(R.bets,R.deleted);
   if(got){BT.save(M.bets);BT.saveDel(M.deleted);window.dispatchEvent(new CustomEvent('sa-bets',{detail:{sync:true}}))}
   if(put)await api('/gists/'+g.id,{method:'PATCH',body:JSON.stringify({files:{[GFILE]:{content:payload(M.bets,M.deleted)}}})});
   const n=M.bets.length,inc=R?M.bets.filter(b=>!L.some(x=>x.id===b.id)).length:0;
   setCfg({last:new Date().toISOString(),err:null,n,url:g.html_url||cfg().url});res={ok:true,got,put,n,inc,ms:Date.now()-t0,why}}
  catch(e){setCfg({err:e&&e.message||'Couldn\'t reach GitHub',errAt:new Date().toISOString()});res={ok:false,err:e&&e.message}}
  finally{busy=null;tell()}
  if(again){again=false;setTimeout(()=>sync('again'),300)}return res})();
 return busy}

// connect: check the token, find or make the gist, then sync. Returns {login}
async function connect(tok){tok=String(tok||'').trim();if(!/^(gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}$/.test(tok))throw new Error('That doesn\'t look like a GitHub token (it starts with ghp_ or github_pat_).');
 const u=await api('/user',{},tok);setCfg({token:tok,login:u&&u.login||'',gist:null,url:null,err:null});
 try{await gist(true)}catch(e){setCfg({token:null});throw e}
 const r=await sync('connect');if(r&&!r.ok)throw new Error(r.err);return{login:u&&u.login,n:r&&r.n}}
// stop syncing on this device (the gist and its bets stay on GitHub)
function disconnect(){try{localStorage.removeItem(KEY)}catch(e){}tell()}

// ---------- when to sync ----------
let tm=null;
const soon=(ms,why)=>{clearTimeout(tm);tm=setTimeout(()=>sync(why),ms)};
if(typeof window!=='undefined'&&!BT.FRAMED){
 window.addEventListener('sa-bets',e=>{if(e.detail&&e.detail.sync)return;if(on())soon(AFTER,'change')});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on())soon(400,'back')});
 window.addEventListener('online',()=>{if(on())soon(400,'online')});
 setInterval(()=>{if(!document.hidden&&on())sync('timer')},EVERY);
 // first sync once the page and the log-in have settled
 const first=()=>setTimeout(()=>{if(on())sync('open')},1500);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',first);else first()}

// ---------- the Sync box (phone More tab and desktop profile page share it) ----------
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ago(iso){const s=(Date.now()-Date.parse(iso))/1e3;if(!isFinite(s))return '';if(s<45)return 'just now';if(s<90)return '1 min ago';if(s<3600)return Math.round(s/60)+' min ago';
 const d=new Date(iso);return d.toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
const NEWTOK='https://github.com/settings/tokens/new?scopes=gist&description=Sports%20Algo%20bet%20sync';
function panel(){const c=cfg();
 if(!c.token)return `<div class="sy-box" data-sync>
  <p class="sy-p">Keep your bets the same on your phone and your computer. They're kept in a <b>secret GitHub Gist</b> (free, only you have the link) and every device you connect reads and writes it.</p>
  <ol class="sy-steps"><li><a href="${NEWTOK}" target="_blank" rel="noopener">Make a GitHub token</a> with only the <b>gist</b> box ticked (set Expiration to No expiration or a year), then press Generate token and copy it.</li>
   <li>Paste it here and press Connect. Do the same once on each device (phone and computer).</li></ol>
  <div class="sy-row"><input class="sy-in" id="syTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ghp_… or github_pat_…" aria-label="GitHub token"><button type="button" class="btn tkt-go" data-sy="go">Connect</button></div>
  <p class="sy-m" aria-live="polite">${c.err?esc(c.err):''}</p>
  <p class="sy-cap">The token stays in this browser. It can only read and write your gists, nothing else on GitHub.</p></div>`;
 const st=busy?'Syncing…':c.err?`<span class="sy-bad">Not synced: ${esc(c.err)}</span>`:c.last?`Synced ${esc(ago(c.last))}${c.n!=null?` · ${c.n} bet${c.n===1?'':'s'}`:''}`:'Not synced yet';
 return `<div class="sy-box is-on" data-sync>
  <p class="sy-st"><span class="sy-dot${c.err?' bad':''}" aria-hidden="true"></span><span><b>On${c.login?` · ${esc(c.login)}`:''}</b><small>${st}</small></span></p>
  <div class="sy-row"><button type="button" class="btn" data-sy="now">Sync now</button>${c.url?`<a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">View gist</a>`:''}<button type="button" class="btn" data-sy="off">Disconnect</button></div>
  <p class="sy-cap">Syncs when you open the site, a few seconds after you log or settle a bet, and every minute while it's open. On the Mac, the recorder (or <code>node tools/sync-bets.js</code>) copies them into your Logs files.</p></div>`}
// hook a container that holds panel(): buttons, and redraw when the status changes. redraw() puts panel() back in
function bind(root,redraw){if(!root||root.dataset.syBound)return;root.dataset.syBound='1';
 root.addEventListener('click',async e=>{const b=e.target.closest('[data-sy]');if(!b)return;const a=b.dataset.sy,m=root.querySelector('.sy-m');
  if(a==='go'){const i=root.querySelector('#syTok');b.disabled=true;if(m){m.textContent='Connecting…';m.classList.remove('bad')}
   try{const r=await connect(i&&i.value);if(m)m.textContent=`Connected as ${r.login}. ${r.n} bets in sync.`}catch(x){setCfg({token:null});if(m){m.textContent=x.message;m.classList.add('bad')}b.disabled=false;return}
   redraw()}
  if(a==='now'){b.disabled=true;b.textContent='Syncing…';await sync('button');redraw()}
  if(a==='off'){disconnect();redraw()}});
 root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='syTok'){e.preventDefault();const g=root.querySelector('[data-sy=go]');if(g)g.click()}});
 // don't redraw while the token is being typed
 window.addEventListener('sa-sync',()=>{const i=root.querySelector('#syTok');if(i&&i===document.activeElement)return;redraw()})}
// any page with an element marked data-sync-home (the desktop profile page) gets the box there, once you're logged in
if(typeof document!=='undefined'&&!BT.FRAMED){const mount=()=>document.querySelectorAll('[data-sync-home]').forEach(el=>{
  const draw=()=>{el.hidden=!loggedIn();const b=el.querySelector('[data-sync-body]')||el;b.innerHTML=panel()};draw();bind(el,draw)});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount()}
return{KEY,GFILE,cfg,on,sync,connect,disconnect,panel,bind,sig,payload}})();
if(typeof module!=='undefined')module.exports={SYNC};
