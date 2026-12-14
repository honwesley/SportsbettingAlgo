#!/usr/bin/env node
// NBA pregame features, one row per game, built ONLY from games that finished before tip-off.
// Reads data/clean/nba/games.csv, team_games.csv and player_games.csv (node model/build/nba.js) and writes
// data/features/nba.csv. Run from the repository root:
//   cd ~/Documents/SportbettingAlgo && node model/build/nba.js && node model/features/nba.js
// Spread features are "home minus away" (or home-side flags); total features are sums. The model plan with the
// starting weight of every feature: documentation/messages/2026-12-14-claude-nba-model-plan.md.
'use strict';
const fs=require('fs'),path=require('path'),C=require('../build/common.js');
const {TZ,ALT}=require('../build/nba.js');

const H=3600e3,DAY=24*H;
const PRIOR_GAMES=10;          // last season's ratings count as this many games, regressed 1/3 to the league
const SEASON_SHRINK=1/3;
const LAST=10;                 // "recent" window
const SPREAD=['b2b_home','b2b_away','g3in4_diff','rest_diff','tz_diff','alt_b2b','road_trip_away','net_gap','form_gap','ats10_diff','luck3_diff','missing_diff','tank_diff'];
const TOTAL=['pace_dev','eff_total_gap','b2b_count','luck3_sum','ou10_sum','ftr_sum_z','alt_game','missing_sum','tank_sum'];
const CONTEXT=['postseason','neutral','early_season'];
const FEATURES=[...SPREAD,...TOTAL,...CONTEXT];
// near-pregame: who sat is listed in the box score; inactives are announced before tip-off, but late scratches may slip in
const NEAR_PREGAME=['missing_diff','missing_sum'];
const COLS=['game_id','season','kickoff_utc',...FEATURES,'games_home','games_away'];

const num=v=>v===''||v==null?null:Number(v);
const div=(a,b,d=null)=>b>0?a/b:d;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function poss(r){const o=r.fga+0.44*r.fta-r.oreb+r.tov,d=r.opp_fga+0.44*r.opp_fta-r.opp_oreb+r.opp_tov;return(o+d)/2}

function readRows(file){return C.readCsv(file).map(o=>{for(const k in o)if(k!=='game_id'&&k!=='kickoff_utc'&&k!=='team'&&k!=='opp'&&k!=='season_type'&&k!=='name')o[k]=num(o[k]);return o})}

// one team-game, as the history keeps it (RESULT data, only ever read for later games)
function entry(r){const p=poss(r);return{t:Date.parse(r.kickoff_utc),season:r.season,tz:r.venue_tz,home:r.home,poss:p,pts:r.pts,opp:r.opp_pts,
 tpm:r.tpm,tpa:r.tpa,otpm:r.opp_tpm,otpa:r.opp_tpa,fta:r.fta,fga:r.fga,won:r.pts>r.opp_pts?1:0,
 ats:C.ok(r.spread)?r.pts-r.opp_pts+r.spread:null,ou:C.ok(r.total_line)?r.pts+r.opp_pts-r.total_line:null}}

