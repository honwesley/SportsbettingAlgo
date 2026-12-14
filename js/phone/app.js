// Sports Algo phone site: what makes it feel like an app (every m/ page; loads after js/phone/ui.js).
//  · Offline: registers m/sw.js, and says so when the phone goes offline (the last scores still show).
//  · Pull down at the top of a page to refresh it (each page sets PH.refresh to a function that reloads its data).
//  · Swipe left or right to move between the bottom tabs; on a game or team page, swipe right to go back.
//  · Tap the tab you're on to glide back to the top. A short buzz on the phones that allow it.
//  · Home screen: a one-time card that shows how to add Sports Algo to the home screen (PH.install for the More tab).
//  · PH.toast(text): a short message above the tab bar.
{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(standalone())document.documentElement.classList.add('ph-app');

// ---------- offline: the service worker ----------
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}

// ---------- a short buzz (Android vibrates; iPhone gets the tick that its switches make) ----------
let sw=null;
PH.buzz=()=>{try{if(navigator.vibrate){navigator.vibrate(8);return}
 if(iOS){if(!sw){sw=document.createElement('label');sw.className='ph-hap';sw.setAttribute('aria-hidden','true');sw.innerHTML='<input type="checkbox" switch tabindex="-1">';document.body.append(sw)}sw.click()}}catch(e){}};

// ---------- toast ----------
let tt=0;
PH.toast=(text,ms=2400)=>{let t=document.querySelector('.ph-toast');if(!t){t=document.createElement('div');t.className='ph-toast';t.setAttribute('role','status');document.body.append(t)}
 t.textContent=text;t.classList.add('in');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('in'),ms)};
addEventListener('offline',()=>PH.toast('You\'re offline. Showing the last scores saved on this phone.',4000));
addEventListener('online',()=>{PH.toast('Back online');if(PH.refresh)PH.refresh()});

// iPhone only shows :active (the press state) when the page listens for touches
document.addEventListener('touchstart',()=>{},{passive:true});

// ---------- the header gets a shadow once the page scrolls ----------
{const top=document.querySelector('.ph-top');let on=false;const f=()=>{const s=scrollY>4;if(s!==on){on=s;top&&top.classList.toggle('is-scrolled',s)}};addEventListener('scroll',f,{passive:true});f()}

// ---------- the glass pill behind the open tab; it slides to the tab you pick ----------
{const bar=document.querySelector('.ph-tabs');if(bar){const pill=document.createElement('i');pill.className='ph-pill';pill.setAttribute('aria-hidden','true');bar.prepend(pill);
 const A=[...bar.querySelectorAll('a')],place=()=>{const i=A.findIndex(a=>a.classList.contains('on'));pill.hidden=i<0;if(i>=0)bar.style.setProperty('--ti',i)};
 place();addEventListener('hashchange',()=>setTimeout(place));addEventListener('ph-view',place);new MutationObserver(place).observe(bar,{subtree:true,attributes:true,attributeFilter:['class']});
 // press: the pill jumps to the tab under your thumb right away (the page follows)
 bar.addEventListener('pointerdown',e=>{const a=e.target.closest('a');if(!a)return;const i=A.indexOf(a);if(i>=0){bar.style.setProperty('--ti',i);pill.hidden=false;bar.classList.add('is-press')}});
 addEventListener('pointerup',()=>bar.classList.remove('is-press'));addEventListener('pointercancel',()=>{bar.classList.remove('is-press');place()})}}

// ---------- tap the tab you're on: back to the top ----------
document.querySelector('.ph-tabs')?.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;PH.buzz();
 if(a.classList.contains('on')&&a.dataset.v&&!document.getElementById(a.dataset.v).hidden){e.preventDefault();scrollTo({top:0,behavior:calm?'auto':'smooth'})}});

// ---------- gestures: pull to refresh, swipe between tabs, swipe back ----------
const main=document.querySelector('.ph-main');
const ptr=document.createElement('div');ptr.className='ph-ptr';ptr.setAttribute('aria-hidden','true');
ptr.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="42 100"/></svg>';
document.body.append(ptr);
const TABS=[...document.querySelectorAll('.ph-tabs a[data-v]')];
const sub=!TABS.length; // a game or team page: swipe right goes back
const back=()=>{const b=document.querySelector('.ph-back');if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1)history.back();else if(b)location.href=b.href};
function neighbor(d){const i=TABS.findIndex(a=>a.classList.contains('on'));const n=TABS[i+d];return n||null}
const view=()=>sub?main:document.querySelector('.ph-view:not([hidden])');
// a touch that starts on something that scrolls or slides sideways itself is left alone
function sideways(el){for(let n=el;n&&n!==document.body;n=n.parentElement){
 if(n.matches&&n.matches('.pg-day,input,select,textarea,button.ph-sec-btn,.ph-sec-menu,.ph-sheet,[data-noswipe]'))return true;
 if(n.scrollWidth>n.clientWidth+2){const o=getComputedStyle(n).overflowX;if(o==='auto'||o==='scroll')return true}}return false}
const menuOpen=()=>{const m=document.getElementById('secMenu');return m&&!m.hidden};
let T=null,busy=false;
const PULL=64,W=()=>innerWidth;
function setPull(p){ptr.style.transform=`translate(-50%,${p}px) rotate(${p*5}deg)`;ptr.style.opacity=Math.min(1,p/PULL);ptr.classList.toggle('ready',p>=PULL)}
addEventListener('touchstart',e=>{if(e.touches.length>1||menuOpen()){T=null;return}const t=e.touches[0];
 T={x:t.clientX,y:t.clientY,t:performance.now(),mode:null,dx:0,dy:0,top:scrollY<=0,skip:sideways(e.target)||t.clientX<16||t.clientX>W()-16,ready:false}},{passive:true});
