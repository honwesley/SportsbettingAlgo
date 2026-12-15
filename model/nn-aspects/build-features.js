#!/usr/bin/env node
// Build per-aspect NN features CSV (H-NBA-NN). Run from repo root:
//   node model/nn-aspects/build-features.js
//   node model/nn-aspects/fit-aspects.js model/nn-aspects/features.csv
// Target = total_points - total_open (correction opening total needed).
// Only completed games with a same-book opening total (Betfair excluded,
// same filters as h-nba-features.js). Pregame features only.
// Sources: data/features/nba.csv, data/clean/nba/games.csv,
// data/clean/nba/open_lines.csv. Blank = not available, never faked:
// pace_home/pace_away, off_rtg_diff, def_rtg_diff, lead, frac_remaining,
// live_pace_dev, foul_diff (live_state is live-only), line_move_early
// (would leak close), star_out, playoff_seed_dist, travel_miles,
// fg_pct_dev, ft_pct_dev, arena_id_enc.
// Proxies documented: ftr_diff:=ftr_sum_z, road_trip_len:=road_trip_away,
// altitude_b2b:=alt_b2b, home_court:=neutral?0:1.
// Computed pregame from prior games same season: win_pct_diff,
// record_diff_bucket, upset_rate_hist (expanding, prior games only),
// win_streak/lose_streak (home minus away current streak, signed).
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../build/common.js');
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'aspects.json'),'utf8'));
const cols=[...new Set(Object.values(cfg.aspects).flat())];
const games=new Map(C.readGames(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map();
for(const o of C.readCsv(path.join(C.DATA,'clean/nba/open_lines.csv'))){
  if(/betfair/i.test(o.book))continue;
  const to=C.num(o.total_open),tc=C.num(o.total_close),so=C.num(o.spread_open);
  if(![to,tc].every(C.ok)||Math.abs(to-tc)>10||to<150)continue;
  opens.set(o.game_id,{total:to,spread:so});}
const feats=new Map(C.readCsv(path.join(C.DATA,'features/nba.csv')).map(r=>[r.game_id,r]));
const sorted=[...games.values()].filter(g=>g.completed&&opens.has(g.game_id)&&feats.has(g.game_id))
  .sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const rec={},streak={};let priorGames=0,priorUpsets=0;
const rows=[],blank={};cols.forEach(c=>blank[c]=0);
for(const g of sorted){
  const f=feats.get(g.game_id),open=opens.get(g.game_id),n=k=>C.num(f[k]);
  const pct=t=>{const r=rec[g.season+':'+t];return r&&r.g>=5?r.w/r.g:null};
  const hp=pct(g.home_id),ap=pct(g.away_id);
  const v={
    pace_dev:n('pace_dev'),ou10_sum:n('ou10_sum'),
    eff_total_gap:C.ok(n('eff_total_gap'))&&C.ok(g.total_line)?n('eff_total_gap')+g.total_line-open.total:null,
    ftr_diff:n('ftr_sum_z'),
    open_total:open.total,open_spread:open.spread,
    missing_sum:n('missing_sum'),missing_diff:n('missing_diff'),
    tank_sum:n('tank_sum'),
    win_streak:(streak[g.season+':'+g.home_id]>0?streak[g.season+':'+g.home_id]:0)-(streak[g.season+':'+g.away_id]>0?streak[g.season+':'+g.away_id]:0),
    lose_streak:(streak[g.season+':'+g.home_id]<0?-streak[g.season+':'+g.home_id]:0)-(streak[g.season+':'+g.away_id]<0?-streak[g.season+':'+g.away_id]:0),
    win_pct_diff:hp!=null&&ap!=null?hp-ap:null,
    record_diff_bucket:hp!=null&&ap!=null?Math.abs(hp-ap):null,
    upset_rate_hist:priorGames>=50?priorUpsets/priorGames:null,
    b2b_count:n('b2b_count'),rest_diff:n('rest_diff'),road_trip_len:n('road_trip_away'),
    luck3_sum:n('luck3_sum'),altitude_b2b:n('alt_b2b'),home_court:g.neutral?0:1};
  const row={season:g.season,target:g.total_points-open.total};
  for(const c of cols){row[c]=C.ok(v[c])?v[c]:'';if(row[c]==='')blank[c]++}
  rows.push(row);
  // update history AFTER emitting row (pregame only)
  if(hp!=null&&ap!=null&&hp!==ap){priorGames++;
    if((g.margin_home>0)!==(hp>ap))priorUpsets++;}
  for(const[t,won]of[[g.home_id,g.margin_home>0],[g.away_id,g.margin_home<0]]){
    const k=g.season+':'+t,r=rec[k]=rec[k]||{g:0,w:0};r.g++;if(won)r.w++;
    streak[k]=won?(streak[k]>0?streak[k]+1:1):(streak[k]<0?streak[k]-1:-1);}}
const head=['season','target',...cols];
const out=path.join(__dirname,'features.csv');
fs.writeFileSync(out,head.join(',')+'\n'+rows.map(r=>head.map(k=>r[k]).join(',')).join('\n')+'\n');
console.log(`wrote ${out}: ${rows.length} rows, seasons ${rows[0].season}-${rows[rows.length-1].season}`);
console.log('target = total_points - total_open');
console.log('blank counts:',JSON.stringify(blank));
