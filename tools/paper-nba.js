#!/usr/bin/env node
// NBA v1 paper tracking. Paper only: it never places or recommends a real bet.
// For every upcoming NBA game the recorder has priced (PregameOdds/, written by tools/record-picks.js), it logs the
// spread and the total ONCE, at the first line seen, with each frozen model's correction (and Claude's unfitted starting weights, "start") (model/nba/nba-v1-model.json,
// trained on 2016-17 to 2025-26 by model/backtesting/nba-v1.js). Each model "picks" a side only when its correction
// clears the backtest's threshold (1.5 points spread, 2.0 total). Every row is kept either way, so the report can
// also ask whether the line MOVES toward the model's correction (the closing-line test), which needs no bet at all.
//   cd ~/Documents/SportbettingAlgo
//   node model/ingest/espn-odds.js --sport nba --from 2026 && node model/build/nba.js && node model/features/nba.js
//   node tools/paper-nba.js              log upcoming games
//   node tools/paper-nba.js --report     record, ROI and closing-line value per model, plus the line-move slope
//   node tools/paper-nba.js --summary    writes model/reports/paper-nba.json (commit it to publish)
//   add --dry-run to print without writing
// Log: Logs/paper-nba-v1.jsonl. Limitation: who sits tonight isn't known before the box score, so the two
// "missing players" features are 0 for upcoming games.
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const C=require('../model/build/common.js'),F=require('../model/features/nba.js'),M=require('../model/backtesting/nba-v1.js'),Pregame=require('./pregame-lines.js');

function option(name,fallback){const i=process.argv.indexOf('--'+name);return i>=0&&process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:fallback}
const PREGAME_DIR=path.resolve(option('pregame-lines-dir',path.join(ROOT,'PregameOdds')));
const LOG=path.resolve(option('file',path.join(ROOT,'Logs','paper-nba-v1.jsonl')));
const MODEL=path.resolve(option('model',path.join(ROOT,'model','nba','nba-v1-model.json')));
const SUMMARY=path.resolve(option('summary-file',path.join(ROOT,'model','reports','paper-nba.json')));
// start = Claude's starting weights, unfitted: the NBA totals lead (opening-line CLV in 2023-26, passed the 2026-27 holdout barely)
const MODELS=['start','ridge','ridge_prior','mlp'];
const num=v=>{if(v==null||v==='')return null;const x=Number(String(v).replace('−','-'));return isFinite(x)?x:null};

// ESPN short names (as the recorder writes them) to the abbreviations the game table uses
const ABBR={hawks:'ATL',celtics:'BOS',nets:'BKN',hornets:'CHA',bulls:'CHI',cavaliers:'CLE',mavericks:'DAL',nuggets:'DEN',pistons:'DET',warriors:'GS',
 rockets:'HOU',pacers:'IND',clippers:'LAC',lakers:'LAL',grizzlies:'MEM',heat:'MIA',bucks:'MIL',timberwolves:'MIN',pelicans:'NO',knicks:'NY',
 thunder:'OKC',magic:'ORL','76ers':'PHI',sixers:'PHI',suns:'PHX',trailblazers:'POR',blazers:'POR',kings:'SAC',spurs:'SA',raptors:'TOR',jazz:'UTAH',wizards:'WSH'};
function abbr(name){const k=String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(ABBR[k])return ABBR[k];for(const n in ABBR)if(k.endsWith(n))return ABBR[n];return null}

function readLog(file=LOG){try{return fs.readFileSync(file,'utf8').split('\n').filter(Boolean).map(JSON.parse)}catch(e){if(e.code==='ENOENT')return[];throw e}}
const key=r=>r.gid+':'+r.market;

// corrections from the frozen models for one feature row
function corrections(model,x,spread,total){const nn=M.mlpRaw(model.mlp,x,spread,total),cap=v=>Math.max(-model.cap,Math.min(model.cap,v));
 const lin=w=>cap(Object.keys(w).reduce((a,k)=>a+w[k]*(x[k]||0),0));
 return{spread:{start:lin(M.PRIORS.spread),ridge:cap(M.ridgeRaw(model.ridge.spread,x)),ridge_prior:cap(M.ridgeRaw(model.ridge_prior.spread,x)),mlp:cap(nn.s)},
  total:{start:lin(M.PRIORS.total),ridge:cap(M.ridgeRaw(model.ridge.total,x)),ridge_prior:cap(M.ridgeRaw(model.ridge_prior.total,x)),mlp:cap(nn.t)}}}

