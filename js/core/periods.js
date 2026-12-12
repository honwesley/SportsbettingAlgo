// Sports Algo: a game period by period, from ESPN's game summary (the lab's "Game by period" card).
// Each team's points in every quarter, half, period or inning; who scored them (basketball points, hockey goals;
// football and baseball list the scoring plays); and the pregame spread and total checked after every period,
// so nobody has to work out "covering?" or "over?" by hand. Works in the browser (QP) and in Node (tests).
const QP=(()=>{
const FAM={nba:'bb',cbb:'bb',wnba:'bb',nfl:'fb',cfb:'fb',nhl:'hk',mlb:'mlb'};
const fam=sp=>FAM[sp]||'bb';
// what each period is called: Q1..Q4 then OT, OT2; college basketball halves; hockey P1..P3 then OT, SO; innings 1..9, 10..
function label(sp,i,n){const k=i+1,f=fam(sp);
 if(f==='mlb')return String(k);
 const reg=sp==='cbb'?2:f==='hk'?3:4;
 if(k<=reg)return sp==='cbb'?'H'+k:f==='hk'?'P'+k:'Q'+k;
 const ot=k-reg;if(f==='hk'&&sp==='nhl'&&ot>=2&&k===n)return 'SO';return ot===1?'OT':'OT'+ot}
const num=v=>{const n=typeof v==='object'&&v?+v.value:+v;return isFinite(n)?n:0};
function parse(J,sp){const c=(J&&J.header&&J.header.competitions&&J.header.competitions[0])||{},cs=c.competitors||[];
 const side=x=>x.homeAway==='home'?'h':'a',T={};
 cs.forEach(x=>{const t=x.team||{},ls=(x.linescores||[]).map(l=>num(l.displayValue!=null&&l.displayValue!==''?l.displayValue:l.value));
  T[side(x)]={id:String(t.id||x.id||''),abbr:t.abbreviation||'',name:t.shortDisplayName||t.name||t.displayName||'',disp:t.displayName||'',logo:(t.logos&&t.logos[0]&&t.logos[0].href)||t.logo||'',
   ls,tot:x.score!=null&&x.score!==''?num(x.score):ls.reduce((a,b)=>a+b,0),rec:((x.record||[]).find(r=>r.type==='total')||{}).summary||''}});
 if(!T.a||!T.h)return null;
 const n=Math.max(T.a.ls.length,T.h.ls.length);T.a.ls.length<n&&T.a.ls.push(...Array(n-T.a.ls.length).fill(0));T.h.ls.length<n&&T.h.ls.push(...Array(n-T.h.ls.length).fill(0));
 const per=Array.from({length:n},(_,i)=>label(sp,i,n));
 // the pregame line: ESPN's spread is the home team's
 const pc=((J&&J.pickcenter)||[]).find(p=>p&&(isFinite(+p.spread)||isFinite(+p.overUnder)))||null;
 const line=pc?{spread:isFinite(+pc.spread)&&pc.spread!==null?+pc.spread:null,total:isFinite(+pc.overUnder)&&pc.overUnder!==null?+pc.overUnder:null,details:pc.details||'',by:(pc.provider&&pc.provider.name)||''}:null;
 // names from the box score
 const NM={};(((J&&J.boxscore&&J.boxscore.players)||[])).forEach(t=>(t.statistics||[]).forEach(g=>(g.athletes||[]).forEach(a=>{const x=a.athlete||{};if(x.id)NM[x.id]={name:x.displayName||x.shortName||'',short:x.shortName||x.displayName||'',jersey:x.jersey||''}})));
 const sideOf=id=>T.h.id===String(id)?'h':T.a.id===String(id)?'a':null;
 const f=fam(sp),P={a:new Map(),h:new Map()},plays=[];
 const pi=p=>Math.max(0,Math.min(n-1,((p.period&&p.period.number)||1)-1));
 if(f==='bb'||f==='hk'){(J.plays||[]).filter(p=>p&&p.scoringPlay&&p.team).forEach(p=>{const s=sideOf(p.team.id),who=p.participants&&p.participants[0]&&p.participants[0].athlete&&p.participants[0].athlete.id;
   const v=f==='hk'?1:(+p.scoreValue||0);if(!s||!who||!v)return;const m=P[s];if(!m.has(who))m.set(who,{id:String(who),...(NM[who]||{name:'#'+who,short:'#'+who}),per:Array(n).fill(0),tot:0});const r=m.get(who);r.per[pi(p)]+=v;r.tot+=v})}
 else{const sp2=(J.scoringPlays&&J.scoringPlays.length?J.scoringPlays:(J.plays||[]).filter(p=>p&&p.scoringPlay));
  sp2.forEach(p=>{const s=p.team&&sideOf(p.team.id);plays.push({i:pi(p),per:per[pi(p)]||'',clock:(p.clock&&p.clock.displayValue)||'',side:s,type:(p.type&&(p.type.abbreviation||p.type.text))||'',text:p.text||'',a:num(p.awayScore),h:num(p.homeScore)})})}
 const players={a:[...P.a.values()].sort((x,y)=>y.tot-x.tot),h:[...P.h.values()].sort((x,y)=>y.tot-x.tot)};
 const st=(c.status&&c.status.type)||{};
 return{sp,fam:f,per,n,teams:T,line,players,plays,unit:f==='hk'?'G':f==='mlb'?'R':'PTS',state:st.state||'pre',done:!!st.completed,period:(c.status&&c.status.period)||0}}
// after each period: the score so far, the margin, and the line checked against it
function track(q){if(!q)return[];let a=0,h=0;return q.per.map((p,i)=>{a+=q.teams.a.ls[i]||0;h+=q.teams.h.ls[i]||0;return{per:p,a,h,pa:q.teams.a.ls[i]||0,ph:q.teams.h.ls[i]||0,...check(q,a,h)}})}
// the spread from the favorite's side ("SEA -6.5"), the margin, covering or not and by how much; the total, over or under
function check(q,a,h){const L=q&&q.line||{},o={};
 if(L.spread!=null){const homeFav=L.spread<0||(L.spread===0&&false),fav=homeFav?'h':'a',dog=fav==='h'?'a':'h',sp=Math.abs(L.spread);
  const m=fav==='h'?h-a:a-h;// the favorite's lead
  o.fav=fav;o.favAbbr=q.teams[fav].abbr;o.spread=sp;o.lead=m;o.cover=m-sp;// > 0: the favorite covers; < 0: the underdog does
  o.ats=o.cover>0?fav:o.cover<0?dog:'push'}
 if(L.total!=null){o.total=L.total;o.sum=a+h;o.ou=a+h>L.total?'over':a+h<L.total?'under':'push';o.need=L.total-(a+h)}
 return o}
return{parse,track,check,label,fam}})();
if(typeof module!=='undefined')module.exports={QP};
