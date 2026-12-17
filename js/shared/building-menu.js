// Sports Algo Building Site header: same format as main site (profile pill + hamburger menu),
// but the menu only has Analysts, Test Models, Strategies, Information, Profile. Compact, no overlap.
(()=>{const header=document.querySelector('header.top');if(!header||header.dataset.bm)return;header.dataset.bm='1';
const nav=header.querySelector('.hnav')||header;
// base path: robinhood-fees/ sits one folder down
const base=/\/robinhood-fees\//.test(location.pathname)?'../':'';
const page=(location.pathname.split('/').pop()||'').toLowerCase();
const curTest=page==='test-models.html'||page.startsWith('test-model');
const curStrat=page==='strategies.html';
const curInfo=page==='information.html'||/\/robinhood-fees\//.test(location.pathname);
// profile name from stored profile/premium (no bet tracker on building pages)
let name='Profile';try{const p=JSON.parse(localStorage.getItem('sa-profile')||'null');if(p&&(p.name||p.premiumName))name=String(p.name||p.premiumName).slice(0,25);
 else{const s=JSON.parse(localStorage.getItem('sa-premium')||'null');if(s&&s.name)name=String(s.name).slice(0,25)}}catch(e){}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ini=name==='Profile'?'':name.trim().split(/\s+/).slice(0,2).map(w=>w[0].toUpperCase()).join('');
const st=document.createElement('style');st.id='bm-style';st.textContent=
'header.top .hnav{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0;margin-left:auto}'+
'.bm-menu{position:fixed;top:62px;right:10px;z-index:1000;width:min(260px,92vw);box-sizing:border-box;padding:6px;border-radius:12px;background:#06231f;border:1px solid rgba(20,184,166,.55);box-shadow:0 14px 36px rgba(0,0,0,.5);opacity:1!important;transform:none!important;visibility:visible!important;pointer-events:auto}'+'.bm-menu[hidden]{display:none!important}'+'@media(max-width:640px){.bm-menu{top:56px;right:6px}}'+
'.bm-menu a{display:block;padding:9px 11px;border-radius:9px;color:#e6fffa;text-decoration:none;line-height:1.25}'+
'.bm-menu a b{display:block;font-size:14px}.bm-menu a span{display:block;font-size:12px;opacity:.72;margin-top:1px}'+
'.bm-menu a:hover,.bm-menu a:focus-visible{background:rgba(20,184,166,.22);outline:none}'+
'.bm-menu a[aria-current=page]{background:rgba(20,184,166,.3);box-shadow:inset 0 0 0 1px #14b8a6}'+
'header.top{position:relative}header.top .brand{min-width:0}header.top .brand span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'@media(max-width:640px){header.top .brand span{font-size:15px}header.top .hprof .mp-t{display:none}}';
document.head.appendChild(st);
const badge=nav.querySelector(':scope > .sa-premium-badge');
nav.innerHTML=
`<a class="hprof" href="${base}profile.html" id="mprof" aria-label="${esc(name)} profile"><span class="mp-av${ini?' ini':''}" id="mpAv" aria-hidden="true">${esc(ini)}</span><span class="mp-t"><b id="mpName">${esc(name)}</b><span class="mp-pl" id="mpPl" hidden></span></span></a>`+
`<button type="button" class="menu-btn" id="menuBtn" aria-controls="menu" aria-expanded="false" aria-haspopup="true" aria-label="Menu" title="Menu"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`+
`<div class="menu bm-menu" id="menu" hidden role="menu" aria-label="Building Site menu">`+
`<a href="${base}analysts.html" role="menuitem"${page==='analysts.html'?' aria-current="page"':''}><b>Analysts</b><span>Mod models with an edge</span></a>`+
`<a href="${base}test-models.html" role="menuitem"${curTest?' aria-current="page"':''}><b>Test Models</b><span>Wesley forward tests</span></a>`+
`<a href="${base}strategies.html" role="menuitem"${curStrat?' aria-current="page"':''}><b>Strategies</b><span>Mod-only strategy docs</span></a>`+
`<a href="${base}information.html" role="menuitem"${curInfo?' aria-current="page"':''}><b>Information</b><span>Fees and reference tools</span></a>`+
`<a href="${base}profile.html" role="menuitem"><b>Profile</b><span>Your profile and bets</span></a></div>`;
if(badge)nav.insertBefore(badge,nav.firstChild);
const btn=nav.querySelector('#menuBtn'),menu=nav.querySelector('#menu');
const close=()=>{menu.hidden=true;menu.classList.remove('open');btn.setAttribute('aria-expanded','false')};
btn.addEventListener('click',e=>{e.stopPropagation();const open=menu.hidden;menu.hidden=!open;menu.classList.toggle('open',open);btn.setAttribute('aria-expanded',String(open));if(open){const f=menu.querySelector('a[aria-current=page]')||menu.querySelector('a');if(f)f.focus()}});
menu.addEventListener('click',e=>{if(e.target.closest('a'))close()});
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==btn)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();btn.focus()}});
})();
