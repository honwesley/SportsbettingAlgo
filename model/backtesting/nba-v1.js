#!/usr/bin/env node
// NBA v1 backtest: the closing line plus a learned correction, for spreads and totals.
// Walk-forward: for each test season, fit on every earlier season (the last one doubles as the tuning set),
// predict the test season, move on. The 2026-27 season is the live holdout and is never scored here.
// Models compared on the same games:
//   market       no correction (the line itself)
//   priors       Claude's starting weights, unfitted (documentation/messages/2026-12-14-claude-nba-model-plan.md)
//   ridge        ridge regression, shrunk toward zero
//   ridge_prior  ridge regression, shrunk toward the starting weights
//   mlp          a small neural net (16 tanh units, 2 outputs, 5 seeds averaged), plain JS
// Headline tests (pre-registered, Holm-corrected): ridge and mlp x spread and total, "does the correction
// predict what happens beyond the line" (slope > 0). Everything else is exploration.
// Run from the repository root:
//   cd ~/Documents/SportbettingAlgo && node model/build/nba.js && node model/features/nba.js && node test/nba.test.js && node model/backtesting/nba-v1.js
// Writes model/backtesting/results/nba-v1.{md,json}, data/backtests/nba-v1-bets.csv and model/nba/nba-v1-model.json
// (the fitted models for live paper picks, trained on every finished season).
'use strict';
const fs=require('fs'),path=require('path');
const C_ok=n=>typeof n==='number'&&isFinite(n);

const LIVE_SEASON=2026,FIRST_TEST=2019;
const THRESH={spread:1.5,total:2.0},CAP=4;
const LAMBDAS=[1,10,100,1000,1e4,1e5];
const DECAYS=[1e-4,1e-3,1e-2];
const SEEDS=[1,2,3,4,5];
const PRICE=-110,WIN=100/110;
// starting weights (points of correction per unit of the feature), from the model plan
const PRIORS={
 spread:{b2b_home:-0.5,b2b_away:0.5,g3in4_diff:-0.3,rest_diff:0.1,tz_diff:0.15,alt_b2b:0.5,road_trip_away:0.1,net_gap:0.08,form_gap:0,ats10_diff:-0.05,luck3_diff:-0.10,missing_diff:-0.2,tank_diff:-0.7,postseason:0,neutral:0,early_season:0},
 total:{pace_dev:0.3,eff_total_gap:0.05,b2b_count:-0.4,luck3_sum:-0.15,ou10_sum:-0.05,ftr_sum_z:0.2,alt_game:0.3,missing_sum:-0.3,tank_sum:0.5,postseason:0,neutral:0,early_season:0}};

// ---------- math ----------
function rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))||1};
// solve A x = b (A symmetric positive definite) by Gaussian elimination with partial pivoting
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
 const x=new Array(n).fill(0);for(let r=n-1;r>=0;r--){let s=M[r][n];for(let k=r+1;k<n;k++)s-=M[r][k]*x[k];x[r]=s/M[r][r]}return x}
// ridge on centered data, shrunk toward w0: (X'X + lambda I) w = X'y + lambda w0
function ridge(X,y,lambda,w0){const d=X[0].length,A=Array.from({length:d},()=>new Array(d).fill(0)),b=new Array(d).fill(0);
 for(let i=0;i<X.length;i++){const x=X[i];for(let j=0;j<d;j++){b[j]+=x[j]*y[i];for(let k=j;k<d;k++)A[j][k]+=x[j]*x[k]}}
 for(let j=0;j<d;j++){for(let k=0;k<j;k++)A[j][k]=A[k][j];A[j][j]+=lambda;b[j]+=lambda*(w0?w0[j]:0)}return solve(A,b)}
