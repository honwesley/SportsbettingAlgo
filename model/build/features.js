// Sports Algo model: pregame features built ONLY from games that finished before kickoff. This is the first
// leakage guard: every feature for a game comes from rows whose kickoff is strictly earlier, games at the same
// kickoff never see each other, and result columns of the game itself are never read. test/leakage.test.js
// proves it by changing every later result and checking that no earlier feature moves.
const C=require('./common.js');
// a table as it looked at time t: games at or after t lose their results
function asOf(rows,t){return rows.map(r=>r.kickoff_utc<t?r:Object.assign(C.pregame(r),{completed:false}))}
// per game: each team's record so far this season and over its last n games (margin, points for/against, games)
function priorForm(rows,{n=5}={}){const sorted=[...rows].sort((a,b)=>a.kickoff_utc.localeCompare(b.kickoff_utc)),hist=new Map(),out=new Map();
 const key=(r,side)=>r.sport+':'+r[side+'_team'];
 const sum=(gs)=>{if(!gs.length)return{g:0,margin:null,pf:null,pa:null};const m=a=>a.reduce((x,y)=>x+y,0)/a.length;return{g:gs.length,margin:m(gs.map(x=>x.pf-x.pa)),pf:m(gs.map(x=>x.pf)),pa:m(gs.map(x=>x.pa))}};
 for(let i=0;i<sorted.length;){let j=i;while(j<sorted.length&&sorted[j].kickoff_utc===sorted[i].kickoff_utc)j++;const grp=sorted.slice(i,j);
  // features for everyone at this kickoff, before any of their results are added
  for(const r of grp){const f={};for(const side of['home','away']){const h=(hist.get(key(r,side))||[]),season=h.filter(x=>x.season===r.season);
    const s=sum(season),l=sum(h.slice(-n));Object.assign(f,{[side+'_g']:s.g,[side+'_margin']:s.margin,[side+'_pf']:s.pf,[side+'_pa']:s.pa,[side+'_last_margin']:l.margin,[side+'_last_g']:l.g})}
   out.set(r.game_id,f)}
  for(const r of grp)if(r.completed&&C.ok(r.home_score)&&C.ok(r.away_score))for(const[side,pf,pa]of[['home',r.home_score,r.away_score],['away',r.away_score,r.home_score]]){
   const k=key(r,side);if(!hist.has(k))hist.set(k,[]);hist.get(k).push({season:r.season,pf,pa})}
  i=j}
 return out}
module.exports={asOf,priorForm};