addEventListener('touchmove',e=>{if(!T)return;const t=e.touches[0];T.dx=t.clientX-T.x;T.dy=t.clientY-T.y;
 if(!T.mode){if(Math.abs(T.dx)<10&&Math.abs(T.dy)<10)return;
  if(Math.abs(T.dy)>Math.abs(T.dx)*1.2)T.mode=T.top&&T.dy>0&&!busy&&PH.refresh?'pull':'none';
  else T.mode=!T.skip&&Math.abs(T.dx)>Math.abs(T.dy)*1.4&&(sub?T.dx>0:true)?'swipe':'none';
  if(T.mode==='swipe'){T.el=view();if(T.el)T.el.style.transition='none'}}
 if(T.mode==='pull'){const p=Math.max(0,Math.min(110,T.dy*.5));setPull(p);if(p>=PULL&&!T.ready){T.ready=true;PH.buzz()}else if(p<PULL)T.ready=false}
 else if(T.mode==='swipe'&&T.el){const has=sub?T.dx>0:!!neighbor(T.dx<0?1:-1),k=has?.55:.18;
  T.el.style.transform=`translateX(${T.dx*k}px)`;T.el.style.opacity=String(1-Math.min(.5,Math.abs(T.dx*k)/W()))}},{passive:true});
async function refresh(){busy=true;ptr.classList.add('spin');ptr.style.transform='translate(-50%,'+PULL+'px)';ptr.style.opacity='1';
 try{await Promise.all([Promise.resolve(PH.refresh&&PH.refresh()),new Promise(r=>setTimeout(r,650))])}catch(e){}
 ptr.classList.remove('spin','ready');ptr.style.transition='transform .3s var(--ease,ease),opacity .3s';setPull(0);
 setTimeout(()=>{ptr.style.transition='';busy=false},320)}
addEventListener('touchend',()=>{if(!T)return;const s=T;T=null;
 if(s.mode==='pull'){if(s.ready)refresh();else{ptr.style.transition='transform .25s,opacity .25s';setPull(0);setTimeout(()=>ptr.style.transition='',260)}return}
 if(s.mode!=='swipe'||!s.el)return;const el=s.el,v=Math.abs(s.dx)/Math.max(1,performance.now()-s.t);
 const go=Math.abs(s.dx)>W()*.22||(Math.abs(s.dx)>40&&v>.45);
 const n=sub?null:neighbor(s.dx<0?1:-1);
 if(go&&(sub||n)){PH.buzz();el.style.transition='transform .16s ease-in,opacity .16s ease-in';el.style.transform=`translateX(${s.dx<0?-1:1}${Math.round(W()*.35)}px)`;el.style.opacity='0';
  setTimeout(()=>{el.style.transition='';el.style.transform='';el.style.opacity='';if(sub)back();else location.hash=n.getAttribute('href')},150)}
 else{el.style.transition='transform .28s var(--ease,ease),opacity .28s';el.style.transform='';el.style.opacity='';setTimeout(()=>{el.style.transition=''},300)}});
addEventListener('touchcancel',()=>{if(T&&T.el){T.el.style.transform='';T.el.style.opacity=''}if(T&&T.mode==='pull')setPull(0);T=null});

// ---------- add to the home screen ----------
let promptEv=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEv=e;card()});
addEventListener('appinstalled',()=>{promptEv=null;closeCard();PH.toast('Sports Algo is on your home screen')});
const SHARE='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// where the phone stands: 'app' (opened from the home screen), 'prompt' (Android can install it with one tap), 'ios', or ''
PH.installState=()=>standalone()?'app':promptEv?'prompt':iOS?'ios':'';
PH.install=async()=>{if(promptEv){promptEv.prompt();try{await promptEv.userChoice}catch(e){}promptEv=null;closeCard();return}openCard(true)};
function closeCard(){const c=document.querySelector('.ph-sheet');if(!c)return;c.classList.remove('in');setTimeout(()=>c.remove(),300)}
function openCard(force){if(standalone()||document.querySelector('.ph-sheet'))return;const st=PH.installState();if(!st)return;
 const c=document.createElement('div');c.className='ph-sheet';c.setAttribute('role','dialog');c.setAttribute('aria-label','Add Sports Algo to your home screen');
 c.innerHTML=`<img src="../img/icon-192.png" alt="" width="44" height="44"><div><b>Get the app</b><p>${st==='prompt'?'Install Sports Algo: it opens full screen from your home screen, like any app.':`Tap ${SHARE} <b>Share</b> below, then <b>Add to Home Screen</b>. It opens full screen, like any app.`}</p></div>
  ${st==='prompt'?'<button type="button" class="ph-sheet-go">Install</button>':''}<button type="button" class="ph-sheet-x" aria-label="Not now">✕</button>`;
 c.addEventListener('click',e=>{if(e.target.closest('.ph-sheet-go'))PH.install();else if(e.target.closest('.ph-sheet-x')){try{localStorage.setItem('sa-a2hs','no')}catch(err){}closeCard()}});
 document.body.append(c);requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('in')));if(force)setTimeout(closeCard,12e3)}
// shown once, on the second visit to the phone home page, and never again once closed
function card(){if(sub||standalone())return;let n=0;try{if(localStorage.getItem('sa-a2hs'))return;n=+(localStorage.getItem('sa-visits')||0)}catch(e){return}if(n>=2)setTimeout(()=>openCard(false),2500)}
if(!sub){try{localStorage.setItem('sa-visits',String(+(localStorage.getItem('sa-visits')||0)+1))}catch(e){}card()}
}
