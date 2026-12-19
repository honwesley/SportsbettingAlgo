// Sports Algo: the header menu, the same on every page. Your profile and Settings (odds format, market style,
// light or dark, and in the lab Model and Staking) on the left; where to go on the right: a team's Schedule (search),
// Standings by league, Brackets, Guides and the main pages. The profile chip and the light/dark switch used to sit
// in the header too; now they live only here (the same elements, moved, so each page's own code still runs them).
(()=>{const menu=document.getElementById('menu');if(!menu||menu.dataset.mm)return;menu.dataset.mm='1';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=(location.pathname.split('/').pop()||'index.html').toLowerCase()||'index.html';
const ic=(d,w=18)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I={gear:ic('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
 cal:ic('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
 table:ic('<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M3.5 15h17M9.5 4v16"/>'),
 tree:ic('<path d="M3 5h4v4H3zM3 15h4v4H3zM17 10h4v4h-4zM7 7h3v10H7M10 12h7"/>'),
 book:ic('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
 go:ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
 find:ic('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',16)};
const LG=[['nfl','NFL'],['nba','NBA'],['nhl','NHL'],['mlb','MLB'],['cfb','CFB'],['cbb','CBB'],['f1','F1']].filter(([k])=>k==='f1'||typeof GL==='undefined'||!GL.STF||GL.STF[k]);
const GUIDES=[['cbb','CBB'],['cfb','CFB'],['nfl','NFL'],['nba','NBA'],['nhl','NHL']];
const PAGES=[['index.html','Load a Game','Today\'s games, every league'],['lab.html','The Lab','Model any game, live',null,'silver'],['picks.html','Live Picks','Every live line the model likes',null,'gold'],['model.html','Model','Paper picks and closing line value',null,'gold'],['test-models.html','Test Model','Wesley forward tests, incl. The Straddle','gold','mod'],['strategies.html','Strategies','Mod-only strategy docs','gold','mod']];
// a phone that chose the full site gets a way back to the phone site
try{if(localStorage.getItem('sa-full')==='1')PAGES.push(['m/','Phone site','Back to the layout made for your phone'])}catch(e){}
const cur=p=>(p===page||(p==='test-models.html'&&page.startsWith('test-model')))?' aria-current="page"':'';
const prof=$('mprof'),theme=$('themeBtn'),fmts=$('fmts'),modes=$('modes'),hsum=$('hsum'),model=$('modelDrop'),themes=$('themes');
menu.classList.add('mm');
menu.innerHTML=`<div class="mm-grid">
 <div class="mm-col mm-left">
  <a class="mm-prof hprof" id="mmProf" href="profile.html"></a>
  <section class="mm-sec mm-set"><h3>${I.gear}Settings</h3>
   <div class="mm-row"><span class="mm-l">Odds format</span><span data-slot="fmts"></span></div>
   <div class="mm-row"><span class="mm-l">Market style</span><span data-slot="modes"></span></div>
   <div class="mm-row"><span class="mm-l">Appearance</span><button type="button" class="mm-theme" id="mmTheme"><span class="mm-ti" id="mmTi"></span><b id="mmThemeTxt">Dark</b></button></div>
   <div data-slot="model"></div>
  </section>
  <section class="mm-sec"><h3>${I.go}Pages</h3><nav class="mm-pages" aria-label="Pages">${PAGES.map(([h,n,s,g,t])=>`<a href="${h}"${g?` class="mm-gold"`:''}${t?` data-tier="${t}" data-tier-label="${n}"`:''}${cur(h)}><b>${n}</b><span>${s}</span></a>`).join('')}</nav></section>
  <button type="button" class="mm-save" id="mmSave"><span class="mm-save-i" aria-hidden="true">${ic('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/>',20)}</span><span><b>Load profile folder</b><small id="mmSaveTxt">Your profile: Documents/SportbettingAlgo/Logs</small></span></button>
  <button type="button" class="mm-out" id="mmOut" hidden><span class="mm-out-i" aria-hidden="true">${ic('<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 8l-4 4 4 4M6 12h10"/>',19)}</span><span><b>Log out</b><small id="mmOutTxt">Saves into your passkey, then locks the site</small></span></button>
 </div>
 <div class="mm-col mm-right">
  <section class="mm-sec" data-tier="silver" data-tier-label="Team schedules"><h3>${I.cal}Schedules</h3>
   <div class="mm-find">${I.find}<input type="search" id="mmFind" placeholder="Find a team's schedule" autocomplete="off" spellcheck="false" aria-label="Find a team's schedule"></div>
   <div class="mm-res" id="mmRes" hidden></div></section>
  <section class="mm-sec"><h3>${I.table}Standings</h3><div class="mm-chips">${LG.map(([k,n])=>`<a href="index.html#standings=${k}">${n}</a>`).join('')}</div></section>
  <section class="mm-sec"><h3>${I.tree}Brackets</h3><a class="mm-card" href="bracket.html" data-tier="silver" data-tier-label="Bracket viewing"${cur('bracket.html')}><b>CFP Bracket</b><span>College Football Playoff, with every game's lines</span>${I.go}</a><a class="mm-card" href="f1.html"${cur('f1.html')}><b>F1 Season</b><span>Calendar, championship by round, every driver's season</span>${I.go}</a></section>
  <section class="mm-sec"><h3>${I.book}Guides</h3>
   <div class="mm-chips" data-tier="silver" data-tier-label="League guides">${GUIDES.map(([k,n])=>`<a href="guides/${k}.html" title="${n} guide">${n}</a>`).join('')}</div>
   <div class="mm-two"><a class="mm-card" href="guides/betting.html" data-tier="gold" data-tier-label="Sports Betting Guide"><b>Sports Betting Guide</b><span>Odds, the vig, EV and staking</span></a><a class="mm-card mm-yt" href="guides/videos.html" data-tier="gold" data-tier-label="YouTube Videos &amp; Resources"><b><i class="mm-play" aria-hidden="true"></i>Videos &amp; Resources</b><span>SB Learn and the best creators</span></a></div></section>
 </div>
</div>`;
const slot=(k,el)=>{const s=menu.querySelector(`[data-slot="${k}"]`);if(!s)return;if(el)s.replaceWith(el);else s.remove()};
slot('fmts',fmts);slot('modes',modes);slot('model',model);
if(model){const l=document.createElement('p');l.className='mm-l mm-ml';l.textContent='Model and staking';model.before(l)}
if(model)model.classList.add('mm-model');
// the theme row: the whole pill flips it, and says which mode you're in
const mmT=$('mmTheme');// (a click that doesn't bubble: the page's own switch runs, but the page doesn't take it as a click outside the menu)
if(mmT&&theme)mmT.addEventListener('click',()=>theme.dispatchEvent(new MouseEvent('click',{bubbles:false})));else if(mmT)mmT.hidden=true;
const SUNI='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>',MOONI='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
const tTxt=()=>{const L=document.documentElement.dataset.mode==='light',t=$('mmThemeTxt'),i=$('mmTi');if(t)t.textContent=L?'Light':'Dark';if(i)i.innerHTML=L?MOONI:SUNI};tTxt();
new MutationObserver(tTxt).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode']});
// the header keeps its profile chip, light/dark switch and the rest; when the menu opens they fold away
// (the menu has its own profile card and settings) and come back when it closes
const top=document.getElementById('top'),mb=$('menuBtn'),mp=$('mmProf');
const fillProf=()=>{if(!prof||!mp)return;mp.innerHTML=prof.innerHTML;mp.classList.toggle('empty',prof.classList.contains('empty'));mp.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'))};
// an empty profile: the card asks for your bet file, like the header chip does
if(mp)mp.addEventListener('click',e=>{if(prof&&prof.classList.contains('empty')){e.preventDefault();if(mb)mb.click();prof.click()}});
if(mb&&top)new MutationObserver(()=>{const o=mb.getAttribute('aria-expanded')==='true';top.classList.toggle('mm-open',o);if(o)fillProf()}).observe(mb,{attributes:true,attributeFilter:['aria-expanded']});
fillProf();
// Load save file: the same card as the profile chip (reconnect the file this browser remembers, or choose one)
const sv=$('mmSave');
if(sv){if(typeof PCHIP==='undefined'||!PCHIP.ask)sv.hidden=true;else{
 const label=()=>PCHIP.remembered().then(r=>{const t=$('mmSaveTxt');if(t&&r)t.textContent='Connected: '+PCHIP.fileLabel(r)}).catch(()=>{});label();
 sv.addEventListener('click',()=>{if(mb&&mb.getAttribute('aria-expanded')==='true')mb.click();setTimeout(()=>PCHIP.ask(),150)})}}
// Log out: only while someone is logged in (saves into their passkey file, then back to the log-in card)
{const o=$('mmOut');if(o&&typeof PCHIP!=='undefined'&&PCHIP.logout&&PCHIP.loggedIn()&&typeof BT!=='undefined'&&!BT.FRAMED){o.hidden=false;
 const n=(BT.profile().name||'').trim(),t=$('mmOutTxt');if(t&&n)t.textContent=`${n} · saves into your passkey first`;
 o.addEventListener('click',()=>{o.disabled=true;const b=o.querySelector('b');if(b)b.textContent='Logging out…';PCHIP.logout()})}}
// Live Picks, in the header on every page (it folds away with the rest while the menu is open)
{const nav=document.querySelector('.top .hnav');if(nav&&!document.getElementById('hLive')){const a=document.createElement('a');a.id='hLive';a.className='h-live';a.href='picks.html';
 a.innerHTML='<i class="h-live-dot" aria-hidden="true"></i><span>Live Picks</span>';a.title='Every live line the model likes';a.dataset.tier='gold';a.dataset.tierLabel='Live Picks';if(page==='picks.html')a.setAttribute('aria-current','page');
 const first=nav.querySelector('#mprof')||nav.firstElementChild;nav.insertBefore(a,first)}}
// Schedules: every team in the five leagues (the standings feeds), best matches first
const inp=$('mmFind'),res=$('mmRes');let ALL=null,sel=0,list=[];
const nrm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const load=()=>ALL||(ALL=typeof GL!=='undefined'&&GL.allTeams?GL.allTeams():Promise.resolve([]));
const NM=sp=>(typeof GL!=='undefined'&&GL.NAME&&GL.NAME[sp])||sp.toUpperCase();
function paint(){res.hidden=!inp.value.trim();if(res.hidden)return;
 res.innerHTML=list.length?list.map((t,i)=>`<a href="${esc(GL.teamUrl(t.sp,t.id))}" class="${i===sel?'on':''}"><b>${esc(NM(t.sp))}</b><span>${esc(t.disp)}</span><small>${esc(t.rec||'')}</small></a>`).join(''):`<p>${ALL?'No team matches that.':'Loading every league…'}</p>`}
async function find(){const q=nrm(inp.value);if(!q){list=[];paint();return}paint();const all=await load();if(nrm(inp.value)!==q)return;
 const sc=t=>{const d=nrm(t.disp),l=nrm(t.loc),a=nrm(t.abbr);return a===q?0:d.startsWith(q)||l.startsWith(q)?1:(' '+d).includes(' '+q)?2:d.includes(q)?3:9};
 list=all.map(t=>[sc(t),t]).filter(x=>x[0]<9).sort((x,y)=>x[0]-y[0]||x[1].disp.localeCompare(y[1].disp)).slice(0,8).map(x=>x[1]);sel=0;paint()}
if(inp){inp.addEventListener('focus',load);let tm=0;inp.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(find,80)});
 inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(list.length){sel=(sel+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;paint()}}
  else if(e.key==='Enter'){e.preventDefault();const t=list[sel];if(t)location.href=GL.teamUrl(t.sp,t.id)}})}
// links to the standings on the home page: already there, just switch league and scroll
menu.addEventListener('click',e=>{const a=e.target.closest('a[href^="index.html#standings"]');if(!a||page!=='index.html')return;e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));dispatchEvent(new HashChangeEvent('hashchange'));
 const b=$('menuBtn');if(b&&b.getAttribute('aria-expanded')==='true')b.click()});
})();

