// Live Picks "Mod picks" view (js/pages/picks-mod.js): mod-only, Quarter Pace at breaks, listed pregame Mod bets.
const assert=require('assert');
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)}};
global.GL={today:()=>'2026-12-16',shiftDay:(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),fetchDay:()=>new Promise(()=>{}),name:t=>t.abbr,status:()=>'Halftime',
 amP:v=>{const x=+v;return !isFinite(x)||!x?NaN:x<0?-x/(-x+100):100/(x+100)}};
global.QuarterPace=require('../js/core/quarter-pace.js');
global.ModRecommendedBets=require('../wesley-tests/mod-recommended-bets/model.js');
const {MODP}=require('../js/pages/picks-mod.js');
const S={fee:.02,maxP:.8};

// not mod (no Premium) -> hidden
assert.strictEqual(MODP.isMod(),false);
global.Premium={premiumTier:()=>'mod'};global.StrengthOfTeamsModel=require('../wesley-tests/strength-of-teams/model.js');
const top=['OKC','HOU','DEN','BOS','MIA','MEM','LAL','MIN'],bot=['WSH','MIL','UTAH','BKN','CHA','NO','SAC','TOR'],mid=['NY','CLE','DET','ORL','IND','GS','PHX','DAL','SA','CHI','LAC','ATL','PHI','POR'];
const rows=[...top,...mid,...bot].map((a,i)=>({abbr:a,pct:1-i/40,gp:26}));MODP.setRanks(rows);
const G=(id,a,h)=>({id,st:'pre',t:'2026-12-17T01:00Z',a:{abbr:a},h:{abbr:h},o:{tot:220}});
const games=[G('1','MIA','MEM'),G('2','LAL','MIN'),G('3','WSH','BOS'),G('4','MIL','HOU'),G('5','NY','CLE')];
for(const g of games){const s=MODP.sotGame(g);console.log(g.a.abbr+'@'+g.h.abbr,s.combo,s.priced&&s.priced.side)}
const h=MODP.render([],{nba:games},{bank:1000,kelly:.25,fee:.02,maxP:.8});console.log((h.match(/class="lpm-game">[^<]+/g)||[]).join(' | '));
