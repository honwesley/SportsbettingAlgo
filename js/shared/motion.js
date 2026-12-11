// Sports Algo: motion for every page. Pages slide and fade into each other (the browser's view transitions where it
// has them, a quick fade otherwise); new cards and rows ease in once (not on every refresh); panels, popups and
// dropdowns that open fade up; numbers that change give a short glow; light/dark crossfades. Nothing moves for
// people who ask their system for less motion.
(()=>{if(window.__saMotion)return;window.__saMotion=1;
const R=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const VT=!!(window.CSS&&CSS.supports&&CSS.supports('view-transition-name: none'))&&'onpagereveal'in window;
R.classList.add('sa-m');if(calm)R.classList.add('sa-calm');
// ---------- going to another page ----------
// with cross-document view transitions (Chrome, Edge, Safari 18.2+) the CSS does it all; otherwise fade out, then go
if(!VT&&!calm){
 R.classList.add('sa-enter');addEventListener('pageshow',()=>{R.classList.remove('sa-leave');requestAnimationFrame(()=>R.classList.add('sa-entered'))});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(a.target&&a.target!=='_self'||a.hasAttribute('download'))return;let u;try{u=new URL(a.href,location.href)}catch(x){return}
  if(u.origin!==location.origin||u.pathname===location.pathname&&u.search===location.search)return; // other sites and #links: as usual
  e.preventDefault();R.classList.add('sa-leave');setTimeout(()=>{location.href=u.href},170)});}
// the header keeps its place while the page under it changes
// ---------- cards and sections: on screen when the page opens → a soft fade; further down → revealed as you scroll ----------
const SEL='.gm-w,.go-card,.panel,.hm-hero,.sd-c,.mt-card,.tm-hero';
const SKIP='.sa-noanim,.cal-pop,.hg-pop,.menu';
let n=0,t0=0,gone=new Set();
const keyOf=el=>{const c=el.querySelector&&el.querySelector('[data-id]'),id=el.dataset.id||el.dataset.gid||(c&&c.dataset.id)||el.id;return id?el.className.split(' ')[0]+':'+id:null};
const AT=new Map(); // key → when its entrance started and its delay
const ST=new Map(); // key → 'wait' (below the fold, not shown yet) or 'done'
const io='IntersectionObserver'in window?new IntersectionObserver(es=>{let k=0;es.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left).forEach(e=>{const el=e.target;io.unobserve(el);
  const d=Math.min(k++,8)*60;el.style.setProperty('--sa-d',d+'ms');el.classList.add('sa-rv-in');const key=keyOf(el);if(key){ST.set(key,'done');AT.set(key,{t:performance.now(),d})}})},{rootMargin:'0px 0px -8% 0px',threshold:.08}):null;
function intro(el){if(calm||el.__saSeen||el.closest(SKIP))return;el.__saSeen=1;const k=keyOf(el);
 // the same card redrawn (a data refresh): keep whatever state the old one was in
 if(k&&gone.has(k)){if(ST.get(k)==='wait'&&io){el.classList.add('sa-rv');io.observe(el);return}
  // redrawn while its entrance is still playing: carry on from where it was
  const a=AT.get(k),now=performance.now();if(a&&now-a.t<a.d+650){el.style.setProperty('--sa-d',(a.d-(now-a.t))+'ms');el.classList.add('sa-fade')}return}
 const r=el.getBoundingClientRect(),inView=r.top<innerHeight-20&&r.bottom>0;
 if(inView||!io){const now=performance.now();if(now-t0>400){n=0;t0=now}el.style.setProperty('--sa-d',Math.min(n++,14)*35+'ms');el.classList.remove('sa-fade');void el.offsetWidth;el.classList.add('sa-fade');if(k){ST.set(k,'done');AT.set(k,{t:now,d:(Math.min(n-1,14))*35})}}
 else{el.classList.add('sa-rv');io.observe(el);if(k)ST.set(k,'wait')}}
