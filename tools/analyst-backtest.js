#!/usr/bin/env node
// Sports Algo: backtest of the three staked analysts (Wesley 2026-12-17) for this season and last, at the live sizing.
//   A  Line Move: predicted opener-to-close move 1.5+ pts, bet at the OPENER in that direction (walk-forward by month,
//      the same model as model/combined/line-move.js). Win chance for sizing 53.5%.
//   B  Strength of Teams: lean 2+ pts vs the CLOSE (walk-forward by season, the same model as
//      model/combined/combined-net.js "Strength of Teams (individual)"). Win chance for sizing 53.1%.
//   D  Reset-Line Gap after Q3 only: Kalshi main line 3+ off the reset line, real order book ~90 s after Q3
//      (model/intra-game/results/kalshi-breaks.json). Win chance = cost + 2.5 pts, 1/8 Kelly.
// A and B on the same game and side are one pick (tagged A + B, graded at A's opener, B's 53.1%), as in the paper log.
// Pregame prices: 52c all-in (50c contract + 2c fee); the historical books have no Kalshi prices pregame.
// Stakes: ¼ Kelly (D: 1/8) from a $2,500 bankroll that resets each day, whole contracts.
//   node tools/analyst-backtest.js     -> Logs/backtests/analysts-<today>.pdf (and .json)
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),L=require(path.join(ROOT,'model/combined/lib.js')),{ok,grade}=L;
const MP=require('./mod-paper.js'),BANK=MP.BANK,Q3EDGE=MP.Q3EDGE,PRE=.52,REAL={A:.535,B:.531};
const SEASONS=[2025,2026],SN=s=>`${s}-${String(s+1).slice(2)}`;
const kelly=(p,cost,kf)=>{const f=Math.max(0,(p-cost)/(1-cost))*kf,q=Math.floor(BANK*f/cost+1e-9);return{q,stake:Math.round(q*cost*100)/100}};
const bets=[];
// ---------- A: Line Move (walk-forward by month, as model/combined/line-move.js) ----------
const FEATS=L.FEATS9.filter(k=>k!=='missing_sum');
const xOf=r=>[...FEATS.map(k=>k==='eff_total_gap'?r.x[k]+r.close-r.open:r.x[k]),r.open];
const GA=L.loadGames({betfairOpens:true}).filter(r=>ok(r.open)&&ok(r.openClose)&&ok(r.total)).sort((a,b)=>a.date.localeCompare(b.date));
const predA=new Map();
for(const m of[...new Set(GA.map(r=>r.date.slice(0,7)))].sort()){const tr=GA.filter(r=>r.date.slice(0,7)<m);if(tr.length<500)continue;const te=GA.filter(r=>r.date.slice(0,7)===m);
 if(!te.some(r=>SEASONS.includes(r.season)))continue;const fit=L.ridge(tr.map(xOf),tr.map(r=>r.openClose-r.open),30);for(const r of te)predA.set(r.id,fit.predict(xOf(r)))}
const A=new Map();for(const r of GA){const p=predA.get(r.id);if(p==null||Math.abs(p)<1.5||!SEASONS.includes(r.season))continue;A.set(r.id,{r,side:Math.sign(p),line:r.open,lean:p})}
// ---------- B: Strength of Teams (walk-forward by season, as model/combined/combined-net.js) ----------
const{TIERS}=require(path.join(ROOT,'model/combined/net-inputs.js'));
const G=L.loadGames().filter(r=>ok(r.close));
const tierD=r=>TIERS.map(t=>+((r.tierH||'')+'_'+(r.tierA||'')===t));
const SOT=r=>[ok(r.wpH)&&ok(r.wpA)?r.wpH-r.wpA:0,ok(r.rankH)&&ok(r.rankA)?r.rankH-r.rankA:0,r.spread||0,Math.abs(r.spread||0),r.close,Math.min(r.restH,3)-Math.min(r.restA,3),...tierD(r),r.tierH&&r.tierA?0:1];
const B=new Map();
for(const S of SEASONS){const tr=G.filter(r=>r.season<S),te=G.filter(r=>r.season===S&&ok(r.total));const m=L.ridge(tr.map(SOT),tr.map(r=>r.total-r.close),30);
 for(const r of te){const e=m.predict(SOT(r));if(Math.abs(e)>=2)B.set(r.id,{r,side:Math.sign(e),line:r.close,lean:e})}}