// upcoming games the recorder priced, with features built from every finished game before them
function upcoming({now=Date.now(),data}={}){
 const byGid=new Map();for(const r of Pregame.readRows(PREGAME_DIR).filter(r=>r.sp==='nba')){if(!byGid.has(r.gid))byGid.set(r.gid,[]);byGid.get(r.gid).push(r)}
 const {games,teams,players}=data||F.load(),known=new Set(games.map(g=>g.game_id)),pending=[];
 for(const [gid,rows] of byGid){const first=rows.find(r=>Date.parse(r.t)<Date.parse(r.kickoff)&&num(r.sp_h)!=null&&num(r.tot)!=null);if(!first)continue;
  const id='nba:'+gid;if(known.has(id)&&games.find(g=>g.game_id===id).completed)continue; // already played before we saw it
  const h=abbr(first.home),a=abbr(first.away);if(!h||!a)continue;
  const kick=String(first.kickoff).slice(0,16).replace(/Z?$/,'Z'),m=Number(kick.slice(5,7)),y=Number(kick.slice(0,4));
  pending.push({row:first,game:C.finish({game_id:id+':paper',sport:'nba',season:m>=9?y:y-1,week:null,season_type:'regular',kickoff_utc:kick,home_team:h,away_team:a,home_id:h,away_id:a,neutral:false,
   spread_home:num(first.sp_h),total_line:num(first.tot),completed:false})})}
 if(!pending.length)return[];
 const feats=new Map(F.buildFeatures([...games.filter(g=>g.completed),...pending.map(p=>p.game)],teams,players).map(f=>[f.game_id,f]));
 return pending.map(p=>({...p,x:Object.fromEntries(F.FEATURES.map(k=>[k,Number(feats.get(p.game.game_id)[k])||0]))}))}

function logUpcoming({dry=false}={}){const model=JSON.parse(fs.readFileSync(MODEL,'utf8')),seen=new Set(readLog().map(key)),out=[];
 for(const p of upcoming()){const c=corrections(model,p.x,p.game.spread_home,p.game.total_line);
  for(const market of['spread','total']){const r={logged_utc:new Date().toISOString(),model_version:model.version,gid:p.row.gid,kickoff:p.game.kickoff_utc,home:p.game.home_team,away:p.game.away_team,market,
   line:market==='spread'?p.game.spread_home:p.game.total_line,price_home_over:num(market==='spread'?p.row.sp_ho:p.row.ov),price_away_under:num(market==='spread'?p.row.sp_ao:p.row.un),
   line_seen_utc:p.row.t,book:p.row.src,correction:{},pick:{}};
   for(const m of MODELS){const v=Math.round(c[market][m]*100)/100;r.correction[m]=v;
    r.pick[m]=Math.abs(v)>=model.thresholds[market]?(market==='spread'?(v>0?'home':'away'):(v>0?'over':'under')):null}
   r.features=p.x;if(seen.has(key(r)))continue;seen.add(key(r));out.push(r)}}
 if(!dry&&out.length){fs.mkdirSync(path.dirname(LOG),{recursive:true});fs.appendFileSync(LOG,out.map(r=>JSON.stringify(r)).join('\n')+'\n')}
 const picks=out.filter(r=>MODELS.some(m=>r.pick[m]));
 console.log(`NBA paper: ${out.length/2} new game${out.length===2?'':'s'} logged${dry?' (dry run, nothing written)':''}, ${picks.length} market${picks.length===1?'':'s'} with a model pick`);
 for(const r of picks)console.log(`  ${r.kickoff} ${r.away} @ ${r.home} ${r.market} ${r.line}: `+MODELS.filter(m=>r.pick[m]).map(m=>`${m} ${r.pick[m]} (${r.correction[m]>0?'+':''}${r.correction[m]})`).join(', '));
 return out}

