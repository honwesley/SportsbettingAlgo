// Sports Algo: Mod signals for alerts (Wesley 2026-12-16). Alerts go out only for the Mod models that are ready to use:
//   Strength of Teams: every game today in a priced tier combo (js/pages/picks-mod.js MODP.sotGame, the same rule as
//     the Mod picks page), plus Muse's listed bets (wesley-tests/mod-recommended-bets/model.js)
//   Line Move: every game in line-move-picks.json with bet:true
// Quarter Pace sends nothing (still a developing model). Each signal goes out once (keys kept in Logs/mod/alerts-sent.json).
// The recorder has no Robinhood prices, so a signal gives the price caps; Take / Limit is decided on the Mod picks page.
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
function load(){if(typeof StrengthOfTeamsModel==='undefined')global.StrengthOfTeamsModel=require(path.join(ROOT,'wesley-tests/strength-of-teams/model.js'));
 if(typeof ModRecommendedBets==='undefined')global.ModRecommendedBets=require(path.join(ROOT,'wesley-tests/mod-recommended-bets/model.js'));
 return require(path.join(ROOT,'js/pages/picks-mod.js')).MODP}
const ptTime=t=>{try{return new Date(t).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'})}catch(e){return''}};
const ptDay=t=>{try{return new Date(t).toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'})}catch(e){return String(t).slice(0,10)}};
const f1=v=>isFinite(+v)?(+v).toFixed(1):'—';
// what a signal bets, for the Mod paper log (tools/mod-paper.js): game id, side, total, model win chance (NaN: none), tip
// the win chance a pick is staked on: real-line tests only (Wesley 2026-12-17). Strength of Teams: its walk-forward 53.1% vs
// the close (a combo's own rate only when lower: the combo rates aren't held out); Line Move 53.5% (walk-forward, predicted
// 1.5+, held at the opener); Combined Net 52.4% (walk-forward, lean 2+)
const REAL={sot:.531,lm:.535,cn:.524};
const pk=(gid,game,side,line,prob,tip)=>({gid:gid==null?null:String(gid),game:String(game||''),side:/^o/i.test(String(side))?'over':'under',line:isFinite(+line)&&line!==''&&line!=null?+line:null,prob:isFinite(+prob)?+prob:NaN,tip:tip||null});
// games: today's NBA scoreboard (parsed); rows: NBA standings rows {abbr,pct,gp}; lineMove: parsed line-move-picks.json
function signals({day,games,rows,lineMove,combinedNet}){const M=load(),out=[],seen=new Set();
 if(rows&&rows.length>=20)M.setRanks(rows);
 for(const g of(games||[]).filter(g=>g.st==='pre')){const s=rows&&rows.length>=20?M.sotGame(g):null;if(!s||!s.priced)continue;
  const p=s.priced,game=`${g.a.abbr} @ ${g.h.abbr}`;seen.add(M.gkey(g.a.abbr,g.h.abbr));
  out.push({key:`sot:${day}:${g.id}:${p.side}`,strategy:'Strength of Teams',pick:pk(g.id,game,p.side,s.line,Math.min(p.truePct/100,REAL.sot),g.t),title:`Mod pick · ${game} ${p.side} ${f1(s.line)}`,
   body:`Strength of Teams · ${p.label} (#${s.h.rank} home vs #${s.a.rank})\nTake ask ≤ ${f1(p.takeMax)}¢ · breakeven ${f1(p.breakevenMax)}¢ · true ${f1(p.truePct)}%\nTip ${ptTime(g.t)} PT · check the ask on Mod picks`})}
 for(const b of(ModRecommendedBets.LISTED_BETS||[]).filter(b=>String(b.date)===day)){if(seen.has(M.gkey(...String(b.game).split('@'))))continue;
  const lg=(games||[]).find(g=>M.gkey(g.a.abbr,g.h.abbr)===M.gkey(...String(b.game).split('@')));
  out.push({key:`listed:${b.id}`,strategy:b.strategy,pick:pk(lg&&lg.id,b.game,b.bet,b.line,Math.min(b.truePct/100,REAL.sot),lg&&lg.t),title:`Mod pick · ${b.game} ${b.bet}${isFinite(+b.line)?' '+f1(b.line):''}`,
   body:`${b.strategy} · ${b.reason}\nTake ask ≤ ${f1(b.takeMax)}¢ · breakeven ${f1(b.breakevenMax)}¢ · true ${f1(b.truePct)}%`})}
 for(const x of((lineMove&&lineMove.games)||[]).filter(x=>x.bet&&ptDay(x.kickoff)===day)){const dir=x.direction==='over'?'Over':'Under';
  out.push({key:`lm:${day}:${x.gid||x.game}:${dir}`,strategy:'Line Move',pick:pk(x.gid,x.game,dir,x.now_total,REAL.lm,x.kickoff),title:`Mod pick · ${x.game} ${dir} (Line Move)`,
   body:`Opener ${f1(x.open_total)} → now ${f1(x.now_total)} · predicted ${(+x.predicted_move>0?'+':'')}${(+x.predicted_move).toFixed(2)}\n${x.action||''}\nTip ${ptTime(x.kickoff)} PT`})}
 // Combined Net: a bet when |lean| (model total − line) reaches the file's threshold
 for(const x of((combinedNet&&combinedNet.games)||[]).filter(x=>x.bet&&ptDay(x.kickoff)===day)){const dir=(x.side||(+x.lean>=0?'over':'under'))==='over'?'Over':'Under';
  out.push({key:`cn:${day}:${x.gid||x.game}:${dir}`,strategy:'Combined Net',pick:pk(x.gid,x.game,dir,x.total,REAL.cn,x.kickoff),title:`Mod pick · ${x.game} ${dir} ${f1(x.total)} (Combined Net)`,
   body:`Model total ${f1(x.model_total)} · lean ${(+x.lean>0?'+':'')}${(+x.lean).toFixed(2)}\n${x.action||''}\nTip ${ptTime(x.kickoff)} PT`})}
 return out}
function readCombinedNet(){try{return JSON.parse(fs.readFileSync(path.join(ROOT,'combined-net-picks.json'),'utf8'))}catch(e){return null}}
function readLineMove(){try{return JSON.parse(fs.readFileSync(path.join(ROOT,'line-move-picks.json'),'utf8'))}catch(e){return null}}
// which signals are new since the last pass (and since a restart): Logs/mod/alerts-sent.json
function fresh(list,file){let sent={};try{sent=JSON.parse(fs.readFileSync(file,'utf8'))||{}}catch(e){}
 const now=Date.now(),keep={};for(const[k,t]of Object.entries(sent))if(now-t<4*864e5)keep[k]=t;
 const N=list.filter(x=>!keep[x.key]);return{list:N,mark:()=>{for(const x of N)keep[x.key]=now;fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(keep,null,1)+'\n')}}}
module.exports={REAL,signals,readLineMove,readCombinedNet,fresh,ptDay};
