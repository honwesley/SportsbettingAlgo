// NBA model checks: the game table's line signs, the possession formula, the leakage test for the features
// (change every result from a time on, and no earlier feature may move), and the backtest's math (ridge, the
// neural net, betting and Holm). Uses the real table if it's there, else a small made-up league.
//   node test/nba.test.js
'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path'),C=require('../model/build/common.js');
const B=require('../model/build/nba.js'),F=require('../model/features/nba.js'),M=require('../model/backtesting/nba-v1.js');

// line sign comes from the favorite named in the text
assert.strictEqual(B.homeSpread({details:'ATL -5.5',spread:-5.5},'ATL','LAC'),-5.5);
assert.strictEqual(B.homeSpread({details:'LAC -5.5',spread:-5.5},'ATL','LAC'),5.5);
assert.strictEqual(B.homeSpread({details:'EVEN',spread:0},'ATL','LAC'),0);
// possessions: the average of both teams' estimates
assert.strictEqual(F.poss({fga:90,fta:20,oreb:10,tov:14,opp_fga:88,opp_fta:25,opp_oreb:12,opp_tov:12}),(90+8.8-10+14+88+11-12+12)/2);

// a made-up league if the real one isn't built
function fake(){const teams=['ATL','BOS','DEN','LAL'],games=[],tr=[],pl=[];let id=0,t=Date.parse('2024-10-22T23:00Z');
 for(let d=0;d<60;d++){const a=teams[d%4],b=teams[(d+1+(d>>2))%4];if(a===b)continue;const gid='nba:'+(++id),k=new Date(t+d*86400e3*1.3).toISOString().slice(0,16)+'Z';
  const hs=100+(d*7)%25,as=98+(d*11)%27;games.push(C.finish({game_id:gid,sport:'nba',season:2024,season_type:'regular',kickoff_utc:k,home_team:a,away_team:b,home_id:a,away_id:b,neutral:false,spread_home:-2,total_line:220,completed:true,home_score:hs,away_score:as}));
  for(const [me,op,ps,os,h] of[[a,b,hs,as,1],[b,a,as,hs,0]]){tr.push({game_id:gid,season:2024,season_type:'regular',kickoff_utc:k,team:me,team_id:me,opp:op,home:h,neutral:0,venue_tz:B.TZ[a],pts:ps,opp_pts:os,
   fgm:40,fga:88,tpm:12+d%5,tpa:35,ftm:15,fta:20,oreb:10,dreb:33,tov:13,opp_fga:87,opp_tpm:11,opp_tpa:34,opp_fta:21,opp_oreb:9,opp_dreb:34,opp_tov:14,spread:h?-2:2,total_line:220});
   for(let p=0;p<8;p++)pl.push({game_id:gid,kickoff_utc:k,team_id:me,player_id:me+p,min:p<5?34:(d%3?12:0),starter:p<5?1:0,dnp:p===0&&d%9===0?1:0})}}
 return{games,teams:tr,players:pl}}
const real=fs.existsSync(path.join(C.DATA,'clean/nba/games.csv'));
let {games,teams,players}=real?F.load():fake();
if(real){games=games.filter(g=>g.season===games[0].season).slice(0,500);const ids=new Set(games.map(g=>g.game_id));teams=teams.filter(r=>ids.has(r.game_id));players=players.filter(r=>ids.has(r.game_id))}

// the leakage test
const key=rows=>new Map(rows.map(r=>[r.game_id,JSON.stringify(r)]));
const base=key(F.buildFeatures(games,teams,players));
const cuts=[...new Set(games.map(g=>g.kickoff_utc))];
for(const t of [cuts[Math.floor(cuts.length*0.3)],cuts[Math.floor(cuts.length*0.6)],cuts[cuts.length-1]]){
 const g2=games.map(g=>g.kickoff_utc<t?g:C.finish(Object.assign({},g,{home_score:150,away_score:60}))),
  t2=teams.map(r=>r.kickoff_utc<t?r:Object.assign({},r,{pts:r.home?150:60,opp_pts:r.home?60:150,tpm:30,fga:60,opp_tpm:1,tov:2})),
  p2=players.map(p=>p.kickoff_utc<t?p:Object.assign({},p,{min:p.dnp?0:48})); // who sat is pregame; minutes played are not
 const after=key(F.buildFeatures(g2,t2,p2));let checked=0;
 for(const g of games)if(g.kickoff_utc<=t){assert.strictEqual(after.get(g.game_id),base.get(g.game_id),`game ${g.game_id} saw a result from ${t}`);checked++}
 assert.ok(checked>0)}
// and a later game DOES move (the features aren't just constant)
{const t=cuts[Math.floor(cuts.length*0.3)],t2=teams.map(r=>r.kickoff_utc<t?Object.assign({},r,{pts:r.pts+30}):r);
 const after=key(F.buildFeatures(games,t2,players));assert.ok(games.some(g=>g.kickoff_utc>t&&after.get(g.game_id)!==base.get(g.game_id)))}

// ridge recovers a planted weight; centered on a prior it stays near the prior with little data
{const X=[],y=[];let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647-0.5;for(let i=0;i<4000;i++){const a=r(),b=r();X.push([a,b]);y.push(3*a+0.2*r())}
 const w=M.ridge(X,y,1,[0,0]);assert.ok(Math.abs(w[0]-3)<0.05&&Math.abs(w[1])<0.05,JSON.stringify(w));
 const w2=M.ridge(X.slice(0,5),y.slice(0,5),1e6,[1,1]);assert.ok(Math.abs(w2[0]-1)<0.01&&Math.abs(w2[1]-1)<0.01)}
// the neural net learns an interaction ridge can't
{let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647*2-1;const X=[],Y=[];for(let i=0;i<3000;i++){const a=r(),b=r();X.push([a,b]);Y.push([a*b*2,0])}
 const net=M.trainMLP(X.slice(0,2500),Y.slice(0,2500),X.slice(2500),Y.slice(2500),{seed:1,hidden:8,epochs:150,decay:0});
 const mse=X.slice(2500).reduce((a,x,i)=>a+(M.mlpPredict(net,x)[0]-Y[2500+i][0])**2,0)/500;assert.ok(mse<0.05,'mlp mse '+mse)}
// betting: -110 pays 0.909, pushes return the stake
assert.deepStrictEqual(M.settle(1,3),{units:100/110,win:1});assert.deepStrictEqual(M.settle(-1,3),{units:-1,win:0});assert.deepStrictEqual(M.settle(1,0),{units:0,win:0.5});
// Holm: the smallest p is compared with alpha/m
assert.deepStrictEqual(M.holm([0.01,0.04,0.03,0.5]),[0.04,0.09,0.09,0.5]);
console.log(`nba: all checks passed (${real?'real table':'made-up league'})`);
