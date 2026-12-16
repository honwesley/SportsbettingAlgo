// Sports Algo phone site (m/index.html): the More tab, so nothing needs the desktop site.
//  · You: who's logged in, your record, save your bet file (a phone can't write into it by itself), log in or out
//  · Sync: phone ↔ computer through a secret GitHub Gist (js/shared/sync.js)
//  · Settings: odds format, market style and light/dark, the same settings the desktop uses (localStorage 'lll')
//  · Standings: every league's standings by conference or division (ESPN), minimal rows
//  · and, last, a small link to the full desktop site
{
const{$,esc,readS,writeS,theme}=PH;
const PC=typeof PCHIP!=='undefined'?PCHIP:null;
const LGS=[['nba','NBA'],['nfl','NFL'],['nhl','NHL'],['mlb','MLB'],['cbb','CBB'],['cfb','CFB']];
const M={lg:(()=>{try{return localStorage.getItem('sa-m-st')||'nba'}catch(e){return 'nba'}})(),st:{},busy:{},whole:(()=>{try{return localStorage.getItem('sa-m-st-whole')==='1'}catch(e){return false}})()};
const money=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(2);
const seg=(id,opts,cur)=>`<div class="ph-seg" id="${id}" role="group">${opts.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${k===cur}">${esc(t)}</button>`).join('')}</div>`;

function you(){if(typeof BT==='undefined')return '';const P=BT.profile(),name=(P.name||'').trim(),inn=PC&&PC.loggedIn(),L=BT.load(),S=BT.stats(L);
 const ini=name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
 return `<section class="pg-grp mo-sec" data-sec="You" data-n="1"><h2>You</h2>
  <div class="mo-you"><span class="mo-av">${esc(ini||'?')}</span><span class="pk-l"><b>${esc(inn&&name?name:'Not logged in')}</b><small>${inn?`${S.wins}–${S.losses}${S.pushes?`–${S.pushes}`:''} · ${isFinite(S.profit)?money(S.profit):'$0.00'} · ${S.open} open`:'Log in with your passkey to load your bets'}</small></span></div>
  <div class="mo-act">${inn?`<button type="button" class="btn" id="moSave">Save my bet file</button><button type="button" class="btn" id="moOut">Log out</button>`:`<button type="button" class="btn tkt-go" id="moIn">Log in</button>`}</div>
  ${inn&&!(typeof SYNC!=='undefined'&&SYNC.on())?`<p class="pg-none">A phone can't save into your passkey file by itself: turn on <b>Sync</b> below so bets logged here reach your computer, or tap <b>Save my bet file</b> and replace the old ${esc(BT.FILE)} with it.</p>`:''}</section>`}
// Sync: the shared box from js/shared/sync.js (only once you're logged in: it syncs your bets)
function sync(){if(typeof SYNC==='undefined'||!(PC&&PC.loggedIn()))return '';
 return `<section class="pg-grp mo-sec" data-sec="Sync" data-n="1"><h2>Sync<small>phone ↔ computer</small></h2><div id="moSync">${SYNC.panel()}</div></section>`}

function settings(){const S=readS();
 return `<section class="pg-grp mo-sec" data-sec="Settings" data-n="1"><h2>Settings</h2>
  <div class="mo-row"><span>Odds</span>${seg('moFmt',[['prob','Prob %'],['am','American'],['dec','Decimal']],S.fmt||'prob')}</div>
  <div class="mo-row"><span>Markets</span>${seg('moMode',[['book','Sportsbook'],['yn','Yes / No']],S.mode||'book')}</div>
  <div class="mo-row"><span>Look</span>${seg('moTheme',[['dark','Dark'],['light','Light']],S.theme==='light'?'light':'dark')}</div>${app()}</section>`}
// the app on the home screen: installed already, one tap on Android, or how to on iPhone
function app(){const st=PH.installState?PH.installState():'';if(!st)return '';
 return `<div class="mo-row"><span>App</span>${st==='app'?'<small class="mo-ok">On your home screen ✓</small>':`<button type="button" class="btn sm" id="moApp">${st==='prompt'?'Install':'Add to Home Screen'}</button>`}</div>`}

function standings(){const sp=M.lg,c=M.st[sp];
 let body;
 if(!c)body='<p class="pg-none">Loading standings…</p>';
 else if(c.err)body='<p class="pg-none">Couldn\'t reach ESPN for standings. Try again in a minute.</p>';
 else if(!c.length)body='<p class="pg-none">No standings for this league right now.</p>';
 else if(sp==='nba'&&M.whole){const all=c.flatMap(g=>g.rows||[]).map(r=>{const m=String(r.rec||'').match(/(\d+)\s*[-–]\s*(\d+)/);return{...r,w:m?+m[1]:0,l:m?+m[2]:0}}).sort((a,b)=>b.w-a.w||a.l-b.l||String(a.name||a.loc).localeCompare(String(b.name||b.loc)));const top=all[0];all.forEach(r=>r.gb2=top?((top.w-r.w)+(r.l-top.l))/2:0);
  body=`<h3 class="pgm-sub">NBA — whole league (by wins)</h3><table class="mo-st"><thead><tr><th></th><th>Team</th><th>W-L</th><th>GB</th><th>Strk</th></tr></thead><tbody>${all.map((r,k)=>`<tr${r.clinch?' class="is-cl"':''}><td>${k+1}</td><td><a class="mo-tm" href="${esc(PH.teamUrl(sp,r.id))}">${r.logo?`<img src="${esc(r.logo)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">`:''}<b>${esc(r.name||r.loc)}</b></a></td><td>${esc(r.rec)}</td><td>${r.gb2||'—'}</td><td>${esc(r.strk||'')}</td></tr>`).join('')}</tbody></table>`}
 else body=c.map((g,i)=>{const pro=!PH.COLLEGE.has(sp),rows=g.rows||[];
  const T=`<table class="mo-st"><thead><tr><th></th><th>Team</th><th>W-L</th>${pro?'<th>GB</th>':''}<th>Strk</th></tr></thead><tbody>${rows.map((r,k)=>`<tr${r.clinch?' class="is-cl"':''}><td>${k+1}</td><td><a class="mo-tm" href="${esc(PH.teamUrl(sp,r.id))}">${r.logo?`<img src="${esc(r.logo)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">`:''}<b>${esc(pro?(r.name||r.loc):(r.loc||r.name))}</b></a></td><td>${esc(r.rec)}</td>${pro?`<td>${esc(r.gb||'—')}</td>`:''}<td>${esc(r.strk||'')}</td></tr>`).join('')}</tbody></table>`;
  return pro||c.length<3?`<h3 class="pgm-sub">${esc(g.name)}</h3>${T}`:`<details class="pgm-all mo-conf"${i===0?' open':''}><summary>${esc(g.name)} <small>${rows.length}</small></summary>${T}</details>`}).join('');
 return `<section class="pg-grp mo-sec" data-sec="Standings" data-n="1"><h2>Standings</h2>${seg('moLg',LGS,sp)}${sp==='nba'?seg('moWhole',[['conf','By conference'],['whole','Whole league (by wins)']],M.whole?'whole':'conf'):''}${body}</section>`}

async function loadSt(sp){if(M.st[sp]||M.busy[sp])return;M.busy[sp]=true;
 try{M.st[sp]=await GL.standingsFull(sp)}catch(e){M.st[sp]={err:true}}finally{M.busy[sp]=false}if(!$('vMore').hidden)draw()}

function draw(){if($('vMore').hidden)return;
 $('mOut').innerHTML=you()+sync()+`<section class="pg-grp mo-sec" data-tier="mod" data-tier-label="Test Model (mod only)" data-sec="Test Model" data-n="1" style="border:1px solid rgba(255,214,10,.45);background:rgba(255,214,10,.06);border-radius:14px;padding:12px"><h2 style="color:#ffd60a">Test Model</h2><p class="pg-none"><a href="../test-models.html?full=1" style="color:#ffd60a"><b>Test Model →</b></a> Wesley forward tests, incl. <b>The Straddle</b>.</p></section><section class="pg-grp mo-sec" data-tier="mod" data-tier-label="Strategies (mod only)" data-sec="Strategies" data-n="1" style="border:1px solid rgba(20,184,166,.5);background:rgba(20,184,166,.07);border-radius:14px;padding:12px"><h2 style="color:#14b8a6">Strategies</h2><p class="pg-none"><a href="../strategies.html?full=1" style="color:#14b8a6"><b>Strategies →</b></a> Mod-only strategy docs.</p></section><section class="pg-grp mo-sec" data-tier="mod" data-tier-label="Information (mod only)" data-sec="Information" data-n="1" style="border:1px solid rgba(20,184,166,.5);background:rgba(20,184,166,.07);border-radius:14px;padding:12px"><h2 style="color:#14b8a6">Information</h2><p class="pg-none"><a href="../information.html?full=1" style="color:#14b8a6"><b>Information →</b></a> Fees and reference tools.</p></section>`+settings()+standings()+`<p class="pk-foot"><a href="../index.html?full=1">Open the full desktop site</a></p>`;
 loadSt(M.lg);window.dispatchEvent(new Event('ph-drawn'))}

$('mOut').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='moApp'){PH.install();return}const g=b.closest('.ph-seg');
 if(g){const k=b.dataset.k;
  if(g.id==='moFmt')writeS({fmt:k});
  if(g.id==='moMode')writeS({mode:k});
  if(g.id==='moTheme'){writeS({theme:k});theme()}
  if(g.id==='moLg'){M.lg=k;try{localStorage.setItem('sa-m-st',k)}catch(x){}}
  if(g.id==='moWhole'){M.whole=k==='whole';try{localStorage.setItem('sa-m-st-whole',M.whole?'1':'0')}catch(x){}}
  draw();return}
 if(b.id==='moIn'&&PC)PC.ask();
 // a phone can't write into the file: log out saves a copy first, so bets logged here aren't lost
 if(b.id==='moOut'&&PC){if(typeof window.showOpenFilePicker!=='function'&&BT.load().length){saveFile();setTimeout(()=>PC.logout(),1200)}else PC.logout()}
 if(b.id==='moSave')saveFile()});
function saveFile(){if(typeof BT==='undefined')return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(BT.toFile(BT.load(),BT.loadDel()),null,2)+'\n'],{type:'application/json'}));a.download=BT.FILE;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
// the Sync box redraws itself (status, after Connect) without redrawing the whole tab
if(typeof SYNC!=='undefined')SYNC.bind($('mOut'),()=>{const b=$('moSync');if(b)b.innerHTML=SYNC.panel();else draw()});
window.addEventListener('ph-view',draw);
window.addEventListener('sa-bets',draw);
draw();
}