// ---------- the menu opens when the mouse rests on the menu button, and closes once it leaves both the button and the menu ----------
// (a short grace period lets the pointer cross the gap between them; clicking and the keyboard work as before; touch is unchanged)
{const mb=document.getElementById('menuBtn'),panel=document.getElementById('menu');
 if(mb&&panel&&window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  const isOpen=()=>mb.getAttribute('aria-expanded')==='true';let tIn=0,tOut=0,hovAt=0,mine=false;
  const flip=()=>{mine=true;try{mb.click()}finally{mine=false}};
  const enter=e=>{if(e.pointerType&&e.pointerType!=='mouse')return;clearTimeout(tOut);if(!isOpen()&&e.currentTarget===mb){clearTimeout(tIn);tIn=setTimeout(()=>{if(!isOpen()){hovAt=Date.now();flip()}},120)}};
  const leave=e=>{if(e.pointerType&&e.pointerType!=='mouse')return;clearTimeout(tIn);clearTimeout(tOut);
   tOut=setTimeout(()=>{if(isOpen()&&!mb.matches(':hover')&&!panel.matches(':hover'))flip()},350)};
  [mb,panel].forEach(el=>{el.addEventListener('pointerenter',enter);el.addEventListener('pointerleave',leave)});
  // a click right after the hover opened it would close it again: let that one go
  document.addEventListener('click',e=>{if(mine||!mb.contains(e.target))return;if(isOpen()&&Date.now()-hovAt<700){e.stopPropagation();e.preventDefault()}},true)}}