// a one-hidden-layer perceptron, tanh, linear outputs, Adam, L2 weight decay, early stopping on a tuning set
function trainMLP(X,Y,Xv,Yv,{seed=1,hidden=16,epochs=60,lr=0.003,decay=1e-3,batch=64,patience=8}={}){
 const r=rng(seed),d=X[0].length,o=Y[0].length,g=()=>(r()*2-1);
 const net={W1:Array.from({length:hidden},()=>Array.from({length:d},()=>g()*Math.sqrt(1/d))),b1:new Array(hidden).fill(0),W2:Array.from({length:o},()=>Array.from({length:hidden},()=>g()*Math.sqrt(1/hidden))),b2:new Array(o).fill(0)};
 const P=[net.W1,net.W2],m=new Map(),v=new Map();let t=0;
 const zeros=()=>({W1:net.W1.map(r=>r.map(()=>0)),b1:net.b1.map(()=>0),W2:net.W2.map(r=>r.map(()=>0)),b2:net.b2.map(()=>0)});
 const mo=zeros(),ve=zeros();
 const loss=(Xs,Ys)=>{let s=0;for(let i=0;i<Xs.length;i++){const p=mlpPredict(net,Xs[i]);for(let k=0;k<o;k++)s+=(p[k]-Ys[i][k])**2}return s/Xs.length};
 let best=Infinity,bestNet=JSON.stringify(net),bad=0;const idx=X.map((_,i)=>i);
 for(let ep=0;ep<epochs;ep++){for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
  for(let s=0;s<idx.length;s+=batch){const G=zeros(),B=idx.slice(s,s+batch);
   for(const i of B){const x=X[i],h=net.W1.map((w,j)=>Math.tanh(w.reduce((a,wk,k)=>a+wk*x[k],net.b1[j]))),p=net.W2.map((w,k)=>w.reduce((a,wj,j)=>a+wj*h[j],net.b2[k]));
    const dp=p.map((pk,k)=>2*(pk-Y[i][k])/B.length);
    for(let k=0;k<o;k++){G.b2[k]+=dp[k];for(let j=0;j<hidden;j++)G.W2[k][j]+=dp[k]*h[j]}
    for(let j=0;j<hidden;j++){let dh=0;for(let k=0;k<o;k++)dh+=dp[k]*net.W2[k][j];dh*=1-h[j]*h[j];G.b1[j]+=dh;const gw=G.W1[j];for(let k=0;k<d;k++)gw[k]+=dh*x[k]}}
   t++;const b1=0.9,b2=0.999,c1=1-b1**t,c2=1-b2**t;
   const step=(P,Gp,M,V,wd)=>{for(let a=0;a<P.length;a++){if(Array.isArray(P[a])){step(P[a],Gp[a],M[a],V[a],wd);continue}
    const gr=Gp[a]+wd*P[a];M[a]=b1*M[a]+(1-b1)*gr;V[a]=b2*V[a]+(1-b2)*gr*gr;P[a]-=lr*(M[a]/c1)/(Math.sqrt(V[a]/c2)+1e-8)}};
   step(net.W1,G.W1,mo.W1,ve.W1,decay);step(net.b1,G.b1,mo.b1,ve.b1,0);step(net.W2,G.W2,mo.W2,ve.W2,decay);step(net.b2,G.b2,mo.b2,ve.b2,0)}
  const lv=Xv&&Xv.length?loss(Xv,Yv):loss(X,Y);if(lv<best-1e-6){best=lv;bestNet=JSON.stringify(net);bad=0}else if(++bad>=patience)break}
 const out=JSON.parse(bestNet);out.valLoss=best;return out}
function mlpPredict(net,x){const h=net.W1.map((w,j)=>Math.tanh(w.reduce((a,wk,k)=>a+wk*x[k],net.b1[j])));return net.W2.map((w,k)=>w.reduce((a,wj,j)=>a+wj*h[j],net.b2[k]))}
// -110 bet: side +1 = home/over; resid = what happened beyond the line
function settle(side,resid){const r=side*resid;return r>0?{units:WIN,win:1}:r<0?{units:-1,win:0}:{units:0,win:0.5}}
// slope of y on prediction, with intercept; one-sided p for slope > 0
function slope(pred,y){const mp=mean(pred),my=mean(y);let sxy=0,sxx=0;for(let i=0;i<y.length;i++){sxy+=(pred[i]-mp)*(y[i]-my);sxx+=(pred[i]-mp)**2}
 if(sxx<1e-12)return null;const b=sxy/sxx,a=my-b*mp;let sse=0;for(let i=0;i<y.length;i++)sse+=(y[i]-a-b*pred[i])**2;
 const se=Math.sqrt(sse/(y.length-2)/sxx),z=b/se;return{b,se,lo:b-1.96*se,hi:b+1.96*se,z,p:1-normCdf(z)}}