// grade: result from the game table, closing line = the recorder's last line before tip-off
function payout(price){return price==null?100/110:price>0?price/100:100/-price}
function grade(){const games=new Map(C.readGames(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id.replace(/^nba:/,''),g]));
 const pre=new Map();for(const r of Pregame.readRows(PREGAME_DIR).filter(r=>r.sp==='nba'&&Date.parse(r.t)<Date.parse(r.kickoff)))pre.set(String(r.gid),r);
 return readLog().map(r=>{const g=games.get(String(r.gid)),last=pre.get(String(r.gid)),close=last?num(r.market==='spread'?last.sp_h:last.tot):null;
  const resid=g&&g.completed?(r.market==='spread'?g.margin_home+r.line:g.total_points-r.line):null;
  const res={};for(const m of MODELS){const side=r.pick[m];if(!side)continue;const s=side==='home'||side==='over'?1:-1;
   const price=s>0?r.price_home_over:r.price_away_under,units=resid==null?null:s*resid>0?payout(price):s*resid<0?-1:0;
   // CLV in points: how far the line moved our way between when we logged it and the close
   const clv=close==null?null:(r.market==='spread'?s*(r.line-close):s*(close-r.line));res[m]={side,units,clv}}
  return{...r,close,resid,move:close==null?null:close-r.line,res}})}

function stats(v){const n=v.length;if(!n)return{n:0};const m=v.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,n-1));return{n,mean:m,lo:m-1.96*sd/Math.sqrt(n),hi:m+1.96*sd/Math.sqrt(n)}}
function summarize(){const g=grade(),out={built_utc:new Date().toISOString(),games_logged:new Set(g.map(r=>r.gid)).size,markets:{}};
 for(const market of['spread','total']){const rows=g.filter(r=>r.market===market),o={rows:rows.length,models:{}};
  for(const m of MODELS){const p=rows.filter(r=>r.res[m]),done=p.filter(r=>r.res[m].units!=null),u=done.map(r=>r.res[m].units),clv=p.filter(r=>r.res[m].clv!=null).map(r=>r.res[m].clv);
   // the line-move test: does the line move toward the correction? (every logged row, pick or not)
   const mv=rows.filter(r=>r.move!=null),sgn=market==='spread'?-1:1, // a home-side correction (+) should see the home spread fall
    slope=mv.length>=10?M.slope(mv.map(r=>r.correction[m]),mv.map(r=>sgn*r.move)):null;
   o.models[m]={picks:p.length,settled:done.length,wins:done.filter(r=>r.res[m].units>0).length,losses:done.filter(r=>r.res[m].units<0).length,
    roi:u.length?u.reduce((a,b)=>a+b,0)/u.length:null,clv:stats(clv),clv_positive:clv.length?clv.filter(x=>x>0).length/clv.length:null,
    move_slope:slope?{b:slope.b,lo:slope.lo,hi:slope.hi,n:mv.length}:null}}
  out.markets[market]=o}
 return out}
function report(){const s=summarize(),f=(v,d=2)=>v==null||!isFinite(v)?'-':v.toFixed(d);
 console.log(`NBA v1 paper report: ${s.games_logged} games logged`);
 for(const market of['spread','total']){const o=s.markets[market];console.log(`\n${market} (${o.rows} rows)\n  model        picks  W-L     ROI      CLV pts (95% CI)          CLV>0   line-move slope (95% CI)`);
  for(const m of MODELS){const r=o.models[m];
   console.log(`  ${m.padEnd(12)} ${String(r.picks).padStart(5)}  ${(r.wins+'-'+r.losses).padEnd(7)} ${r.roi==null?'   -   ':((r.roi>=0?'+':'')+(100*r.roi).toFixed(1)+'%').padStart(7)}  ${r.clv.n?`${f(r.clv.mean)} (${f(r.clv.lo)} to ${f(r.clv.hi)}), n=${r.clv.n}`:'-'}`.padEnd(70)+`${r.clv_positive==null?'-':(100*r.clv_positive).toFixed(0)+'%'}`.padEnd(8)+`${r.move_slope?`${f(r.move_slope.b,3)} (${f(r.move_slope.lo,3)} to ${f(r.move_slope.hi,3)}), n=${r.move_slope.n}`:'needs 10+ closed games'}`)}}
 console.log('\nCLV > 0 means the line moved toward the pick after it was logged. A line-move slope above 0 whose interval excludes 0 means the market moves the way the model says, the strongest early sign of a real edge. Small samples prove nothing.')}

if(require.main===module){const a=process.argv;
 if(a.includes('--report'))report();
 else if(a.includes('--summary')){const s=summarize();fs.mkdirSync(path.dirname(SUMMARY),{recursive:true});fs.writeFileSync(SUMMARY,JSON.stringify(s,null,1));console.log('NBA paper summary -> '+SUMMARY)}
 else logUpcoming({dry:a.includes('--dry-run')})}
module.exports={abbr,corrections,upcoming,grade,summarize};
