// Sports Algo: the College Football Playoff bracket (12 teams, 2026-27).
// The field and dates are the committee's (set Dec 6, 2026). Games, scores, lines and bowl names come live
// from ESPN's college football postseason schedule; winners move on by themselves. Click a game to open it
// in the lab, or switch to Make your picks and click teams to fill in the rest of the bracket yourself.
{
const $=id=>document.getElementById(id);
const esc=GL.esc;

// ---------- header menu and theme (shared settings with the lab, localStorage 'lll') ----------
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const writeS=patch=>{const s=Object.assign(readS(),patch);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};
let ST=Object.assign({fmt:'prob',mode:'book',theme:'dark'},readS());
const SUN='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
const MOON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
function pressed(){
 document.querySelectorAll('#fmts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===ST.fmt));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===ST.mode));
 const L=ST.theme==='light',b=$('themeBtn');b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 $('hsum').textContent=`${{prob:'Prob %',am:'American',dec:'Decimal'}[ST.fmt]||'Prob %'} · ${ST.mode==='yn'?'Yes / No':'Sportsbook'}`;
 $('hsum').title='Change the odds format or market style (used when you open the lab)'}
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){ST=writeS({fmt:b.dataset.f});pressed()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){ST=writeS({mode:b.dataset.m});pressed()}});
$('themeBtn').addEventListener('click',()=>{ST=writeS({theme:ST.theme==='light'?'dark':'light'});pressed()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();

// ---------- the field: seeds 1-4 have byes; 5-8 host the first round ----------
const SEEDS={
 1:{id:'61',loc:'Georgia',name:'Bulldogs',abbr:'UGA',rec:'12-1',how:'SEC champion'},
 2:{id:'254',loc:'Utah',name:'Utes',abbr:'UTAH',rec:'13-0',how:'Big 12 champion'},
 3:{id:'87',loc:'Notre Dame',name:'Fighting Irish',abbr:'ND',rec:'11-1',how:'At-large'},
 4:{id:'154',loc:'Wake Forest',name:'Demon Deacons',abbr:'WAKE',rec:'12-1',how:'ACC champion'},
 5:{id:'251',loc:'Texas',name:'Longhorns',abbr:'TEX',rec:'10-3',how:'At-large'},
 6:{id:'2633',loc:'Tennessee',name:'Volunteers',abbr:'TENN',rec:'10-2',how:'At-large'},
 7:{id:'2390',loc:'Miami',name:'Hurricanes',abbr:'MIA',rec:'11-2',how:'At-large'},
 8:{id:'252',loc:'BYU',name:'Cougars',abbr:'BYU',rec:'10-2',how:'At-large'},
 9:{id:'84',loc:'Indiana',name:'Hoosiers',abbr:'IU',rec:'11-2',how:'Big Ten champion'},
 10:{id:'2641',loc:'Texas Tech',name:'Red Raiders',abbr:'TTU',rec:'11-2',how:'At-large'},
 11:{id:'2294',loc:'Iowa',name:'Hawkeyes',abbr:'IOWA',rec:'10-2',how:'At-large'},
 12:{id:'68',loc:'Boise State',name:'Broncos',abbr:'BOIS',rec:'11-2',how:'Pac-12 champion'}};
// a = top row (the away team / the winner coming in), h = bottom row (the host or higher seed). Times are Pacific.
const SLOTS=[
 {k:'r1a',rd:0,row:0,a:{seed:9},h:{seed:8},t:'2026-12-18T17:00:00-08:00',where:'at BYU'},
 {k:'r1b',rd:0,row:1,a:{seed:12},h:{seed:5},t:'2026-12-19T12:30:00-08:00',where:'at Texas'},
 {k:'r1c',rd:0,row:2,a:{seed:11},h:{seed:6},t:'2026-12-19T09:00:00-08:00',where:'at Tennessee'},
 {k:'r1d',rd:0,row:3,a:{seed:10},h:{seed:7},t:'2026-12-19T16:30:00-08:00',where:'at Miami'},
 {k:'qa',rd:1,row:0,a:{from:'r1a'},h:{seed:1},t:'2027-01-01T13:00:00-08:00'},
 {k:'qb',rd:1,row:1,a:{from:'r1b'},h:{seed:4},t:'2027-01-01T17:00:00-08:00'},
 {k:'qc',rd:1,row:2,a:{from:'r1c'},h:{seed:3},t:'2027-01-01T09:00:00-08:00'},
 {k:'qd',rd:1,row:3,a:{from:'r1d'},h:{seed:2},t:'2026-12-30T16:30:00-08:00'},
 {k:'sa',rd:2,row:.5,a:{from:'qa'},h:{from:'qb'},t:'2027-01-14T16:30:00-08:00'},
 {k:'sb',rd:2,row:2.5,a:{from:'qc'},h:{from:'qd'},t:'2027-01-15T16:30:00-08:00'},
 {k:'f',rd:3,row:1.5,a:{from:'sa'},h:{from:'sb'},t:'2027-01-25T16:30:00-08:00',noTime:true,where:'Las Vegas'}];
const BY=Object.fromEntries(SLOTS.map(s=>[s.k,s]));
const ROUNDS=[['First Round','Dec 18–19'],['Quarterfinals','Dec 30 – Jan 1'],['Semifinals','Jan 14–15'],['Championship','Jan 25 · Las Vegas']];
const RD_NOTE=[/first round/i,/quarterfinal/i,/semifinal/i,/championship/i];

// ---------- state ----------
const PK='sa-cfp-picks';
const B={ev:[],src:'',err:false,mode:'lab',picks:(()=>{try{return JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){return{}}})(),hl:null};
const savePicks=()=>{try{localStorage.setItem(PK,JSON.stringify(B.picks))}catch(e){}};
const nrm=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9]+/g,' ').trim();
const same=(t,u)=>!!t&&!!u&&((t.id&&u.id&&String(t.id)===String(u.id))||(nrm(t.loc)&&nrm(t.loc)===nrm(u.loc)));
const seedOfTeam=t=>{for(const[s,x]of Object.entries(SEEDS))if(same(x,t))return +s;return null};
const day=iso=>Math.round(Date.parse(iso)/864e5);