const scan=root=>{if(root.nodeType!==1)return;if(root.matches&&root.matches(SEL))intro(root);root.querySelectorAll&&root.querySelectorAll(SEL).forEach(intro)};
// ---------- things that open: fade up ----------
const POP='.menu,.cal-pop,.sd-res,.mm-res,.hg-pop,.lf,.kx,#runBox,#preBox,[role=tabpanel],.tabp,.ld-out,.lp-out,.mt';
function pop(el){if(calm||!el.matches||!el.matches(POP))return;el.classList.remove('sa-pop');void el.offsetWidth;el.classList.add('sa-pop')}
// ---------- numbers that change: a short glow ----------
const NUM='#stats strong,#slip .kv strong,.tm-big b,.pf-kpi b,.mp-pl,.lp-sum b,.sb-pts';
const NUMROOT='#stats,#slip,.tm-rec,#pfKpis,#mprof,#sb';
function glow(root){if(calm||!root.closest||!root.closest(NUMROOT))return;const els=(root.matches&&root.matches(NUM)?[root]:[]).concat([...(root.querySelectorAll?root.querySelectorAll(NUM):[])]);
 els.forEach((el,i)=>{const key=(el.closest('[id]')||document.body).id+'|'+i,txt=el.textContent;const was=glow.m.get(key);glow.m.set(key,txt);
  if(was!=null&&was!==txt){el.classList.remove('sa-glow');void el.offsetWidth;el.classList.add('sa-glow')}})}
glow.m=new Map();
const keysIn=(nodes)=>{const K=new Set();nodes.forEach(x=>{if(x.nodeType!==1)return;const L=x.matches&&x.matches(SEL)?[x]:[];if(x.querySelectorAll)L.push(...x.querySelectorAll(SEL));L.forEach(e=>{const k=keyOf(e);if(k)K.add(k)})});return K};
new MutationObserver(ms=>{const rem=keysIn(ms.flatMap(m=>[...m.removedNodes])),add=keysIn(ms.flatMap(m=>[...m.addedNodes]));
 // the same cards redrawn (a data refresh): keep them still. A different set (another league, day or filter): animate
 gone=rem.size&&rem.size===add.size&&[...add].every(k=>rem.has(k))?rem:new Set();if(!gone.size)add.forEach(k=>ST.delete(k));
 for(const m of ms){
  if(m.type==='attributes'){if(m.attributeName==='hidden'&&!m.target.hidden)pop(m.target);if(m.attributeName==='open'&&m.target.open&&m.target.tagName==='DETAILS'){m.target.classList.remove('sa-open');void m.target.offsetWidth;m.target.classList.add('sa-open')}continue}
  m.addedNodes.forEach(x=>{if(x.nodeType===1){scan(x);if(!x.hidden)pop(x)}});if(m.target&&m.target.nodeType===1)glow(m.target)}})
 .observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
const boot=()=>{scan(document.body);document.querySelectorAll(NUMROOT).forEach(glow)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
// ---------- the header: a shadow once you scroll ----------
const top=()=>{const h=document.getElementById('top')||document.querySelector('header.top');if(h)h.classList.toggle('scrolled',scrollY>4)};addEventListener('scroll',top,{passive:true});top();
// ---------- light/dark: crossfade the whole page ----------
document.addEventListener('click',e=>{const b=e.target.closest('#themeBtn');if(!b||b.__saGo||calm||!document.startViewTransition)return;
 e.stopImmediatePropagation();e.preventDefault();const ev=e.bubbles;document.startViewTransition(()=>{b.__saGo=1;b.dispatchEvent(new MouseEvent('click',{bubbles:ev}));b.__saGo=0})},true);
// ---------- buttons: a ripple where you press ----------
document.addEventListener('pointerdown',e=>{if(calm)return;const b=e.target.closest('.btn,.seg button,.sd-lg button,.mm-chips a,.mm-card,.mm-pages a,.menu-btn,.sl-side button,#ldLeagues button,.tm-sea button,.sd-side button,.lp-lg button');if(!b)return;
 const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*1.6,i=document.createElement('i');i.className='sa-rip';i.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
 if(getComputedStyle(b).position==='static')b.style.position='relative';b.classList.add('sa-ripw');b.appendChild(i);setTimeout(()=>i.remove(),600)},{passive:true});
})();
