(function(root){
'use strict';
// Mod Recommended Bets: Wesley-only paper list. Separate from Gold recommended bets / power score.
// A bet is listed only if it comes from a Mod strategy: Strength of Teams (pregame),
// Unidirectional Total H-NBA-115 (pregame), or Quarter Pace (live).
// Gold fees in 40-60c range are about +2c/contract, so effective price = quoted + 2.
// Strength true% from last-15-years closing totals (data only 2016-2026, 11 seasons;
// 2026 partial in reality): top-top Under 53.5% n=1084, bottom-home-top Over 55.1% n=799,
// top-home-bottom weak Over 52.2% n=732. Breakeven=true%-2, paper take=breakeven-2. Paper/discovery.
function verdict(bet){
  var q=Number(bet.quoted), take=Number(bet.takeMax), be=Number(bet.breakevenMax);
  if(!isFinite(q)) return {label:'ENTER PRICE',cls:'flat',edge:null};
  if(q<=take) return {label:'PAPER TAKE',cls:'good',edge:be-q};
  if(q<=be) return {label:'WATCH',cls:'flat',edge:be-q};
  return {label:'PASS',cls:'bad',edge:be-q};
}
var LISTED_BETS=[
 {id:'2026-12-16-mia-mem-under',date:'2026-12-16',game:'MIA @ MEM',bet:'Under',strategy:'Strength of Teams',classification:'Pregame strategy',reason:'Top vs top Under',truePct:53.5,takeMax:49.5,breakevenMax:51.5,quoted:''},
 {id:'2026-12-16-lal-min-under',date:'2026-12-16',game:'LAL @ MIN',bet:'Under',strategy:'Strength of Teams',classification:'Pregame strategy',reason:'Top vs top Under',truePct:53.5,takeMax:49.5,breakevenMax:51.5,quoted:''},
 {id:'2026-12-16-was-bos-over',date:'2026-12-16',game:'WAS @ BOS',bet:'Over',strategy:'Strength of Teams',classification:'Pregame strategy',reason:'Weak top-home Over lean',truePct:52.2,takeMax:48.2,breakevenMax:50.2,quoted:''}
];
var api={verdict:verdict,LISTED_BETS:LISTED_BETS};
root.ModRecommendedBets=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