// ---------- the pregame picks: one per game and side ----------
const pre=new Map();
for(const[id,a]of A)pre.set(id+':'+a.side,{tags:['A'],r:a.r,side:a.side,line:a.line,p:REAL.A,at:'opener'});
for(const[id,b]of B){const k=id+':'+b.side,c=pre.get(k);if(c){c.tags.push('B');c.p=REAL.B;continue}pre.set(k,{tags:['B'],r:b.r,side:b.side,line:b.line,p:REAL.B,at:'close'})}
for(const c of pre.values()){const w=grade(c.side,c.r.total,c.line),{q,stake}=kelly(c.p,PRE,.25);if(!q)continue;
 bets.push({an:c.tags.join(' + '),day:c.r.date.slice(0,10),season:c.r.season,game:`${c.r.away} @ ${c.r.home}`,bet:`${c.side>0?'Over':'Under'} ${c.line}`,cost:PRE,q,stake,res:w==null?'push':w?'win':'loss',pnl:w==null?0:Math.round((w?q*(1-PRE):-stake)*100)/100,final:c.r.total})}
// ---------- D: after Q3, gap 3+, real Kalshi prices ----------
const KB=JSON.parse(fs.readFileSync(path.join(ROOT,'model/intra-game/results/kalshi-breaks.json'),'utf8'));
let dN=0,dW=0;
for(const r of KB){if(r.k!==3||Math.abs(r.gap)<3||!SEASONS.includes(r.season))continue;const m=r.quotes.find(x=>x[0]===r.main);if(!m)continue;
 const side=r.gap>0?-1:1,price=side>0?m[2]:1-m[1];if(!(price>.02&&price<.98))continue;const w=r.F===r.main?null:(side>0?r.F>r.main:r.F<r.main);if(w==null)continue;
 const cost=Math.round((price+L.rhFee(price))*100)/100;dN++;if(w)dW++;const{q,stake}=kelly(cost+Q3EDGE,cost,.125);if(!q)continue;
 bets.push({an:'D',day:r.date,season:r.season,game:r.game.replace('@',' @ '),bet:`${side>0?'Over':'Under'} ${r.main}`,cost,q,stake,res:w?'win':'loss',pnl:Math.round((w?q*(1-cost):-stake)*100)/100,final:r.F})}
bets.sort((a,b)=>a.day.localeCompare(b.day));
// ---------- summaries ----------
const sum=L0=>{const n=L0.length,w=L0.filter(b=>b.res==='win').length,l=L0.filter(b=>b.res==='loss').length,st=L0.reduce((s,b)=>s+b.stake,0),pnl=L0.reduce((s,b)=>s+b.pnl,0);
 let run=0,peak=0,dd=0;const days=new Map();for(const b of L0)days.set(b.day,(days.get(b.day)||0)+b.pnl);for(const v of[...days.values()]){run+=v;peak=Math.max(peak,run);dd=Math.min(dd,run-peak)}
 return{n,w,l,p:n-w-l,win:w+l?w/(w+l):NaN,staked:st,pnl,roi:st?pnl/st:NaN,dd,days:days.size,up:[...days.values()].filter(v=>v>0).length}};
const AN=['A','B','A + B','D'],res={};
for(const S of SEASONS){const L0=bets.filter(b=>b.season===S);res[S]={all:sum(L0),by:Object.fromEntries(AN.map(a=>[a,sum(L0.filter(b=>b.an===a))])),
 months:[...new Set(L0.map(b=>b.day.slice(0,7)))].sort().map(m=>({m,all:sum(L0.filter(b=>b.day.slice(0,7)===m)),by:Object.fromEntries(AN.map(a=>[a,sum(L0.filter(b=>b.day.slice(0,7)===m&&b.an===a))]))}))}}
