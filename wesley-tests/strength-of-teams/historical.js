// Strength of Teams historical + ML regression (blowout analysis kept inside).
// Tiers by PREGAME standings rank: top=rank 1-8, middle=9-22,
// bottom ("under")=23-30. All 9 ORDERED combos are reported as
// home_tier vs away_tier (top_top, top_middle, top_bottom, middle_top,
// middle_middle, middle_bottom, bottom_top, bottom_middle, bottom_bottom),
// home-team perspective. Top-8 vs bottom-8 regression below unchanged.
// Top-8 vs bottom-8 defined by PREGAME standings rank (win% in current
// season before tip, both teams >= --min-games, default 10). Records and
// ranks use only games before this one — no leakage. Records update after.
// Run: node wesley-tests/strength-of-teams/historical.js [--min-games 10] [--no-write]
// Outputs distributions (spread/total/margin/win/2H/starter min), margin
// buckets, per-season, and walk-forward ridge regression (train prior
// seasons, test next; standardized on train only, lambda=10) predicting
// total_diff, margin_top, abs_margin, second_half_diff, starter_min,
// plus logistic top-team win prob. Writes results.json/.csv here.
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const GAMES=path.join(ROOT,'data','clean','nba','games.csv');
const QUARTERS=path.join(ROOT,'model','intra-game','quarters.csv');
const args=process.argv.slice(2);
const mgIdx=args.indexOf('--min-games');
const MIN_GAMES=mgIdx>=0?+args[mgIdx+1]||10:10;
const noWrite=args.includes('--no-write');
function readCsv(file){if(!fs.existsSync(file)){console.warn('missing '+file);return[]}
 const text=fs.readFileSync(file,'utf8'),rows=[];let row=[],f='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'&&text[i+1]==='"'){f+='"';i++}else if(c==='"')q=false;else f+=c}
  else if(c==='"')q=true;else if(c===','){row.push(f);f=''}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);f='';
   if(row.length>1||row[0]!=='')rows.push(row);row=[]}else f+=c}
 if(f!==''||row.length){row.push(f);rows.push(row)}
 if(!rows.length)return[];const h=rows[0];
 return rows.slice(1).map(cells=>{const o={};h.forEach((k,i)=>o[k]=cells[i]);return o})}
const num=v=>{const n=Number(v);return v!==''&&v!=null&&isFinite(n)?n:null};
const round=(v,d=3)=>v==null||!isFinite(v)?null:+v.toFixed(d);
function stats(a){a=a.filter(v=>typeof v==='number'&&isFinite(v));if(!a.length)return null;
 const n=a.length,mean=a.reduce((s,x)=>s+x,0)/n;
 const sd=n>1?Math.sqrt(a.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)):0;
 const s=[...a].sort((x,y)=>x-y),q=p=>s[Math.min(n-1,Math.max(0,Math.floor(p*n)))];
 return{n,mean:round(mean,2),sd:round(sd,2),median:round(q(.5),2),
  p10:round(q(.1),2),p25:round(q(.25),2),p75:round(q(.75),2),p90:round(q(.9),2),
  min:round(s[0],2),max:round(s[n-1],2)}}
const rate=a=>a.length?round(a.filter(Boolean).length/a.length,4):null;
// --- build pregame rows ---
const quarters=new Map(readCsv(QUARTERS).map(r=>[r.game_id,r]));
const games=readCsv(GAMES).filter(g=>g.completed==='true')
 .sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const rec=new Map(),lastDate=new Map(); // season|team -> {w,l}