// the ESPN game for a slot: both teams match, or (before the teams are known) the round's note and date
function eventFor(s,a,h){const E=B.ev;
 if(a&&h){const x=E.find(g=>(same(g.a,a)&&same(g.h,h))||(same(g.a,h)&&same(g.h,a)));if(x)return x}
 const near=E.filter(g=>Math.abs(day(g.t)-day(s.t))<=1);
 const one=a||h;if(one){const x=near.find(g=>same(g.a,one)||same(g.h,one));if(x)return x}
 const tagged=near.filter(g=>RD_NOTE[s.rd].test(g.note)&&!SLOTS.some(o=>o!==s&&o.rd===s.rd&&o._ev===g));
 if(tagged.length===1)return tagged[0];
 if(s.rd>=2){const x=tagged.find(g=>Math.abs(Date.parse(g.t)-Date.parse(s.t))<3*36e5);if(x)return x}
 return null}
// put an ESPN team's live record onto our team, keeping the seed
const withLive=(t,g)=>{if(!t)return null;const u=g?[g.a,g.h].find(x=>same(x,t)):null;return Object.assign({},t,u?{id:u.id||t.id,rec:u.rec||t.rec,abbr:u.abbr||t.abbr,c:u.c,alt:u.alt,rank:u.rank}:{})};
// work the bracket out from left to right: real results first, then your picks
function resolve(){const R={};
 for(const s of SLOTS){const side=x=>{if(x.seed)return Object.assign({seed:x.seed},SEEDS[x.seed]);const p=R[x.from];return p&&p.win?Object.assign({},p[p.win],{picked:p.picked||p[p.win].picked}):null};
  let a=side(s.a),h=side(s.h);s._ev=null;const g=eventFor(s,a&&!a.picked?a:null,h&&!h.picked?h:null);s._ev=g;
  // ESPN knows who is in the game: use its teams when ours aren't decided yet
  if(g){for(const t of[g.a,g.h]){if(!t||!t.loc||/^tbd$/i.test(t.abbr||t.loc))continue;const sd=seedOfTeam(t);if(!sd)continue;const tt=Object.assign({seed:sd},SEEDS[sd]);
   // a team belongs on the side whose earlier game it played in
   const fits=x=>x.from&&R[x.from]&&(same(R[x.from].a,tt)||same(R[x.from].h,tt));
   if(fits(s.a)&&(!a||a.picked))a=tt;else if(fits(s.h)&&(!h||h.picked))h=tt}}
  a=withLive(a,g);h=withLive(h,g);
  let win=null,real=false,sa=null,sh=null;
  if(g&&(g.st==='in'||g.st==='post')&&g.a.score!=null){const ga=a&&same(g.a,a);sa=ga?g.a.score:g.h.score;sh=ga?g.h.score:g.a.score}
  if(g&&g.st==='post'&&sa!=null&&sa!==sh&&a&&h){win=sa>sh?'a':'h';real=true}
  const pk=B.picks[s.k];
  if(!win&&a&&h&&pk){if(same(a,pk))win='a';else if(same(h,pk))win='h'}
  R[s.k]={s,a,h,g,win,real,sa,sh,picked:!real&&!!win}}
 return R}