function normCdf(z){const t=1/(1+0.2316419*Math.abs(z)),d=0.3989423*Math.exp(-z*z/2),p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p}
// Holm-adjusted p-values, in the original order
function holm(ps){const o=ps.map((p,i)=>({p,i})).sort((a,b)=>a.p-b.p),m=ps.length,out=new Array(m);let run=0;
 o.forEach((x,k)=>{run=Math.max(run,Math.min(1,x.p*(m-k)));out[x.i]=Math.round(run*1e10)/1e10});return out}
function bootRoi(units,n=2000,seed=9){if(!units.length)return[null,null];const r=rng(seed),s=[];for(let b=0;b<n;b++){let t=0;for(let i=0;i<units.length;i++)t+=units[Math.floor(r()*units.length)];s.push(t/units.length)}
 s.sort((a,b)=>a-b);return[s[Math.floor(0.025*n)],s[Math.floor(0.975*n)]]}

// ---------- data ----------
function loadData(){const C=require('../build/common.js'),F=require('../features/nba.js');
 const games=new Map(C.readGames(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
 const of=path.join(C.DATA,'clean/nba/open_lines.csv'),opens=new Map();
 // opening and closing line from the SAME book record, so a move is a real move, not two books disagreeing. Betfair's NBA
 // "opens" are often not lines at all (totals of 175 against a 227 close), so that book is left out, and so is any move
 // over 6 points (spread) or 10 (total), which is far more likely a bad record than a real move.
 if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;const so=C.num(o.spread_open),sc=C.num(o.spread_close),to=C.num(o.total_open),tc=C.num(o.total_close);
  if(![so,sc,to,tc].every(C.ok)||Math.abs(so-sc)>6||Math.abs(to-tc)>10||to<150)continue;opens.set(o.game_id,{spread:so,total:to,spreadClose:sc,totalClose:tc,book:o.book})}
 const rows=[];for(const f of C.readCsv(path.join(C.DATA,'features/nba.csv'))){const g=games.get(f.game_id);
  if(!g||!g.completed||!C.ok(g.spread_home)||!C.ok(g.total_line))continue;
  const x={};for(const k of F.FEATURES)x[k]=Number(f[k]);
  rows.push({game_id:g.game_id,season:g.season,kickoff_utc:g.kickoff_utc,home:g.home_team,away:g.away_team,spread:g.spread_home,total:g.total_line,
   ys:g.margin_home+g.spread_home,yt:g.total_points-g.total_line,x,open:opens.get(g.game_id)||null,margin:g.margin_home,points:g.total_points})}
 return{rows,F}}

function standardizer(rows,keys){const mu={},s={};for(const k of keys){const v=rows.map(r=>r.x[k]);mu[k]=mean(v);s[k]=sd(v)}return{mu,s,keys,f:r=>keys.map(k=>(r.x[k]-mu[k])/s[k])}}
const clip=v=>Math.max(-CAP,Math.min(CAP,v));

// fit the ridge models for one market on train (choosing lambda on the last train season), return predictors + raw weights
function fitRidge(train,keys,target,prior){const seasons=[...new Set(train.map(r=>r.season))].sort(),val=seasons[seasons.length-1];
 const fit=(rs,lambda,usePrior)=>{const st=standardizer(rs,keys),X=rs.map(st.f),ym=mean(rs.map(r=>r[target])),y=rs.map(r=>r[target]-ym);
  const w0=usePrior?keys.map(k=>(prior[k]||0)*st.s[k]):null,w=ridge(X,y,lambda,w0);
  return{predict:r=>{const z=st.f(r);return ym+z.reduce((a,v,j)=>a+v*w[j],0)},raw:Object.fromEntries(keys.map((k,j)=>[k,w[j]/st.s[k]])),intercept:ym,lambda,st,w}};
 const out={};for(const usePrior of[false,true]){let best=null;
  if(seasons.length>=2){const tr=train.filter(r=>r.season<val),va=train.filter(r=>r.season===val);
   for(const l of LAMBDAS){const m=fit(tr,l,usePrior),e=mean(va.map(r=>(r[target]-m.predict(r))**2));if(!best||e<best.e)best={l,e}}}
  out[usePrior?'ridge_prior':'ridge']=fit(train,best?best.l:1000,usePrior)}
 return out}
// the neural net: every feature plus the two lines, both targets at once
function fitMLP(train,keys,log){const seasons=[...new Set(train.map(r=>r.season))].sort(),val=seasons[seasons.length-1];
 const all=[...keys,'_spread','_total'],aug=r=>Object.assign({},r,{x:Object.assign({},r.x,{_spread:r.spread,_total:r.total})});
 const tr=train.filter(r=>r.season<val).map(aug),va=train.filter(r=>r.season===val).map(aug),A=train.map(aug);
 const st=standardizer(tr,all),sys=sd(tr.map(r=>r.ys)),syt=sd(tr.map(r=>r.yt)),mys=mean(tr.map(r=>r.ys)),myt=mean(tr.map(r=>r.yt));
 const XY=rs=>[rs.map(st.f),rs.map(r=>[(r.ys-mys)/sys,(r.yt-myt)/syt])];
 const [X,Y]=XY(tr),[Xv,Yv]=XY(va);let best=null;
 for(const decay of DECAYS){const n=trainMLP(X,Y,Xv,Yv,{seed:1,decay});if(!best||n.valLoss<best.loss)best={decay,loss:n.valLoss}}
 // the seeds train on the earlier seasons with early stopping on the last one
 const nets=SEEDS.map(seed=>trainMLP(X,Y,Xv,Yv,{seed,decay:best.decay}));
 log&&log(`    mlp: decay ${best.decay}, epochs stopped by tuning loss ${best.loss.toFixed(4)}`);
 const predict=r=>{const z=st.f(aug(r)),p=nets.map(n=>mlpPredict(n,z));return{s:mys+sys*mean(p.map(q=>q[0])),t:myt+syt*mean(p.map(q=>q[1]))}};
 return{predict,nets,st:{mu:st.mu,s:st.s,keys:all},scale:{mys,sys,myt,syt},decay:best.decay}}

function run({log=console.log}={}){const {rows,F}=loadData(),t0=Date.now();
 const SK=[...F.SPREAD,...F.CONTEXT],TK=[...F.TOTAL,...F.CONTEXT],ALLK=F.FEATURES;
 const seasons=[...new Set(rows.map(r=>r.season))].sort(),tests=seasons.filter(s=>s>=FIRST_TEST&&s<LIVE_SEASON);
 if(!tests.length)throw new Error('no test seasons yet: need games from '+FIRST_TEST+' on');
 const preds=[],weights={ridge:{spread:[],total:[]},ridge_prior:{spread:[],total:[]}};
 for(const s of tests){const train=rows.filter(r=>r.season<s&&r.season>=seasons[0]),test=rows.filter(r=>r.season===s);
  log(`  test ${s}-${String(s+1).slice(2)}: train ${train.length} games, test ${test.length}`);
  const rs=fitRidge(train,SK,'ys',PRIORS.spread),rt=fitRidge(train,TK,'yt',PRIORS.total),nn=fitMLP(train,ALLK,log);
  for(const k of['ridge','ridge_prior']){weights[k].spread.push(rs[k].raw);weights[k].total.push(rt[k].raw)}
  for(const r of test){const p=nn.predict(r);
   // the same models at the OPENING line: the two line-based features and the net's line inputs use the open
   let open=null;if(r.open&&C_ok(r.open.spread)&&C_ok(r.open.total)){const x2=Object.assign({},r.x,{net_gap:r.x.net_gap-r.spread+r.open.spread,eff_total_gap:r.x.eff_total_gap+r.total-r.open.total}),r2=Object.assign({},r,{x:x2,spread:r.open.spread,total:r.open.total}),q=nn.predict(r2);
    open={spread:{priors:SK.reduce((a,k)=>a+(PRIORS.spread[k]||0)*x2[k],0),ridge:rs.ridge.predict(r2),ridge_prior:rs.ridge_prior.predict(r2),mlp:q.s},total:{priors:TK.reduce((a,k)=>a+(PRIORS.total[k]||0)*x2[k],0),ridge:rt.ridge.predict(r2),ridge_prior:rt.ridge_prior.predict(r2),mlp:q.t}}}
   preds.push({r,spread:{market:0,priors:SK.reduce((a,k)=>a+(PRIORS.spread[k]||0)*r.x[k],0),ridge:rs.ridge.predict(r),ridge_prior:rs.ridge_prior.predict(r),mlp:p.s},
    total:{market:0,priors:TK.reduce((a,k)=>a+(PRIORS.total[k]||0)*r.x[k],0),ridge:rt.ridge.predict(r),ridge_prior:rt.ridge_prior.predict(r),mlp:p.t},open})}}
 // ---------- scoring ----------
 const MODELS=['market','priors','ridge','ridge_prior','mlp'],res={};
 for(const mk of['spread','total']){const tgt=mk==='spread'?'ys':'yt';res[mk]={};
  for(const m of MODELS){const P=preds.map(p=>clip(p[mk][m])),Y=preds.map(p=>p.r[tgt]);
   const rmse=Math.sqrt(mean(Y.map((y,i)=>(y-P[i])**2))),base=Math.sqrt(mean(Y.map(y=>y*y)));
   const bets=[];preds.forEach((p,i)=>{if(Math.abs(P[i])>=THRESH[mk]){const side=P[i]>0?1:-1,st=settle(side,p.r[tgt]);bets.push({p,side,edge:P[i],...st})}});
   const units=bets.map(b=>b.units),[lo,hi]=bootRoi(units),bySeason={};
   for(const b of bets){const k=b.p.r.season;bySeason[k]=bySeason[k]||{n:0,u:0,w:0};bySeason[k].n++;bySeason[k].u+=b.units;bySeason[k].w+=b.win}
   res[mk][m]={n:Y.length,rmse,rmse_market:base,slope:m==='market'?null:slope(P,Y),bets:bets.length,win:bets.length?mean(bets.map(b=>b.win)):null,
    roi:bets.length?mean(units):null,roi_lo:lo,roi_hi:hi,bySeason,_bets:bets}}}
 // opening-line test: bet at the open when the correction clears the threshold; CLV = how far the line moved our way by the close
 const openRes={};for(const mk of['spread','total']){openRes[mk]={};
  for(const m of['priors','ridge','ridge_prior','mlp']){const clv=[],units=[];
   for(const p of preds){if(!p.open)continue;const v=clip(p.open[mk][m]);if(Math.abs(v)<THRESH[mk])continue;const s=v>0?1:-1,r=p.r;
    clv.push(mk==='spread'?s*(r.open.spread-r.open.spreadClose):s*(r.open.totalClose-r.open.total));
    units.push(settle(s,mk==='spread'?r.margin+r.open.spread:r.points-r.open.total).units)}
   const n=clv.length,mu=mean(clv),se=n>1?sd(clv)/Math.sqrt(n):null;
   openRes[mk][m]={games:preds.filter(p=>p.open).length,bets:n,clv:n?mu:null,clv_lo:se?mu-1.96*se:null,clv_hi:se?mu+1.96*se:null,clv_pos:n?clv.filter(x=>x>0).length/n:null,roi:units.length?mean(units):null}}}
 const head=[['ridge','spread'],['mlp','spread'],['ridge','total'],['mlp','total']],ps=head.map(([m,k])=>res[k][m].slope?res[k][m].slope.p:1),adj=holm(ps);
 head.forEach(([m,k],i)=>res[k][m].holm_p=adj[i]);
 // ---------- final fit on every finished season, for live paper picks ----------
 const all=rows.filter(r=>r.season<LIVE_SEASON);log(`  final fit on ${all.length} games (${seasons[0]}-${Math.max(...all.map(r=>r.season))})`);
 const fs_=fitRidge(all,SK,'ys',PRIORS.spread),ft=fitRidge(all,TK,'yt',PRIORS.total),fn=fitMLP(all,ALLK,log);
 const live={version:'nba-v1',built_utc:new Date().toISOString(),trained_seasons:[seasons[0],Math.max(...all.map(r=>r.season))],thresholds:THRESH,cap:CAP,price:PRICE,
  features:{spread:SK,total:TK,mlp:fn.st.keys},
  ridge_prior:{spread:{intercept:fs_.ridge_prior.intercept,weights:fs_.ridge_prior.raw,lambda:fs_.ridge_prior.lambda,mu:fs_.ridge_prior.st.mu},total:{intercept:ft.ridge_prior.intercept,weights:ft.ridge_prior.raw,lambda:ft.ridge_prior.lambda,mu:ft.ridge_prior.st.mu}},
  ridge:{spread:{intercept:fs_.ridge.intercept,weights:fs_.ridge.raw,lambda:fs_.ridge.lambda,mu:fs_.ridge.st.mu},total:{intercept:ft.ridge.intercept,weights:ft.ridge.raw,lambda:ft.ridge.lambda,mu:ft.ridge.st.mu}},
  mlp:{standardize:fn.st,scale:fn.scale,decay:fn.decay,nets:fn.nets.map(n=>({W1:n.W1,b1:n.b1,W2:n.W2,b2:n.b2}))}};
 return{res,openRes,weights,live,tests,seasons,n:rows.length,secs:(Date.now()-t0)/1000,SK,TK}}

// ridge prediction from saved raw weights (the live paper pass uses this)
function ridgeRaw(m,x){return m.intercept+Object.keys(m.weights).reduce((a,k)=>a+m.weights[k]*(x[k]-m.mu[k]),0)}
function mlpRaw(m,x,spread,total){const xx=Object.assign({},x,{_spread:spread,_total:total}),z=m.standardize.keys.map(k=>(xx[k]-m.standardize.mu[k])/m.standardize.s[k]);
 const p=m.nets.map(n=>mlpPredict(n,z));return{s:m.scale.mys+m.scale.sys*mean(p.map(q=>q[0])),t:m.scale.myt+m.scale.syt*mean(p.map(q=>q[1]))}}

// ---------- report ----------
const f2=(v,d=2)=>v==null||!isFinite(v)?'-':v.toFixed(d),pct=v=>v==null?'-':(v>=0?'+':'')+(100*v).toFixed(1)+'%';
function report(o){const {res,openRes,weights,tests,secs}=o,L=[];
 L.push('# NBA v1 backtest: the line plus a learned correction','',`Run ${new Date().toISOString().slice(0,16)}Z in ${secs.toFixed(0)}s. Walk-forward, test seasons ${tests[0]}-${String(tests[0]+1).slice(2)} to ${tests[tests.length-1]}-${String(tests[tests.length-1]+1).slice(2)}; each trains on every earlier season from 2016-17. Lines are ESPN's pickcenter lines near tip-off (about the close). 2026-27 is the live holdout and is not scored.`,'');
 L.push('## Headline tests (pre-registered, Holm-corrected across these 4)','','| Model | Market | Slope (95% CI) | p | Holm p | Verdict |','|---|---|---|---|---|---|');
 for(const [m,k] of[['ridge','spread'],['mlp','spread'],['ridge','total'],['mlp','total']]){const r=res[k][m],s=r.slope;
  L.push(`| ${m} | ${k} | ${s?f2(s.b,3)+' ('+f2(s.lo,3)+' to '+f2(s.hi,3)+')':'-'} | ${s?f2(s.p,4):'-'} | ${f2(r.holm_p,4)} | ${r.holm_p<0.05?'**signal beyond the line**':'no proven signal'} |`)}
 L.push('','Slope: regress what happened beyond the line on the model\'s correction. 1 = the correction is right on average, 0 = it\'s noise. Signal needs Holm p < 0.05.','');
 for(const k of['spread','total']){L.push(`## ${k==='spread'?'Spreads':'Totals'} (bet when the correction is at least ${THRESH[k]} points, at -110)`,'','| Model | Games | RMSE vs line | Line alone | Slope (95% CI) | Bets | Win % | ROI (95% CI) |','|---|---|---|---|---|---|---|---|');
  for(const m of Object.keys(res[k])){const r=res[k][m],s=r.slope;
   L.push(`| ${m} | ${r.n} | ${f2(r.rmse,3)} | ${f2(r.rmse_market,3)} | ${s?f2(s.b,3)+' ('+f2(s.lo,3)+' to '+f2(s.hi,3)+')':'-'} | ${r.bets} | ${r.win==null?'-':(100*r.win).toFixed(1)} | ${pct(r.roi)} (${pct(r.roi_lo)} to ${pct(r.roi_hi)}) |`)}
  L.push('','By season (bets, ROI):','','| Model | '+tests.map(s=>s+'-'+String(s+1).slice(2)).join(' | ')+' |','|---|'+tests.map(()=>'---').join('|')+'|');
  for(const m of['priors','ridge','ridge_prior','mlp']){const b=res[k][m].bySeason;L.push(`| ${m} | `+tests.map(s=>b[s]?`${b[s].n}, ${pct(b[s].u/b[s].n)}`:'0').join(' | ')+' |')}
  L.push('')}
 if(openRes&&openRes.spread.ridge.games){L.push('## At the opening line (CLV test)','',`Games with an opening line in the test seasons: ${openRes.spread.ridge.games} (ESPN core odds, 2023-24 on; ESPN BET and DraftKings, open and close from the same book; Betfair and moves over 6 / 10 points left out as bad records). Bet at the open when the correction clears the threshold; CLV is how many points the line moved toward the pick by the close. Mean CLV above 0 with an interval that excludes 0 is the evidence that found the NFL totals lead.`,'','| Market | Model | Bets | Mean CLV pts (95% CI) | CLV > 0 | ROI at open |','|---|---|---|---|---|---|');
  for(const k of['spread','total'])for(const m of Object.keys(openRes[k])){const r=openRes[k][m];L.push(`| ${k} | ${m} | ${r.bets} | ${r.clv==null?'-':f2(r.clv)+' ('+f2(r.clv_lo)+' to '+f2(r.clv_hi)+')'} | ${r.clv_pos==null?'-':(100*r.clv_pos).toFixed(0)+'%'} | ${pct(r.roi)} |`)}L.push('')}
 else L.push('## At the opening line (CLV test)','','No opening lines yet: run `node model/ingest/espn-core-odds.js --sport nba --from 2023`, then `node model/build/nba.js`.','');
 L.push('## Learned weights vs the starting weights','','Points of correction per unit of the feature, averaged over the walk-forward fits. ridge = shrunk toward zero; ridge_prior = shrunk toward Claude\'s starting weights.','');
 for(const k of['spread','total']){const keys=Object.keys(weights.ridge[k][0]);L.push(`### ${k==='spread'?'Spread':'Total'}`,'','| Feature | Start | ridge | ridge_prior |','|---|---|---|---|');
  for(const f of keys){const av=w=>mean(w.map(x=>x[f]));L.push(`| ${f} | ${f2(PRIORS[k][f]||0,3)} | ${f2(av(weights.ridge[k]),3)} | ${f2(av(weights.ridge_prior[k]),3)} |`)}L.push('')}
 L.push('## Read this before trusting any number','',
  '- These are near-closing lines. Beating the close in a backtest is the hardest test; the real test is live paper picks graded on closing-line value.',
  '- ROI intervals that include zero are **not proven**. Per-season cells are small samples.',
  '- `missing_diff` / `missing_sum` use who was listed as not playing in the box score. Inactives are announced before tip-off, but a late scratch may slip in, so those two are near-pregame.',
  '- The neural net gets a fair shot (same games, its own tuning season, 5 seeds). If it does not beat ridge, keep ridge.','');
 return L.join('\n')}

if(require.main===module){const C=require('../build/common.js');console.log('NBA v1 backtest');const o=run();
 const dir=path.join(__dirname,'results');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'nba-v1.md'),report(o));
 const slim=JSON.parse(JSON.stringify(o.res,(k,v)=>k==='_bets'?undefined:v));fs.writeFileSync(path.join(dir,'nba-v1.json'),JSON.stringify({tests:o.tests,res:slim,open:o.openRes,weights:o.weights},null,1));
 const md=path.join(__dirname,'..','nba');fs.mkdirSync(md,{recursive:true});fs.writeFileSync(path.join(md,'nba-v1-model.json'),JSON.stringify(o.live));
 const bets=['game_id,season,kickoff_utc,home,away,market,model,side,line,correction,units,win'];
 for(const k of['spread','total'])for(const m of['ridge','ridge_prior','mlp'])for(const b of o.res[k][m]._bets)bets.push([b.p.r.game_id,b.p.r.season,b.p.r.kickoff_utc,b.p.r.home,b.p.r.away,k,m,k==='spread'?(b.side>0?'home':'away'):(b.side>0?'over':'under'),k==='spread'?b.p.r.spread:b.p.r.total,b.edge.toFixed(2),b.units.toFixed(4),b.win].join(','));
 fs.mkdirSync(path.join(C.DATA,'backtests'),{recursive:true});fs.writeFileSync(path.join(C.DATA,'backtests/nba-v1-bets.csv'),bets.join('\n')+'\n');
 console.log(report(o))}
module.exports={loadData,fitRidge,fitMLP,clip,mean,sd,bootRoi,LIVE_SEASON,FIRST_TEST,ridge,solve,trainMLP,mlpPredict,settle,slope,holm,bootRoi,PRIORS,THRESH,CAP,run,ridgeRaw,mlpRaw};