const rows=[];
for(const g of games){
 const season=num(g.season),home=g.home_team,away=g.away_team;
 const key=t=>season+'|'+t;
 const rh=rec.get(key(home))||{w:0,l:0},ra=rec.get(key(away))||{w:0,l:0};
 const gh=rh.w+rh.l,ga=ra.w+ra.l;
 const wpH=gh?rh.w/gh:null,wpA=ga?ra.w/ga:null;
 // ranks among teams seen this season with >=MIN_GAMES
 let rankH=null,rankA=null;
 if(gh>=MIN_GAMES&&ga>=MIN_GAMES){
  const table=[];
  for(const[k,v]of rec){const[s,t]=k.split('|');if(+s!==season)continue;
   const gp=v.w+v.l;if(gp>=MIN_GAMES)table.push({t,wp:v.w/gp,w:v.w})}
  table.sort((x,y)=>y.wp-x.wp||y.w-x.w||x.t.localeCompare(y.t));
  rankH=table.findIndex(x=>x.t===home)+1||null;
  rankA=table.findIndex(x=>x.t===away)+1||null;
 }
 const hs=num(g.home_score),as=num(g.away_score),tl=num(g.total_line),
  tp=num(g.total_points),sh=num(g.spread_home);
 const tHome=lastDate.get(key(home)),tAway=lastDate.get(key(away));
 const kick=Date.parse(g.kickoff_utc);
 const restH=tHome?(kick-tHome)/864e5:null,restA=tAway?(kick-tAway)/864e5:null;
 if(rankH&&rankA&&hs!=null&&as!=null){
  const homeTop=rankH<=8&&rankA>=23,awayTop=rankA<=8&&rankH>=23;
  const cat=homeTop||awayTop?'top8_vs_bottom8'
   :(rankH<=8&&rankA<=8?'top8_vs_top8'
   :(rankH>=23&&rankA>=23?'bottom8_vs_bottom8':'other'));
  const topIsHome=homeTop?true:awayTop?false:(wpH>=wpA);
  const q=quarters.get(g.game_id);
  const tier=r=>r<=8?'top':(r>=23?'bottom':'middle');
  const tierHome=tier(rankH),tierAway=tier(rankA);
  rows.push({game_id:g.game_id,season,date:g.kickoff_utc,home,away,cat,
   tier_home:tierHome,tier_away:tierAway,combo:tierHome+'_'+tierAway,
   spread_home:sh,margin_home:hs-as,home_won:hs>as?1:0,
   home_cover:sh==null?null:((hs-as+sh)>0?1:0),
   rank_home:rankH,rank_away:rankA,wp_home:round(wpH,4),wp_away:round(wpA,4),
   games_home:gh,games_away:ga,home_is_top:topIsHome?1:0,
   winpct_diff:round(Math.abs(wpH-wpA),4),
   rank_diff:Math.abs(rankH-rankA),
   spread_top:sh==null?null:(topIsHome?sh:-sh), // negative = top favored
   spread_abs:sh==null?null:Math.abs(sh),total_line:tl,total_points:tp,
   total_diff:tl!=null&&tp!=null?tp-tl:null,
   margin_top:topIsHome?hs-as:as-hs,abs_margin:Math.abs(hs-as),
   top_won:(topIsHome?hs>as:as>hs)?1:0,
   top_cover:sh==null?null:(((topIsHome?hs-as:as-hs)+(topIsHome?sh:-sh))>0?1:0),
   went_over:tl!=null&&tp!=null?(tp>tl?1:0):null,
   rest_diff:restH!=null&&restA!=null?round((topIsHome?restH-restA:restA-restH),2):null,
   half_margin_abs:q?num(q.half_margin_abs):null,
   half_total:q?num(q.half_total):null,
   second_half_total:q?num(q.second_half_total):null,
   second_half_diff:q&&num(q.second_half_total)!=null&&num(q.half_total)!=null
     ?num(q.second_half_total)-num(q.half_total):null,
   q3_total:q?num(q.q3_total):null,q4_total:q?num(q.q4_total):null,
   starter_min:q?num(q.starter_min_mean):null});
 }
 // update AFTER (no leakage)
 const upd=(t,won)=>{const r=rec.get(key(t))||{w:0,l:0};won?r.w++:r.l++;rec.set(key(t),r);
  lastDate.set(key(t),kick)};
 if(hs!=null&&as!=null){upd(home,hs>as);upd(away,as>hs)}
}
function summarize(list){
 if(!list.length)return{n:0};
 const buckets=[['0-5',0,5],['6-10',6,10],['11-15',11,15],['16-20',16,20],
  ['21-30',21,30],['31+',31,999]].map(([k,lo,hi])=>({bucket:k,
   n:list.filter(r=>r.abs_margin>=lo&&r.abs_margin<=hi).length,
   pct:round(list.filter(r=>r.abs_margin>=lo&&r.abs_margin<=hi).length/list.length,4)}));
 const halfBuckets=[['0-5',0,5],['6-10',6,10],['11-15',11,15],['16-20',16,20],['21+',21,999]]
  .map(([k,lo,hi])=>{const s=list.filter(r=>r.half_margin_abs!=null&&r.half_margin_abs>=lo&&r.half_margin_abs<=hi);
   return{bucket:k,n:s.length,
    second_half_diff:stats(s.map(r=>r.second_half_diff)),
    starter_min:stats(s.map(r=>r.starter_min)),
    q3:stats(s.map(r=>r.q3_total)),q4:stats(s.map(r=>r.q4_total))}});
 return{n:list.length,top_win_rate:rate(list.map(r=>r.top_won)),
  top_cover_rate:rate(list.filter(r=>r.top_cover!=null).map(r=>r.top_cover)),
  over_rate:rate(list.filter(r=>r.went_over!=null).map(r=>r.went_over)),
  winpct_diff:stats(list.map(r=>r.winpct_diff)),
  spread_top:stats(list.map(r=>r.spread_top)),
  total_line:stats(list.map(r=>r.total_line)),
  total_points:stats(list.map(r=>r.total_points)),
  total_diff:stats(list.map(r=>r.total_diff)),
  margin_top:stats(list.map(r=>r.margin_top)),
  abs_margin:stats(list.map(r=>r.abs_margin)),
  half_margin_abs:stats(list.map(r=>r.half_margin_abs)),
  second_half_diff:stats(list.map(r=>r.second_half_diff)),
  starter_min:stats(list.map(r=>r.starter_min)),
  margin_buckets:buckets,half_margin_buckets:halfBuckets}}
