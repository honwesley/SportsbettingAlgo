// Team Scoring: season-to-date avg points scored/allowed (pregame, no leakage)
// vs listed (closing) total. Ridge walk-forward predicts total_diff.
// Possessions/pace: used only if a pace/possessions column exists in games.csv;
// otherwise skipped (pace proxy = (ppg+papg)/2 per team).
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const CSV=path.join(ROOT,'data','clean','nba','games.csv');
function parseCSV(t){const L=t.trim().split(/\r?\n/),H=L[0].split(',');return L.slice(1).map(l=>{const v=l.split(',');const o={};H.forEach((h,i)=>o[h]=v[i]);return o;});}
const rows=parseCSV(fs.readFileSync(CSV,'utf8'))
 .filter(r=>r.completed==='true'&&+r.total_line>0&&r.home_score!=='')
 .sort((a,b)=>a.kickoff_utc<b.kickoff_utc?-1:1);
const hasPace=rows.length&&('pace'in rows[0]||'possessions'in rows[0]||'home_pace'in rows[0]);
const MIN=10,stats={},data=[];
for(const r of rows){
 const key=s=>r.season+':'+s;
 const H=stats[key(r.home_team)],A=stats[key(r.away_team)];
 if(H&&A&&H.g>=MIN&&A.g>=MIN){
  const hppg=H.pf/H.g,hpapg=H.pa/H.g,appg=A.pf/A.g,apapg=A.pa/A.g;
  const expHome=(hppg+apapg)/2,expAway=(appg+hpapg)/2,expTotal=expHome+expAway;
  const listed=+r.total_line,diff=+r.total_points-listed;
  data.push({season:+r.season,hppg,hpapg,appg,apapg,expTotal,listed,
   gap:expTotal-listed,ppgSum:hppg+appg,papgSum:hpapg+apapg,
   paceProxy:(hppg+hpapg+appg+apapg)/2,spread:+r.spread_home||0,
   diff,over:diff>0?1:0,total:+r.total_points});
 }
 // update AFTER feature capture: no leakage
 const upd=(t,pf,pa)=>{const k=key(t);stats[k]=stats[k]||{g:0,pf:0,pa:0};stats[k].g++;stats[k].pf+=pf;stats[k].pa+=pa;};
 upd(r.home_team,+r.home_score,+r.away_score);upd(r.away_team,+r.away_score,+r.home_score);
}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)));};
const corr=(x,y)=>{const mx=mean(x),my=mean(y);let n=0,dx=0,dy=0;x.forEach((v,i)=>{n+=(v-mx)*(y[i]-my);dx+=(v-mx)**2;dy+=(y[i]-my)**2;});return n/Math.sqrt(dx*dy);};
console.log(`Team Scoring: pregame season-to-date ppg/papg, min_games=${MIN}, no leakage`);
console.log(`possessions/pace column: ${hasPace?'present (used)':'NOT in games.csv — skipped, pace proxy only'}`);
console.log(`n=${data.length} seasons ${data[0].season}-${data[data.length-1].season}`);
console.log(`expTotal mean=${mean(data.map(d=>d.expTotal)).toFixed(2)} listed mean=${mean(data.map(d=>d.listed)).toFixed(2)} gap mean=${mean(data.map(d=>d.gap)).toFixed(2)} sd=${sd(data.map(d=>d.gap)).toFixed(2)}`);
console.log(`total_diff mean=${mean(data.map(d=>d.diff)).toFixed(2)} sd=${sd(data.map(d=>d.diff)).toFixed(2)} over=${(100*mean(data.map(d=>d.over))).toFixed(1)}%`);
console.log(`corr gap vs total_diff=${corr(data.map(d=>d.gap),data.map(d=>d.diff)).toFixed(3)}  corr expTotal vs actual=${corr(data.map(d=>d.expTotal),data.map(d=>d.total)).toFixed(3)}  corr listed vs actual=${corr(data.map(d=>d.listed),data.map(d=>d.total)).toFixed(3)}`);
// gap buckets
const buckets=[[-99,-10],[-10,-5],[-5,-2],[-2,0],[0,2],[2,5],[5,10],[10,99]];
const bucketRows=buckets.map(([lo,hi])=>{const s=data.filter(d=>d.gap>=lo&&d.gap<hi);
 return{lo,hi,n:s.length,over:s.length?+(100*mean(s.map(d=>d.over))).toFixed(1):null,
  diff:s.length?+mean(s.map(d=>d.diff)).toFixed(2):null};});
