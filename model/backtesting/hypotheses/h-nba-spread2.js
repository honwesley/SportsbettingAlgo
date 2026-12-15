#!/usr/bin/env node
// Fitted NBA spread correction vs opening spread: train <=2024, test 2025-26 CLV.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map();
for(const o of C.readCsv(path.join(C.DATA,'clean/nba/open_lines.csv'))){if(/betfair/i.test(o.book))continue;
 const so=C.num(o.spread_open),sc=C.num(o.spread_close);if(C.ok(so)&&C.ok(sc))opens.set(o.game_id,{so,sc})}
const F=['rest_diff','missing_diff','pace_dev','b2b_count','missing_sum','tank_sum','luck3_sum'];
const rows=[];
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){const g=games.get(r.game_id),o=opens.get(r.game_id);
 if(!g||!o)continue;const x=F.map(k=>C.num(r[k])||0);
 rows.push({x,move:o.sc-o.so,season:+g.season,cover:C.num(g.margin_home)+o.so})}
// ridge
function fit(train,lam=10){const n=F.length;let A=Array.from({length:n},()=>Array(n).fill(0)),b=Array(n).fill(0);
 for(const r of train){for(let i=0;i<n;i++){b[i]+=r.x[i]*r.move;for(let j=0;j<n;j++)A[i][j]+=r.x[i]*r.x[j]}}
 for(let i=0;i<n;i++)A[i][i]+=lam;
 // gaussian elimination
 for(let i=0;i<n;i++){let p=i;for(let r=i;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
  for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
 const w=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i][c]*w[c];w[i]=s/A[i][i]}return w}
const train=rows.filter(r=>r.season<=2024),test=rows.filter(r=>r.season>=2025);
const w=fit(train);console.log('weights',F.map((k,i)=>k+'='+w[i].toFixed(3)).join(' '));
for(const th of [0.5,1,1.5,2]){const bets=test.map(r=>({c:r.x.reduce((s,v,i)=>s+v*w[i],0),r})).filter(z=>Math.abs(z.c)>=th);
 const clv=bets.map(z=>Math.sign(z.c)*z.r.move),wins=bets.filter(z=>-Math.sign(z.c)*z.r.cover>0).length // +correction = spread moves toward away, bet away;
 console.log('thresh',th,'bets',bets.length,'mean CLV',bets.length?(clv.reduce((a,b)=>a+b,0)/bets.length).toFixed(2):'-','cover%',bets.length?(100*wins/bets.length).toFixed(1):'-')}
console.log('train',train.length,'test',test.length);