const TIERS=['top','middle','bottom'];
const COMBOS=TIERS.flatMap(h=>TIERS.map(a=>h+'_'+a)); // ordered home_away, 9
function summarizeCombo(list){
 if(!list.length)return{n:0};
 const base=summarize(list);
 return{n:list.length,
  home_win_rate:rate(list.map(r=>r.home_won)),
  home_cover_rate:rate(list.filter(r=>r.home_cover!=null).map(r=>r.home_cover)),
  over_rate:base.over_rate,
  spread_home:stats(list.map(r=>r.spread_home)),
  total_line:base.total_line,total_points:base.total_points,
  total_diff:base.total_diff, // actual - closing total
  margin_home:stats(list.map(r=>r.margin_home)),
  abs_margin:base.abs_margin,half_margin_abs:base.half_margin_abs,
  second_half_diff:base.second_half_diff,starter_min:base.starter_min,
  margin_buckets:base.margin_buckets,half_margin_buckets:base.half_margin_buckets}}
// --- ridge regression, walk-forward by season ---
const FEATURES=['winpct_diff','rank_diff','spread_top','total_line','home_is_top','rest_diff'];
const TARGETS=['total_diff','margin_top','abs_margin','second_half_diff','starter_min'];
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[c],M[p]]=[M[p],M[c]];const d=M[c][c]||1e-9;
  for(let j=c;j<=n;j++)M[c][j]/=d;
  for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c];
   for(let j=c;j<=n;j++)M[r][j]-=f*M[c][j]}}
 return M.map(r=>r[n])}
function fitRidge(train,target,lambda=10){
 const usable=train.filter(r=>r[target]!=null&&FEATURES.every(f=>r[f]!=null));
 if(usable.length<50)return null;
 const mu={},sd={};
 for(const f of FEATURES){const s=stats(usable.map(r=>r[f]));mu[f]=s.mean;sd[f]=s.sd||1}
 const yMu=usable.reduce((s,r)=>s+r[target],0)/usable.length;
 const X=usable.map(r=>FEATURES.map(f=>(r[f]-mu[f])/sd[f]));
 const y=usable.map(r=>r[target]-yMu);
 const p=FEATURES.length,A=Array.from({length:p},()=>Array(p).fill(0)),b=Array(p).fill(0);
 X.forEach((x,i)=>{for(let j=0;j<p;j++){b[j]+=x[j]*y[i];
  for(let k=0;k<p;k++)A[j][k]+=x[j]*x[k]}});
 for(let j=0;j<p;j++)A[j][j]+=lambda;
 const w=solve(A,b);
 return{target,n_train:usable.length,intercept:round(yMu,4),mu,sd,
  weights:Object.fromEntries(FEATURES.map((f,i)=>[f,round(w[i],4)])),
  raw_weights:Object.fromEntries(FEATURES.map((f,i)=>[f,round(w[i]/sd[f],5)])),
  predict:r=>yMu+FEATURES.reduce((s,f,i)=>s+w[i]*((r[f]-mu[f])/sd[f]),0)}}