// ---------- drawing ----------
const W=272,BH=120,GX=64,GY=28,TOP=0;
const X=rd=>rd*(W+GX),Y=row=>TOP+row*(BH+GY);
const fmtWhen=(s,g)=>{const t=g?g.t:s.t;const d=new Date(t);const dd=d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});return s.noTime&&!g?dd:`${dd}, ${d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`};
function row(r,side){const t=r[side],s=r.s,lose=r.win&&r.win!==side,won=r.win===side,sc=side==='a'?r.sa:r.sh;
 if(!t){const src=s[side].from?BY[s[side].from]:null;return `<div class="bk-t tbd"><span class="bk-sh" aria-hidden="true"></span><span class="bk-nm">TBD</span><small>${src?`Winner of ${esc(teamsTxt(src.k))}`:''}</small></div>`}
 const[c1,c2]=GL.colors(t,'cfb'),g=r.g,o=g&&g.o,ml=o?(same(t,g.h)?o.mlH:o.mlA):null;
 const tail=sc!=null?`<span class="bk-sc${won?' w':''}">${sc}</span>`:ml&&GL.amTxt(ml)?`<span class="bk-ml">${esc(GL.amTxt(ml))}</span>`:'';
 const pick=B.mode==='pick'&&r.a&&r.h&&!r.real;
 return `<${pick?'button type="button"':'div'} class="bk-t${lose?' lose':''}${won?' won':''}${won&&r.picked?' pk':''}" data-tm="${esc(t.id)}"${pick?` data-pick="${s.k}:${side}" aria-pressed="${won}" aria-label="Pick ${esc(t.loc)} to win"`:''}><span class="chip"><i style="background:${esc(c1)}"></i><i style="background:${esc(c2)}"></i></span><b class="bk-sd">${t.seed||''}</b><span class="bk-nm">${esc(t.loc)}</span><small>${esc(t.rec||'')}</small>${won&&r.picked?'<em class="bk-pk" title="Your pick">pick</em>':''}${tail}</${pick?'button':'div'}>`}
