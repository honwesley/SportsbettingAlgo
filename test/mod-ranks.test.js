// Live Picks "Mod picks" view (js/pages/picks-mod.js): mod-only, Quarter Pace at breaks, listed pregame Mod bets.
const assert=require('assert');
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)}};
const MPS=require('../tools/mod-paper.js');
global.GL={strikeOf:MPS.strikeOf,totTxt:(x,d=1,l)=>{const v=MPS.strikeOf(x,null,l);return Array.isArray(v)&&v.length?v.map(y=>y.toFixed(d)).join('/'):'—'},today:()=>'2026-12-16',shiftDay:(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),fetchDay:()=>new Promise(()=>{}),name:t=>t.abbr,status:()=>'Halftime',
 amP:v=>{const x=+v;return !isFinite(x)||!x?NaN:x<0?-x/(-x+100):100/(x+100)}};
global.QuarterPace=require('../js/core/quarter-pace.js');
global.ModRecommendedBets=require('../wesley-tests/mod-recommended-bets/model.js');
const {MODP}=require('../js/pages/picks-mod.js');
const S={fee:.02,maxP:.8};

// not mod (no Premium) -> hidden
assert.strictEqual(MODP.isMod(),false);
// Standings that fail once must not leave Mod picks without its auto cards (the "where is the Bucks game" bug)
global.Premium={premiumTier:()=>'mod'};global.StrengthOfTeamsModel=require('../wesley-tests/strength-of-teams/model.js');
const top=['SA','LAL','MIN','HOU','BOS','MIA','PHI','MEM'],bot=['MIL','CHA','WSH','BKN','CLE','TOR','CHI','IND'],mid=['NY','DET','ORL','GS','PHX','DAL','LAC','ATL','POR','DEN','OKC','SAC','NO','UTAH'];
const rows=[...top,...mid,...bot].map((a,i)=>({abbr:a,pct:1-i/40,gp:26}));
let calls=0;GL.standingsFull=()=>++calls===1?Promise.reject(new Error('net')):Promise.resolve([{rows}]);
const T=global.setTimeout;global.setTimeout=(f,ms)=>T(f,ms>1000?5:ms); // run the 20 s retry right away
const G=(id,a,h)=>({id,st:'pre',t:'2026-12-17T01:30Z',a:{abbr:a},h:{abbr:h},o:{tot:228.5}});
const games={nba:[G('1','MIA','MEM'),G('2','LAL','MIN'),G('3','WSH','BOS'),G('4','MIL','HOU')]};
let n=0;MODP.bind({addEventListener(){}},()=>{n++;MODP.render([],games,S)}); // like Live Picks: a redraw renders again
const h0=MODP.render([],games,S);assert.ok(/Loading NBA standings/.test(h0)&&!/<b class="lpm-game">MIL @ HOU/.test(h0)&&/<td class="gm"><b>MIL[^@]*@ HOU/.test(h0),'no ranks yet: says so (the board still lists the game)');
T(()=>{const h1=MODP.render([],games,S);assert.ok(calls>=2&&n>=1,'retried and redrew');
 assert.ok(/<b class="lpm-game">MIL @ HOU<\/b>/.test(h1),'Bucks game is back');assert.strictEqual((h1.match(/<b class="lpm-game">(WAS|WSH) @ BOS/g)||[]).length,1);
 assert.ok(!/Loading NBA standings/.test(h1));console.log('mod ranks retry ok');
 // ESPN's real entry shape (stats by name/type, record under type 'total'): parsed straight, and rows with no win % fall back to the record
 const st=(n,t,v)=>({name:n,type:t,value:v,displayValue:String(v)}),ent=(ab,w,l)=>({team:{abbreviation:ab},stats:[st('losses','losses',l),st('winPercent','winpercent',w/(w+l)),st('wins','wins',w),{name:'overall',type:'total',summary:w+'-'+l,displayValue:w+'-'+l}]});
 const P=MODP.parseStandings({children:[{standings:{entries:[ent('MIL',5,22),ent('HOU',19,7)]}}]});
 assert.deepStrictEqual(P.map(r=>[r.abbr,+r.pct.toFixed(3),r.gp]),[['MIL',.185,27],['HOU',.731,26]]);
 const M=MODP.tierMap(Array.from({length:30},(_,i)=>({abbr:'T'+i,rec:(25-i%25)+'-'+(i%25+1)})));assert.strictEqual(M.size,30,'win % from W-L when pct is missing');
 console.log('mod standings parse ok');
 // comp teams carry the yellow C (top 4 in conference); WAS on Muse's list matches WSH
 global.COMP=require('../js/shared/comp.js').COMP;COMP._set('nba',new Map([['MIA',{comp:true}],['MEM',{comp:false}],['WSH',{comp:true}]]));
 const h2=MODP.render([],games,S);assert.ok(/<b class="lpm-game">MIA<em class="c2c"[^>]*>C<\/em> @ MEM<\/b>/.test(h2),'C after MIA only');
 assert.strictEqual(COMP.game('nba','WAS @ BOS'),'WAS<em class="c2c" title="Comp: ranked or top 4 in its conference">C</em> @ BOS');
 assert.ok(COMP.c('cbb',{rank:5}).includes('>C<'),'ranked college team');console.log('comp marks ok')},60);