function evalPred(list,target,predict,base){
 const u=list.filter(r=>r[target]!=null&&FEATURES.every(f=>r[f]!=null));
 if(!u.length)return null;
 const mae=a=>a.reduce((s,x)=>s+Math.abs(x),0)/a.length;
 const rmse=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);
 const err=u.map(r=>predict(r)-r[target]),berr=u.map(r=>base-r[target]);
 const yMu=u.reduce((s,r)=>s+r[target],0)/u.length;
 const ssTot=u.reduce((s,r)=>s+(r[target]-yMu)**2,0);
 const ssRes=err.reduce((s,x)=>s+x*x,0);
 return{n:u.length,mae:round(mae(err),3),baseline_mae:round(mae(berr),3),
  rmse:round(rmse(err),3),r2:round(1-ssRes/ssTot,4),
  directional:target==='total_diff'
   ?rate(u.filter(r=>Math.abs(predict(r))>=1).map(r=>Math.sign(predict(r))===Math.sign(r[target])))
   :null,
  directional_n:target==='total_diff'?u.filter(r=>Math.abs(predict(r))>=1).length:null}}
const mismatch=rows.filter(r=>r.cat==='top8_vs_bottom8');
const seasons=[...new Set(rows.map(r=>r.season))].sort((a,b)=>a-b);
const walkForward={};
for(const target of TARGETS){
 const folds=[];
 for(const s of seasons){if(s<2021)continue;
  const train=mismatch.filter(r=>r.season<s),test=mismatch.filter(r=>r.season===s);
  const m=fitRidge(train,target);if(!m||!test.length)continue;
  folds.push({test_season:s,...evalPred(test,target,m.predict,m.intercept)})}
 // pooled: refit each fold predictions already; also final model all data
 const final=fitRidge(mismatch,target);
 walkForward[target]={folds,final_model:final?{n_train:final.n_train,
  intercept:final.intercept,mu:final.mu,sd:final.sd,weights:final.weights,
  raw_weights:final.raw_weights}:null};
}
// logistic win prob (gradient descent, standardized, L2)
function fitLogistic(train){
 const u=train.filter(r=>FEATURES.every(f=>r[f]!=null));if(u.length<50)return null;
 const mu={},sd={};for(const f of FEATURES){const s=stats(u.map(r=>r[f]));mu[f]=s.mean;sd[f]=s.sd||1}
 const X=u.map(r=>FEATURES.map(f=>(r[f]-mu[f])/sd[f])),y=u.map(r=>r.top_won);
 let w=Array(FEATURES.length).fill(0),b0=0;
 for(let it=0;it<800;it++){const gw=Array(w.length).fill(0);let gb=0;
  X.forEach((x,i)=>{const z=b0+x.reduce((s,v,j)=>s+v*w[j],0);
   const p=1/(1+Math.exp(-z)),e=p-y[i];gb+=e;x.forEach((v,j)=>gw[j]+=e*v)});
  b0-=0.1*gb/u.length;w=w.map((v,j)=>v-0.1*(gw[j]/u.length+0.01*v))}
 return{intercept:round(b0,4),mu,sd,
  weights:Object.fromEntries(FEATURES.map((f,i)=>[f,round(w[i],4)])),
  predict:r=>1/(1+Math.exp(-(b0+FEATURES.reduce((s,f,i)=>s+w[i]*((r[f]-mu[f])/sd[f]),0))))}}
const logFolds=[];
for(const s of seasons){if(s<2021)continue;
 const m=fitLogistic(mismatch.filter(r=>r.season<s));
 const test=mismatch.filter(r=>r.season===s&&FEATURES.every(f=>r[f]!=null));
 if(!m||!test.length)continue;
 const ps=test.map(r=>m.predict(r));
 logFolds.push({test_season:s,n:test.length,
  accuracy:round(test.filter((r,i)=>(ps[i]>=.5)===(r.top_won===1)).length/test.length,4),
  brier:round(test.reduce((sum,r,i)=>sum+(ps[i]-r.top_won)**2,0)/test.length,4),
  mean_pred:round(ps.reduce((a,x)=>a+x,0)/ps.length,4),
  actual_rate:rate(test.map(r=>r.top_won))})}