const teamsTxt=k=>{const s=BY[k];const nm=x=>x.seed?SEEDS[x.seed].loc:'TBD';return s.rd===0?`${nm(s.a)} / ${nm(s.h)}`:({qa:'QF 1',qb:'QF 2',qc:'QF 3',qd:'QF 4',sa:'Semi 1',sb:'Semi 2'})[k]||k};
function box(r){const s=r.s,g=r.g,ph=g?GL.phase(g,'cfb'):'pre',ev=g?GL.special(g,'cfb'):null;
 const st=g&&g.st==='in'?`<span class="st st-${ph}"><i class="ldot" aria-hidden="true"></i>${esc(GL.status(g))}</span>`:g&&g.st==='post'?`<span class="st st-final">Final</span>`:`<span>${esc(fmtWhen(s,g))}</span>`;
 const where=ev&&s.rd>0?`<em class="gm-ev ev-${ev.k}" title="${esc(ev.full)}">${GL.evIcon(ev.k)}<span>${esc(ev.short.replace(/^CFP\s+(First Round|Quarterfinal|Semifinal|National Championship)\s*·?\s*/i,'')||ev.short)}</span></em>`:s.where?`<span class="bk-w">${esc(s.where)}</span>`:'';
 const o=g&&g.o,ln=[];if(o){const sh=GL.num(o.spH);if(isFinite(sh)&&r.a&&r.h){const fav=sh<0?g.h:g.a;ln.push(sh===0?'Pick':`${esc(fav.abbr||fav.loc)} −${Math.abs(sh)}`)}if(isFinite(GL.num(o.tot)))ln.push(`O/U ${GL.num(o.tot)}`)}
 const can=!!(r.a&&r.h)||!!g,lab=B.mode==='lab';
 return `<div class="bk-g rd${s.rd}${r.real?' done':''}${g&&g.st==='in'?' is-live':''}" data-k="${s.k}" style="left:${X(s.rd)}px;top:${Y(s.row)}px;width:${W}px;height:${BH}px">
  <${lab&&can?'button type="button"':'div'} class="bk-b ph-${ph}${lab&&can?' go':''}" data-k="${s.k}"${lab&&can?` aria-label="Open ${esc(r.a?r.a.loc:'TBD')} vs ${esc(r.h?r.h.loc:'TBD')} in the lab"`:''}>
   <div class="bk-top">${st}${where}</div>${row(r,'a')}${row(r,'h')}
   <div class="bk-ft">${ln.length?`<span>${ln.join(' · ')}</span>`:''}${lab?(can?'<span class="bk-go">Open in lab ›</span>':'<span class="bk-wait">Waiting on the winners</span>'):''}</div>
  </${lab&&can?'button':'div'}></div>`}
// connectors: first round straight across to its quarterfinal; later rounds elbow into the game they feed
function lines(){const mid=s=>Y(s.row)+BH/2,L=[];
 for(const s of SLOTS)for(const x of[s.a,s.h]){if(!x.from)continue;const p=BY[x.from],x1=X(p.rd)+W,y1=mid(p),x2=X(s.rd),y2=mid(s)+(x===s.a?-BH/5:BH/5),xm=x1+GX/2;
  L.push({d:s.rd===1?`M${x1} ${y1}H${x2}`:`M${x1} ${y1}H${xm}V${y2}H${x2}`,k:x.from})}
 return L}