function buildFeatures(games,teamRows,playerRows){
 const byGame=new Map();for(const r of teamRows){if(!byGame.has(r.game_id))byGame.set(r.game_id,[]);byGame.get(r.game_id).push(r)}
 const plByGame=new Map();for(const p of playerRows){const k=p.game_id+'|'+p.team_id;if(!plByGame.has(k))plByGame.set(k,[]);plByGame.get(k).push(p)}
 const hist=new Map();       // team -> [entry]
 const mins=new Map();       // team_id -> [Map(player -> minutes)] one per team game, newest last
 const league=new Map();     // season -> {pts, poss, tpm, tpa, fta, fga, n}
 const teamSeason=(team,season)=>(hist.get(team)||[]).filter(e=>e.season===season);
 const lg=season=>{const a=league.get(season),b=league.get(season-1),use=a&&a.n>=60?a:(b||a);
  return use?{ortg:100*use.pts/use.poss,pace:use.poss/use.n,tp:use.tpm/use.tpa,ftr:use.fta/use.fga}:{ortg:110,pace:100,tp:0.36,ftr:0.25}};
 // shrunk season ratings: last season (regressed to the league) counts as PRIOR_GAMES games
 function rating(team,season){const L=lg(season),cur=teamSeason(team,season),prev=teamSeason(team,season-1);
  const agg=es=>es.reduce((a,e)=>({pts:a.pts+e.pts,opp:a.opp+e.opp,poss:a.poss+e.poss,tpm:a.tpm+e.tpm,tpa:a.tpa+e.tpa,fta:a.fta+e.fta,fga:a.fga+e.fga,n:a.n+1}),{pts:0,opp:0,poss:0,tpm:0,tpa:0,fta:0,fga:0,n:0});
  const c=agg(cur),p=agg(prev);
  const pr=p.n>=20?{o:L.ortg+(1-SEASON_SHRINK)*(100*p.pts/p.poss-L.ortg),d:L.ortg+(1-SEASON_SHRINK)*(100*p.opp/p.poss-L.ortg),pace:L.pace+(1-SEASON_SHRINK)*(p.poss/p.n-L.pace),tp:L.tp+(1-SEASON_SHRINK)*(p.tpm/p.tpa-L.tp),ftr:L.ftr+(1-SEASON_SHRINK)*(p.fta/p.fga-L.ftr)}
                  :{o:L.ortg,d:L.ortg,pace:L.pace,tp:L.tp,ftr:L.ftr};
  const w=PRIOR_GAMES,ap=w*L.pace; // prior weight in games and in possessions
  return{n:c.n,o:(pr.o*ap+100*c.pts)/(ap+c.poss),d:(pr.d*ap+100*c.opp)/(ap+c.poss),pace:(pr.pace*w+c.poss)/(w+c.n),
   tp:(pr.tp*w*30+c.tpm)/(w*30+c.tpa),ftr:(pr.ftr*w*85+c.fta)/(w*85+c.fga),wins:cur.reduce((a,e)=>a+e.won,0),L}}
 function recent(team,season){const es=teamSeason(team,season).slice(-LAST);
  if(es.length<3)return{luckOff:0,luckDef:0,ats:0,ou:0,net:null};
  const r=rating(team,season),L=r.L,tpa=es.reduce((a,e)=>a+e.tpa,0),otpa=es.reduce((a,e)=>a+e.otpa,0);
  return{luckOff:100*(div(es.reduce((a,e)=>a+e.tpm,0),tpa,r.tp)-r.tp),luckDef:100*(div(es.reduce((a,e)=>a+e.otpm,0),otpa,L.tp)-L.tp),
   ats:mean(es.filter(e=>e.ats!=null).map(e=>e.ats)),ou:mean(es.filter(e=>e.ou!=null).map(e=>e.ou)),
   net:100*es.reduce((a,e)=>a+e.pts-e.opp,0)/es.reduce((a,e)=>a+e.poss,0)}}
 function schedule(team,t,tzNow){const es=hist.get(team)||[],last=es[es.length-1];
  if(!last)return{b2b:0,rest:3,g3:0,tz:0,trip:0};
  const gap=t-last.t,rest=Math.max(0,Math.min(3,Math.round(gap/DAY)-1)),b2b=gap<30*H?1:0,g3=es.filter(e=>t-e.t<84*H).length>=2?1:0;
  let trip=0;for(let i=es.length-1;i>=0&&!es[i].home&&t-es[i].t<14*DAY;i--)trip++;
  return{b2b,rest,g3,tz:gap<5*DAY?Math.abs(tzNow-last.tz):0,trip}}
 // regulars who sat: averaged 20+ minutes over the team's last 10 games, played in one of the last 3, listed as DNP today
 function missing(teamId,gameId){const h=mins.get(String(teamId))||[],last=h.slice(-LAST);if(last.length<5)return 0;
  const today=plByGame.get(gameId+'|'+teamId)||[];let m=0;
  for(const p of today){if(!p.dnp)continue;const avg=last.reduce((a,mp)=>a+(mp.get(String(p.player_id))||0),0)/last.length;
   const lately=h.slice(-3).some(mp=>(mp.get(String(p.player_id))||0)>0);if(avg>=20&&lately)m+=avg/34}
  return m}

 const out=[],sorted=games.slice().sort((a,b)=>a.kickoff_utc.localeCompare(b.kickoff_utc));
 for(let i=0;i<sorted.length;){const t0=sorted[i].kickoff_utc,batch=[];while(i<sorted.length&&sorted[i].kickoff_utc===t0)batch.push(sorted[i++]);
  // 1) features for every game at this tip-off, from history only
  for(const g of batch){const t=Date.parse(g.kickoff_utc),s=g.season,tz=g.neutral&&s===2019&&g.kickoff_utc>'2020-07'?-5:TZ[g.home_team];
   const rh=rating(g.home_team,s),ra=rating(g.away_team,s),L=rh.L,fh=recent(g.home_team,s),fa=recent(g.away_team,s);
   const sh=schedule(g.home_team,t,tz),sa=schedule(g.away_team,t,tz);
   const pace=rh.pace+ra.pace-L.pace,sp=C.ok(g.spread_home)?g.spread_home:0,tl=C.ok(g.total_line)?g.total_line:null;
   const late=g.season_type==='regular'&&g.kickoff_utc.slice(5,10)>='02-15'&&g.kickoff_utc.slice(5,10)<'07-01';
   const tank=r=>late&&r.n>=40&&r.wins/r.n<=0.35?1:0;
   const mh=missing(g.home_id,g.game_id),ma=missing(g.away_id,g.game_id),alt=!g.neutral&&ALT.has(g.home_team)?1:0;
   const f={game_id:g.game_id,season:s,kickoff_utc:g.kickoff_utc,
    b2b_home:sh.b2b,b2b_away:sa.b2b,g3in4_diff:sh.g3-sa.g3,rest_diff:sh.rest-sa.rest,tz_diff:sa.tz-sh.tz,alt_b2b:alt&&sa.b2b?1:0,
    road_trip_away:Math.min(4,Math.max(0,sa.trip-2)),
    net_gap:(rh.o-rh.d-(ra.o-ra.d))*pace/100+sp,          // ratings' margin (no home court) minus the line's margin
    form_gap:fh.net!=null&&fa.net!=null?((fh.net-fa.net)-(rh.o-rh.d-(ra.o-ra.d)))*pace/100:0, // last 10 vs season
    ats10_diff:fh.ats-fa.ats,luck3_diff:(fh.luckOff-fh.luckDef)-(fa.luckOff-fa.luckDef),missing_diff:mh-ma,tank_diff:tank(rh)-tank(ra),
    pace_dev:pace-L.pace,eff_total_gap:tl==null?0:pace*((rh.o+ra.d)/2+(ra.o+rh.d)/2)/100-tl,b2b_count:sh.b2b+sa.b2b,
    luck3_sum:fh.luckOff+fa.luckOff,ou10_sum:fh.ou+fa.ou,ftr_sum_z:(rh.ftr+ra.ftr-2*L.ftr)/0.04,alt_game:alt,missing_sum:mh+ma,tank_sum:tank(rh)+tank(ra),
    postseason:g.season_type==='postseason'?1:0,neutral:g.neutral?1:0,early_season:Math.min(rh.n,ra.n)<10?1:0,games_home:rh.n,games_away:ra.n};
   for(const k of FEATURES)f[k]=Math.round(f[k]*1e4)/1e4;
   out.push(f)}
  // 2) only now add this tip-off's results to the history
  for(const g of batch){if(!g.completed||!byGame.has(g.game_id))continue;
   for(const r of byGame.get(g.game_id)){if(!C.ok(r.pts)||!C.ok(r.fga)||!C.ok(r.opp_fga))continue;const e=entry(r);
    if(!hist.has(r.team))hist.set(r.team,[]);hist.get(r.team).push(e);
    const L=league.get(r.season)||{pts:0,poss:0,tpm:0,tpa:0,fta:0,fga:0,n:0};L.pts+=e.pts;L.poss+=e.poss;L.tpm+=e.tpm;L.tpa+=e.tpa;L.fta+=e.fta;L.fga+=e.fga;L.n++;league.set(r.season,L);
    const mp=new Map();for(const p of plByGame.get(g.game_id+'|'+r.team_id)||[])mp.set(String(p.player_id),p.min||0);
    const k=String(r.team_id);if(!mins.has(k))mins.set(k,[]);mins.get(k).push(mp)}}}
 return out}

function load(dir=C.DATA){const d=path.join(dir,'clean/nba');
 return{games:C.readGames(path.join(d,'games.csv')),teams:readRows(path.join(d,'team_games.csv')),players:readRows(path.join(d,'player_games.csv'))}}
function toCsv(rows){return COLS.join(',')+'\n'+rows.map(r=>COLS.map(k=>r[k]==null?'':r[k]).join(',')).join('\n')+'\n'}

if(require.main===module){const t0=Date.now(),{games,teams,players}=load(),f=buildFeatures(games,teams,players);
 const out=path.join(C.DATA,'features/nba.csv');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,toCsv(f));
 console.log(`NBA features: ${f.length} games, ${FEATURES.length} features -> ${out} (${((Date.now()-t0)/1000).toFixed(0)}s)`)}
module.exports={buildFeatures,load,SPREAD,TOTAL,CONTEXT,FEATURES,NEAR_PREGAME,COLS,poss};