const finalLog=fitLogistic(mismatch);
const result={generated_at:new Date().toISOString(),min_games:MIN_GAMES,
 definition:'Top8 rank<=8 and bottom8 rank>=23 by pregame current-season win% (both >=min_games); no leakage',
 note:'Descriptive + walk-forward ridge. Spread/total_line are market inputs, so coefficients are not standalone edge. Paper only.',
 counts:Object.fromEntries(['top8_vs_bottom8','top8_vs_top8','bottom8_vs_bottom8','other']
  .map(c=>[c,rows.filter(r=>r.cat===c).length])),
 categories:Object.fromEntries(['top8_vs_bottom8','top8_vs_top8','bottom8_vs_bottom8','other']
  .map(c=>[c,summarize(rows.filter(r=>r.cat===c))])),
 tier_definition:'top=rank 1-8, middle=9-22, bottom/under=23-30, pregame rank, both >=min_games; combo ordered home_tier_away_tier, home perspective; total_diff = actual - closing total',
 tier_combos:Object.fromEntries(COMBOS.map(c=>[c,summarizeCombo(rows.filter(r=>r.combo===c))])),
 tier_combos_by_season:Object.fromEntries(COMBOS.map(c=>[c,
  Object.fromEntries(seasons.map(s=>{const v=summarizeCombo(rows.filter(r=>r.combo===c&&r.season===s));
   return[s,v.n?{n:v.n,home_win_rate:v.home_win_rate,home_cover_rate:v.home_cover_rate,
    over_rate:v.over_rate,spread_home_mean:v.spread_home&&v.spread_home.mean,
    total_diff_mean:v.total_diff&&v.total_diff.mean,total_diff_sd:v.total_diff&&v.total_diff.sd,
    margin_home_mean:v.margin_home&&v.margin_home.mean,abs_margin_mean:v.abs_margin&&v.abs_margin.mean,
    second_half_diff_mean:v.second_half_diff&&v.second_half_diff.mean,
    starter_min_mean:v.starter_min&&v.starter_min.mean}:{n:0}]}))])),
 top8_vs_bottom8_by_season:Object.fromEntries(seasons.map(s=>
  [s,summarize(mismatch.filter(r=>r.season===s))])),
 features:FEATURES,walk_forward_ridge:walkForward,
 logistic_top_win:{folds:logFolds,final_model:finalLog?{intercept:finalLog.intercept,
  mu:finalLog.mu,sd:finalLog.sd,weights:finalLog.weights}:null}};
const pct=v=>v==null?'n/a':(100*v).toFixed(1)+'%';
const f=(s,k)=>s&&s[k]!=null?s[k].toFixed(2):'n/a';
console.log(`Strength of Teams: top8 vs bottom8, pregame rank, min_games=${MIN_GAMES}, no leakage`);
for(const c of Object.keys(result.categories)){const s=result.categories[c];
 console.log(`\n${c} n=${s.n} topWin=${pct(s.top_win_rate)} topCover=${pct(s.top_cover_rate)} over=${pct(s.over_rate)}`);
 if(!s.n)continue;
 console.log(` spread_top mean=${f(s.spread_top,'mean')} sd=${f(s.spread_top,'sd')} median=${f(s.spread_top,'median')}`);
 console.log(` total_line mean=${f(s.total_line,'mean')} total_points mean=${f(s.total_points,'mean')} total_diff mean=${f(s.total_diff,'mean')} sd=${f(s.total_diff,'sd')}`);
 console.log(` margin_top mean=${f(s.margin_top,'mean')} sd=${f(s.margin_top,'sd')} abs_margin mean=${f(s.abs_margin,'mean')}`);
 console.log(` 2H-1H mean=${f(s.second_half_diff,'mean')} starter_min mean=${f(s.starter_min,'mean')}`);
 console.log(' margin buckets '+s.margin_buckets.map(b=>`${b.bucket}:${pct(b.pct)}`).join(' '));
 console.log(' half buckets '+s.half_margin_buckets.map(b=>
  `${b.bucket}(n=${b.n},2H-1H=${f(b.second_half_diff,'mean')},starter=${f(b.starter_min,'mean')})`).join(' '))}