console.log('gap buckets (expTotal-listed):');
bucketRows.forEach(b=>console.log(` [${b.lo},${b.hi}) n=${b.n} over=${b.over}% diff=${b.diff}`));
// thresholds: bet over if gap>=t, under if gap<=-t
const thr=[0,2,3,5,8].map(t=>{const s=data.filter(d=>Math.abs(d.gap)>=t);
 const hits=s.filter(d=>(d.gap>0)===(d.diff>0)).length;
 return{t,n:s.length,hit:s.length?+(100*hits/s.length).toFixed(1):null};});
console.log('directional by |gap|>=t:',thr.map(x=>`t${x.t}: n=${x.n} hit=${x.hit}%`).join(' | '));
// ridge walk-forward
const FEATS=['gap','ppgSum','papgSum','paceProxy','listed','spread'];
function ridge(train,lambda=10){
 const mu={},sg={};FEATS.forEach(f=>{mu[f]=mean(train.map(d=>d[f]));sg[f]=sd(train.map(d=>d[f]))||1;});
 const ym=mean(train.map(d=>d.diff)),k=FEATS.length;
 const A=Array.from({length:k},()=>Array(k).fill(0)),b=Array(k).fill(0);
 for(const d of train){const x=FEATS.map(f=>(d[f]-mu[f])/sg[f]),y=d.diff-ym;
  x.forEach((xi,i)=>{b[i]+=xi*y;x.forEach((xj,j)=>A[i][j]+=xi*xj);});}
 for(let i=0;i<k;i++)A[i][i]+=lambda;
 // gaussian elimination
 const M=A.map((r,i)=>[...r,b[i]]);
 for(let i=0;i<k;i++){let p=i;for(let r=i;r<k;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;[M[i],M[p]]=[M[p],M[i]];
  for(let r=0;r<k;r++){if(r===i)continue;const f=M[r][i]/M[i][i];for(let c=i;c<=k;c++)M[r][c]-=f*M[i][c];}}
 const w=M.map((r,i)=>r[k]/r[i]);
 return{mu,sg,ym,w,predict:d=>ym+FEATS.reduce((s,f,i)=>s+w[i]*(d[f]-mu[f])/sg[f],0)};
}
const seasons=[...new Set(data.map(d=>d.season))].sort();
const folds=[];
for(const s of seasons.filter(s=>s>=2021)){
 const train=data.filter(d=>d.season<s),test=data.filter(d=>d.season===s);
 if(train.length<500||!test.length)continue;
 const m=ridge(train),pred=test.map(d=>m.predict(d));
 const mae=mean(test.map((d,i)=>Math.abs(d.diff-pred[i])));
 const base=mean(test.map(d=>Math.abs(d.diff-mean(train.map(x=>x.diff)))));
 const dir=test.filter((d,i)=>(pred[i]>0)===(d.diff>0)).length/test.length;
 folds.push({season:s,n:test.length,mae:+mae.toFixed(3),base:+base.toFixed(3),dir:+(100*dir).toFixed(1)});
 console.log(`walk-forward ${s}: n=${test.length} MAE=${mae.toFixed(3)} base=${base.toFixed(3)} dir=${(100*dir).toFixed(1)}%`);
}
const final=ridge(data);
const raw={};FEATS.forEach((f,i)=>raw[f]=+(final.w[i]/final.sg[f]).toFixed(5));
const intercept=+(final.ym-FEATS.reduce((s,f,i)=>s+final.w[i]*final.mu[f]/final.sg[f],0)).toFixed(4);
console.log('final intercept=',intercept,'raw_weights=',JSON.stringify(raw));
// per-season
const perSeason=seasons.map(s=>{const t=data.filter(d=>d.season===s);
 return{season:s,n:t.length,gap:+mean(t.map(d=>d.gap)).toFixed(2),diff:+mean(t.map(d=>d.diff)).toFixed(2),over:+(100*mean(t.map(d=>d.over))).toFixed(1)};});
perSeason.forEach(p=>console.log(`season ${p.season} n=${p.n} gap=${p.gap} diff=${p.diff} over=${p.over}%`));
const out={min_games:MIN,has_possessions:!!hasPace,n:data.length,buckets:bucketRows,thresholds:thr,
 folds,per_season:perSeason,intercept,raw_weights:raw,feats:FEATS,
 corr_gap_diff:+corr(data.map(d=>d.gap),data.map(d=>d.diff)).toFixed(3)};
fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify(out,null,1));
fs.writeFileSync(path.join(__dirname,'results.csv'),
 'season,n,gap,diff,over\n'+perSeason.map(p=>[p.season,p.n,p.gap,p.diff,p.over].join(',')).join('\n')+'\n');
console.log('Wrote results.json + results.csv in',__dirname);
