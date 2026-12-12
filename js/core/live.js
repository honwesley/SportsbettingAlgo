// Sports Algo: live game feed parser. Turns ESPN's game summary (site.api.espn.com/.../summary?event=ID)
// into the lab's game state: score, period, clock, football possession / down / yards to goal,
// a hockey power play (worked out from the penalties), and each team's points over the last few minutes.
// Pure functions: no page access, so it can be tested in Node.
const LV=(()=>{
const FMT={nba:{per:4,len:12,ot:5,up:false},cbb:{per:2,len:20,ot:5,up:false},nfl:{per:4,len:15,ot:10,up:false},cfb:{per:4,len:15,ot:15,up:false},nhl:{per:3,len:20,ot:5,up:true},mlb:{per:9,len:3,ot:1,up:false,noclock:true}};
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:NaN};
// "12:34" or "45.2" (seconds) to minutes
const mins=s=>{const t=String(s??'').trim();if(!t)return NaN;if(t.includes(':')){const[a,b]=t.split(':').map(Number);return(a||0)+(b||0)/60}const x=Number(t);return isFinite(x)?x/60:NaN};
const mmss=m=>{if(!isFinite(m))return '';m=Math.max(0,m);let s=Math.round(m*60);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const plen=(f,p)=>p<=f.per?f.len:f.ot;
const before=(f,p)=>{let t=0;for(let i=1;i<p;i++)t+=plen(f,i);return t};
// game minutes elapsed at a clock reading; football/basketball clocks count down, hockey play clocks count up
const elapsedAt=(f,p,clk,up)=>{const m=mins(clk);if(!isFinite(m)||!p)return NaN;return before(f,p)+(up?m:plen(f,p)-m)};
function parse(j,sp,o={}){const f=FMT[sp];if(!f||!j)return null;
 const hc=(j.header&&j.header.competitions&&j.header.competitions[0])||{};
 const side=k=>(hc.competitors||[]).find(c=>c.homeAway===k)||{};
 const H=side('home'),A=side('away'),hid=String(H.id??(H.team&&H.team.id)??''),aid=String(A.id??(A.team&&A.team.id)??'');
 const who=id=>{id=String(id??'');return id&&id===hid?1:id&&id===aid?-1:0};
 const stt=hc.status||j.status||{},ty=stt.type||{},name=String(ty.name||'');
 const out={state:ty.state||'pre',final:!!ty.completed||ty.state==='post',half:/HALFTIME/.test(name),endPer:/END_PERIOD/.test(name),
  detail:ty.shortDetail||ty.detail||'',period:+stt.period||0,hs:num(H.score),as:num(A.score),clock:'',poss:null,ytg:null,dd:null,run:null,pp:null};
 // who is playing and when, so other feeds (Kalshi prices) can find the same game
 const rec=c=>{const L=c.record||c.records||[];const r=(Array.isArray(L)?L:[]).find(r=>r.type==='total'||r.name==='overall'||r.name==='All Splits')||L[0];return r?String(r.summary||r.displayValue||''):''};
 const tm=c=>{const t=c.team||{};return{id:String(t.id??c.id??''),abbr:t.abbreviation||'',loc:t.location||'',short:t.shortDisplayName||'',disp:t.displayName||'',name:t.name||'',rec:rec(c)}};
 out.teams={h:tm(H),a:tm(A)};out.date=hc.date||'';
 // every play with a time, oldest first
 let plays=Array.isArray(j.plays)?j.plays.slice():[];
 if(j.drives){const ds=[...(j.drives.previous||[]),...(j.drives.current?[j.drives.current]:[])];const seen=new Set(plays.map(p=>p.id));for(const d of ds)for(const p of(d.plays||[]))if(!seen.has(p.id)){seen.add(p.id);plays.push(p)}}
 const tOf=p=>elapsedAt(f,p.period&&p.period.number,p.clock&&p.clock.displayValue,f.up);
 plays=plays.filter(p=>p&&p.period).map(p=>({p,t:tOf(p)})).filter(x=>isFinite(x.t)).sort((a,b)=>a.t-b.t||(+a.p.sequenceNumber||0)-(+b.p.sequenceNumber||0));
 const lastT=plays.length?plays[plays.length-1].t:0;
 // where the game is now; for hockey the status clock could read either way, so take the reading that fits the plays
 let cur=NaN,rem=NaN;
 if(out.state==='in'&&out.period){const p=out.period,L=plen(f,p),m=mins(stt.displayClock);
  if(isFinite(m)){const down=before(f,p)+L-m,up=before(f,p)+m;cur=f.up?([down,up].filter(x=>x>=lastT-.05).sort((a,b)=>Math.abs(a-lastT)-Math.abs(b-lastT))[0]??down):down;rem=before(f,p)+L-cur}
  if(out.endPer||out.half)rem=0;
  out.clock=out.half?'':mmss(rem)}
 if(!isFinite(cur))cur=lastT;
 // points each team scored in the last few minutes (from the score after each scoring play)
 const W=+o.runMin>0?+o.runMin:4;let ph=0,pa=0,rh=0,ra=0;
 for(const{p,t}of plays){const h=num(p.homeScore),a=num(p.awayScore);if(!isFinite(h)||!isFinite(a))continue;
  if(t>cur-W+1e-9){rh+=Math.max(0,h-ph);ra+=Math.max(0,a-pa)}ph=Math.max(ph,h);pa=Math.max(pa,a)}
 if(out.state!=='pre')out.run={h:rh,a:ra,min:W};
 // football: the ball, the down and how far from the end zone, from the newest play (or ESPN's live situation)
 if(sp==='nfl'||sp==='cfb'){const sit=j.situation||hc.situation||null;let got=false;
  if(sit&&sit.possession!=null&&+sit.down>=1){const ps=who(sit.possession);let ytg=num(sit.yardsToEndzone);
   if(!isFinite(ytg)&&sit.possessionText){const m=String(sit.possessionText).match(/^(\S+)\s+(\d+)/);if(m){const own=(ps===1?H:A).team&&(ps===1?H:A).team.abbreviation;ytg=m[1]===own?100-+m[2]:+m[2]}}
   if(ps){out.poss=ps;out.ytg=isFinite(ytg)?ytg:null;out.dd=`${+sit.down}, ${+sit.distance}`;got=true}}
  if(!got&&plays.length&&out.state==='in'){const last=plays[plays.length-1].p,e=last.end||{},txt=String((last.type&&last.type.text)||'');
   if(e.team&&+e.down>=1&&!last.scoringPlay&&!/end of|timeout|two-minute/i.test(txt)){out.poss=who(e.team.id);out.ytg=num(e.yardsToEndzone);out.dd=`${+e.down}, ${+e.distance}`}
   else out.poss=0}
  if(out.half||out.endPer&&out.period===f.per/2)out.poss=0}
 // hockey: which team is on a power play and for how long, from the penalties so far
 if(sp==='nhl'&&out.state==='in'){const goals=plays.filter(x=>x.p.scoringPlay).map(x=>({t:x.t,s:who(x.p.team&&x.p.team.id)}));
  const pens=plays.filter(x=>x.p.type&&x.p.type.penaltyMinutes!=null).map(x=>({t:x.t,m:num(x.p.type.penaltyMinutes),s:who(x.p.team&&x.p.team.id)})).filter(x=>x.s&&x.m>0&&x.m<10);
  // offsetting penalties at the same moment cancel out
  const live=[];const byT=new Map();for(const p of pens){const k=p.t.toFixed(3);if(!byT.has(k))byT.set(k,[]);byT.get(k).push(p)}
  for(const g of byT.values()){const h=g.filter(p=>p.s===1),a=g.filter(p=>p.s===-1);const mh=h.reduce((s,p)=>s+p.m,0),ma=a.reduce((s,p)=>s+p.m,0);if(mh===ma)continue;const big=mh>ma?h:a;live.push({t:big[0].t,s:big[0].s,m:Math.abs(mh-ma)})}
  const ends=p=>{let end=p.t+p.m;const g=goals.find(x=>x.s===-p.s&&x.t>p.t&&x.t<end);if(g){if(p.m===2)end=g.t;else if(p.m===4)end=g.t<p.t+2?g.t+2:g.t}return end};
  const act=live.map(p=>({s:p.s,left:ends(p)-cur})).filter(p=>p.left>1e-6);
  const nh=act.filter(p=>p.s===1).length,na=act.filter(p=>p.s===-1).length;
  if(nh!==na){const sh=nh>na?1:-1,left=Math.min(...act.filter(p=>p.s===sh).map(p=>p.left));out.pp={team:-sh,left};out.poss=-sh;out.ytg=mmss(left)}else out.poss=0}
 // baseball: no clock. The inning, top or bottom, outs and runners come from ESPN's live situation, else the newest
 // play (each play carries its half-inning, the outs and who's on base). "Mid 5th" is the top of the 5th with three
 // outs (the bottom is next); "End 5th" is the bottom with three outs (the top of the 6th is next).
 if(sp==='mlb'){const sit=j.situation||hc.situation||null,sd=String(ty.shortDetail||ty.detail||''),raw=Array.isArray(j.plays)?j.plays:[];
  const last=[...raw].reverse().find(p=>p&&p.period&&p.period.type);
  const word=t=>{t=String(t||'').toLowerCase();return t.startsWith('bot')?'bot':t.startsWith('top')?'top':t.startsWith('mid')?'mid':t.startsWith('end')?'end':null};
  let half=word(sd)||(last?word(last.period.type):null),outs=NaN,b=0;
  if(sit&&sit.outs!=null){outs=+sit.outs;b=(sit.onFirst?1:0)|(sit.onSecond?2:0)|(sit.onThird?4:0)}
  else if(last&&last.outs!=null){outs=+last.outs;b=(last.onFirst?1:0)|(last.onSecond?2:0)|(last.onThird?4:0)}
  if(half==='mid'){half='top';outs=3;b=0}else if(half==='end'){half='bot';outs=3;b=0}
  if(last&&!out.period&&last.period.number)out.period=+last.period.number;
  out.inning=out.period;out.top=half!=='bot';out.outs=isFinite(outs)?Math.min(3,Math.max(0,outs)):0;out.bases=b&7;out.clock='';out.run=null;
  out.poss=out.state==='in'?(out.top?-1:1):0}
 return out}
return{parse,mins,mmss,FMT}})();
if(typeof module!=='undefined')module.exports={LV};