console.log('\nTier combos (ordered home vs away; top 1-8, middle 9-22, bottom/under 23-30):');
console.log(' combo          n  homeWin homeCover  over  spread_home total_diff(actual-closing) margin_home absMargin 2H-1H starter');
for(const c of COMBOS){const v=result.tier_combos[c];if(!v.n){console.log(' '+c+' n=0');continue}
 console.log(' '+c.padEnd(14)+' '+String(v.n).padStart(5)+'  '+pct(v.home_win_rate).padStart(6)+'  '+
  pct(v.home_cover_rate).padStart(7)+'  '+pct(v.over_rate).padStart(6)+'  '+
  f(v.spread_home,'mean').padStart(9)+'  '+f(v.total_diff,'mean').padStart(8)+' (sd '+f(v.total_diff,'sd')+')  '+
  f(v.margin_home,'mean').padStart(8)+'  '+f(v.abs_margin,'mean').padStart(7)+'  '+
  f(v.second_half_diff,'mean').padStart(6)+'  '+f(v.starter_min,'mean'))}
console.log('\nWalk-forward ridge (top8_vs_bottom8, test 2021+):');
for(const t of TARGETS){const wf=walkForward[t];
 console.log(` ${t}: `+wf.folds.map(x=>`${x.test_season} MAE=${x.mae} base=${x.baseline_mae} R2=${x.r2}`+
  (x.directional!=null?` dir=${pct(x.directional)}(n=${x.directional_n})`:'')).join(' | '));
 if(wf.final_model)console.log(`  final intercept=${wf.final_model.intercept} raw_weights=`+
  JSON.stringify(wf.final_model.raw_weights))}
console.log('\nLogistic top win: '+logFolds.map(x=>
 `${x.test_season} acc=${pct(x.accuracy)} brier=${x.brier} pred=${pct(x.mean_pred)} actual=${pct(x.actual_rate)}`).join(' | '));
if(!noWrite){
 fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify(result,null,2)+'\n');
 const lines=['category,season,n,top_win_rate,top_cover_rate,over_rate,spread_top_mean,total_line_mean,total_diff_mean,total_diff_sd,margin_top_mean,abs_margin_mean,second_half_diff_mean,starter_min_mean'];
 const push=(c,s,v)=>{if(v&&v.n)lines.push([c,s,v.n,v.top_win_rate,v.top_cover_rate,v.over_rate,
  v.spread_top&&v.spread_top.mean,v.total_line&&v.total_line.mean,v.total_diff&&v.total_diff.mean,
  v.total_diff&&v.total_diff.sd,v.margin_top&&v.margin_top.mean,v.abs_margin&&v.abs_margin.mean,
  v.second_half_diff&&v.second_half_diff.mean,v.starter_min&&v.starter_min.mean].join(','))};
 for(const c of Object.keys(result.categories))push(c,'ALL',result.categories[c]);
 for(const s of seasons)push('top8_vs_bottom8',s,result.top8_vs_bottom8_by_season[s]);
 lines.push('tier_combo_home_away,season,n,home_win_rate,home_cover_rate,over_rate,spread_home_mean,total_line_mean,total_diff_mean,total_diff_sd,margin_home_mean,abs_margin_mean,second_half_diff_mean,starter_min_mean');
 const pushCombo=(c,s,v)=>{if(v&&v.n)lines.push([c,s,v.n,v.home_win_rate,v.home_cover_rate,v.over_rate,
  v.spread_home&&v.spread_home.mean,v.total_line&&v.total_line.mean,v.total_diff&&v.total_diff.mean,
  v.total_diff&&v.total_diff.sd,v.margin_home&&v.margin_home.mean,v.abs_margin&&v.abs_margin.mean,
  v.second_half_diff&&v.second_half_diff.mean,v.starter_min&&v.starter_min.mean].join(','))};
 for(const c of COMBOS){pushCombo(c,'ALL',result.tier_combos[c]);
  for(const s of seasons){const v=result.tier_combos_by_season[c][s];
   if(v&&v.n)lines.push([c,s,v.n,v.home_win_rate,v.home_cover_rate,v.over_rate,v.spread_home_mean,'',
    v.total_diff_mean,v.total_diff_sd,v.margin_home_mean,v.abs_margin_mean,
    v.second_half_diff_mean,v.starter_min_mean].join(','))}}
 fs.writeFileSync(path.join(__dirname,'results.csv'),lines.join('\n')+'\n');
 console.log('\nWrote results.json + results.csv in '+__dirname)}