function render(){const R=resolve(),tw=X(3)+W,th=Y(3)+BH;
 const champ=R.f.win?R.f[R.f.win]:null;
 $('bkOut').innerHTML=`<div class="bk-rds" style="width:${tw}px">${ROUNDS.map((r,i)=>`<div style="left:${X(i)}px;width:${W}px"><b>${r[0]}</b><small>${r[1]}</small></div>`).join('')}</div>
  <div class="bk-field" style="width:${tw}px;height:${th}px">
   <svg class="bk-ln" width="${tw}" height="${th}" aria-hidden="true">${lines().map(l=>`<path d="${l.d}" class="${R[l.k].win?'on':''}${R[l.k].picked?' pk':''}"/>`).join('')}</svg>
   ${SLOTS.map(s=>box(R[s.k])).join('')}
   ${champ?`<div class="bk-champ${R.f.picked?' pk':''}" style="left:${X(3)}px;top:${Y(1.5)+BH+16}px;width:${W}px"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span>${R.f.picked?'Your champion':'National champion'}</span><b>${esc(champ.loc)}</b></div>`:''}
  </div>`;
 B.R=R;hl(B.hl);
 const nPk=Object.keys(B.picks).length,live=SLOTS.filter(s=>R[s.k].g&&R[s.k].g.st==='in').length,done=SLOTS.filter(s=>R[s.k].real).length;
 $('bkSum').textContent=[B.err?"Couldn't reach ESPN, so this is the bracket as it was set (no scores or lines). Open the site from your folder or GitHub to load them.":B.src,live?`${live} game${live>1?'s':''} on now`:'',done?`${done} of 11 games final`:'',B.mode==='pick'?(nPk?`${nPk} pick${nPk>1?'s':''} made`:'Click a team to pick it'):''].filter(Boolean).join(' · ');
 $('bkClear').hidden=!nPk;
 document.querySelectorAll('#bkMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===B.mode))}
// hover a team: light up its path through the bracket
function hl(id){B.hl=id;const F=$('bkOut');F.classList.toggle('hl-on',!!id);F.querySelectorAll('.bk-t[data-tm]').forEach(e=>e.classList.toggle('hl',!!id&&e.dataset.tm===id))}
$('bkOut').addEventListener('mouseover',e=>{const t=e.target.closest('.bk-t[data-tm]');hl(t?t.dataset.tm:null)});
$('bkOut').addEventListener('mouseleave',()=>hl(null));
$('bkOut').addEventListener('click',e=>{
 const p=e.target.closest('[data-pick]');if(p){e.stopPropagation();const[k,side]=p.dataset.pick.split(':'),r=B.R[k],t=r[side];if(!t)return;
  if(B.picks[k]&&same(B.picks[k],t))delete B.picks[k];else B.picks[k]={id:t.id,loc:t.loc};
  // a changed pick drops later picks that depended on the team it replaced
  for(let i=0;i<4;i++){const R=resolve();for(const s of SLOTS){const q=B.picks[s.k];if(q&&!(same(R[s.k].a,q)||same(R[s.k].h,q)))delete B.picks[s.k]}}
  savePicks();render();return}
 const b=e.target.closest('.bk-b.go');if(!b)return;const r=B.R[b.dataset.k];open(r,b)});
function open(r,b){const s=r.s;let g=r.g;
 if(!g){const T=t=>({id:t.id,loc:t.loc,name:t.name,abbr:t.abbr,c:'',alt:'',rank:null,score:null,win:false,rec:t.rec||''});
  g={id:'x-cfp-'+s.k,t:s.t,st:'pre',sd:'',clock:'',per:0,half:false,a:T(r.a),h:T(r.h),o:null,neutral:s.rd>0,note:`College Football Playoff ${ROUNDS[s.rd][0]}`,ssn:3}}
 b.classList.add('on');const op=b.querySelector('.bk-go');if(op)op.textContent='Opening…';writeS({sport:'cfb'});GL.sendToLab('cfb',g)}
$('bkMode').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(!b)return;B.mode=b.dataset.m;render()});
$('bkClear').addEventListener('click',()=>{B.picks={};savePicks();render()});

// ---------- ESPN: the whole postseason in one request (falls back to one request per game day) ----------
const URL='https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?seasontype=3&groups=80&limit=300&dates=20261215-20270131';
async function load(fresh){
 try{const r=await fetch(URL,{cache:fresh?'no-store':'default'});if(!r.ok)throw new Error('HTTP '+r.status);B.ev=GL.parse(await r.json());B.err=false}
 catch(e){const days=[...new Set(SLOTS.map(s=>ptKey(s.t)))];let got=[],ok=0;
  await Promise.all(days.map(async d=>{try{const r=await GL.fetchDay('cfb',d,undefined,fresh);if(r.src==='live')ok++;got.push(...r.games)}catch(x){}}));
  B.ev=got;B.err=!ok}
 B.src=B.err?'':'Live from ESPN · lines from DraftKings';render()}
render();load();
// while a playoff game is on, refresh every 30 seconds
setInterval(()=>{if(!document.hidden&&B.R&&SLOTS.some(s=>{const g=B.R[s.k].g;return g&&(g.st==='in'||(g.st==='pre'&&Date.parse(g.t)-Date.now()<6e4))}))load(true)},30000);
}