// ---------- the PDF ----------
const{PDF}=require('./pdf-lite.js'),d=new PDF();
const PURPLE='#7b2ff7',PINK='#ff2e63',INK='#1d1d24',SUB='#6b6b78',RULE='#e4e1ee',ZEBRA='#f7f5fc',GOOD='#14804a',BAD='#c62a47';
const money=v=>(v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),sg=v=>(v>=0?'+':'')+money(v),pc=v=>isFinite(v)?(100*v).toFixed(1)+'%':'-',rp=v=>isFinite(v)?(v>=0?'+':'')+(100*v).toFixed(1)+'%':'-';
const col=v=>v>0?GOOD:v<0?BAD:SUB,MON=m=>new Date(m+'-15T12:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
function head(p,t,s){p.rect(0,0,612,74,PURPLE).rect(0,70,612,4,PINK);p.text(40,40,t,{size:22,bold:true,color:'#ffffff'}).text(40,60,s,{size:10,color:'#e9dcff',max:540})}
function table(p,y,cols,rows){p.rect(36,y,540,22,'#efeaf9');for(const[c,x,w,al]of cols)p.text(al==='right'?x+w:x,y+15,c,{size:8.5,bold:true,color:SUB,align:al});y+=22;
 rows.forEach((r,i)=>{if(i%2)p.rect(36,y,540,22,ZEBRA);r.forEach((cell,j)=>{const[,x,w,al]=cols[j],v=typeof cell==='object'&&cell?cell:{t:cell};p.text(al==='right'?x+w:x,y+15,v.t==null?'':v.t,{size:9.5,bold:!!v.bold,color:v.color||INK,max:w,align:al})});y+=22;p.line(36,y,576,y,RULE)});return y}
function key(p){let y=690;p.line(36,y,576,y,RULE);y+=14;p.text(40,y,'THE ANALYSTS',{size:8,bold:true,color:SUB});
 const K=[['A · Line Move','Bet at the opener when the predicted opener-to-close move is 1.5+ pts. Sized at 53.5%, 52¢ all-in, ¼ Kelly.'],
  ['B · Strength of Teams','Lean 2+ pts vs the closing total (walk-forward). Sized at 53.1%, 52¢ all-in, ¼ Kelly.'],
  ['A + B','Both call the same game and side: one pick at the opener, sized at 53.1%.'],
  ['D · Reset-Line Gap','After Q3 only: Kalshi main line 3+ off the reset line, real order book ~90 s after Q3. Sized at cost + 2.5 pts, 1/8 Kelly.']];
 for(const[a,t]of K){y+=13;p.text(40,y,a,{size:8,bold:true,color:PURPLE}).text(150,y,t,{size:7.5,color:INK,max:426})}
 y+=15;p.text(40,y,`Bankroll $2,500 that resets each day, whole contracts. Pregame lines are sportsbook openers / closes priced at 52¢ (no Kalshi pregame history). C is not staked.`,{size:7,color:SUB,max:536})}
const COLS=[['ANALYST',44,122],['BETS',168,30,'right'],['W-L',206,54],['WIN %',262,40,'right'],['STAKED',306,64,'right'],['P&L',374,64,'right'],['ROI',442,50,'right'],['WORST DIP',496,72,'right']];
const rowOf=(name,s,bold)=>[{t:name,bold:true},String(s.n),`${s.w}-${s.l}${s.p?'-'+s.p:''}`,pc(s.win),money(s.staked),{t:sg(s.pnl),color:col(s.pnl),bold},{t:rp(s.roi),color:col(s.roi)},{t:money(s.dd),color:s.dd<0?BAD:SUB}];
// page 1: both seasons
let p=d.page();const all=sum(bets);
head(p,'Analyst backtest · A, B and D after Q3',`${SN(SEASONS[0])} and ${SN(SEASONS[1])} so far · ¼ Kelly from $2,500 (D: 1/8) · ${all.n} bets · ${sg(all.pnl)} · ROI ${rp(all.roi)}`);
let y=96;
for(const S of SEASONS){const R=res[S];p.text(40,y+14,`${SN(S)} season${S===SEASONS[1]?' (to date)':''}`,{size:13,bold:true,color:INK});
 p.text(576,y+14,`${R.all.days} betting days · ${R.all.up} up`,{size:9,color:SUB,align:'right'});y+=24;
 y=table(p,y,COLS,[...AN.filter(a=>R.by[a].n).map(a=>rowOf(a==='A'?'A · Line Move':a==='B'?'B · Strength of Teams':a==='D'?'D · after Q3':'A + B',R.by[a])),rowOf('Total',R.all,true)]);y+=18}
// cumulative P&L chart, both seasons
{const top=y+8,h=150,x0=70,x1=566;p.text(40,top,'Cumulative P&L by betting day',{size:11,bold:true,color:INK});
 const S2=SEASONS.map(S=>{const m=new Map();for(const b of bets.filter(b=>b.season===S))m.set(b.day,(m.get(b.day)||0)+b.pnl);let r=0;return[0,...[...m.values()].map(v=>r+=v)]});
 const vals=S2.flat(),lo=Math.min(0,...vals),hi=Math.max(0,...vals),Y=v=>top+16+h-(v-lo)/(hi-lo||1)*h;
 p.line(x0,Y(0),x1,Y(0),'#bbbbbb',.8);p.text(x0-6,Y(hi)+3,sg(hi).replace('.00',''),{size:7,color:SUB,align:'right'});p.text(x0-6,Y(lo)+3,sg(lo).replace('.00',''),{size:7,color:SUB,align:'right'});p.text(x0-6,Y(0)+3,'$0',{size:7,color:SUB,align:'right'});
 const C=[PURPLE,PINK];S2.forEach((s,i)=>{const n=s.length-1||1;for(let j=1;j<s.length;j++)p.line(x0+(j-1)/n*(x1-x0),Y(s[j-1]),x0+j/n*(x1-x0),Y(s[j]),C[i],1.4);
  p.rect(x0+i*130,top+h+26,10,4,C[i]).text(x0+i*130+14,top+h+31,`${SN(SEASONS[i])} (${S2[i].length-1} days, ${sg(S2[i][S2[i].length-1])})`,{size:8,color:INK})})}
key(p);
// page 2+: month by month
p=d.page();head(p,'Month by month',`P&L by analyst each month · ${SN(SEASONS[0])} and ${SN(SEASONS[1])}`);
const MC=[['MONTH',44,74],['BETS',122,34,'right'],['W-L',162,54],['A',220,64,'right'],['B',288,64,'right'],['A + B',356,64,'right'],['D',424,64,'right'],['TOTAL',492,76,'right']];
y=96;const mrows=[];for(const S of SEASONS)for(const M of res[S].months)mrows.push([{t:MON(M.m),bold:true},String(M.all.n),`${M.all.w}-${M.all.l}`,...['A','B','A + B','D'].map(a=>M.by[a].n?{t:sg(M.by[a].pnl),color:col(M.by[a].pnl)}:{t:'-',color:SUB}),{t:sg(M.all.pnl),color:col(M.all.pnl),bold:true}]);
for(let i=0;i<mrows.length;i+=24){if(i){key(p);p=d.page();y=40}y=table(p,y,MC,mrows.slice(i,i+24))}
y+=16;p.text(40,y,'Worst dip: the largest drop from a high point in cumulative P&L during the season. Pushes return the stake.',{size:8,color:SUB,max:536});key(p);
const day=new Date().toISOString().slice(0,10),OUT=path.join(ROOT,'Logs','backtests',`analysts-${day}.pdf`);d.save(OUT);
fs.writeFileSync(OUT.replace(/\.pdf$/,'.json'),JSON.stringify({built:new Date().toISOString(),bank:BANK,seasons:res,dAll:{n:dN,w:dW},bets},null,1));
console.log('PDF: '+OUT);for(const S of SEASONS){const R=res[S];console.log(SN(S),JSON.stringify(Object.fromEntries(Object.entries({...R.by,all:R.all}).map(([k,v])=>[k,`${v.n} ${v.w}-${v.l} ${pc(v.win)} pnl ${v.pnl.toFixed(2)} roi ${rp(v.roi)} dd ${v.dd.toFixed(2)}`]))))}
console.log('D check (all after-Q3 gap 3+ in these seasons, before sizing):',dN,dW,pc(dW/dN));
