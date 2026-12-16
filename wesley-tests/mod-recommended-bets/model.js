(function(root){
'use strict';
// Mod Recommended Bets: Wesley-only paper list. Separate from Gold recommended bets / power score.
// A bet is listed only if it comes from a Mod strategy: Strength of Teams (pregame),
// Unidirectional Total H-NBA-115 (pregame), or Quarter Pace (live).
// Gold fees in 40-60c range are about +2c/contract, so effective price = quoted + 2.
function verdict(bet){
  var q=Number(bet.quoted), take=Number(bet.takeMax), be=Number(bet.breakevenMax);
  if(!isFinite(q)) return {label:'ENTER PRICE',cls:'flat',edge:null};
  if(q<=take) return {label:'PAPER TAKE',cls:'good',edge:be-q};
  if(q<=be) return {label:'WATCH',cls:'flat',edge:be-q};
  return {label:'PASS',cls:'bad',edge:be-q};
}
var LISTED_BETS=[
 {id:'2026-12-16-mia-mem-under',date:'2026-12-16',game:'MIA @ MEM',bet:'Under',strategy:'Strength of Teams',classification:'Pregame strategy',reason:'Top vs top Under',truePct:52.0,takeMax:48,breakevenMax:50,quoted:''},
 {id:'2026-12-16-lal-min-under',date:'2026-12-16',game:'LAL @ MIN',bet:'Under',strategy:'Strength of Teams',classification:'Pregame strategy',reason:'Top vs top Under',truePct:52.0,takeMax:48,breakevenMax:50,quoted:''},
 {id:'2026-12-16-was-bos-over',date:'2026-12-16',game:'WAS @ BOS',bet:'Over',strategy:'Strength of Teams',classification:'Pregame strategy',reason:'Weak top-home Over lean',truePct:51.4,takeMax:47,breakevenMax:49.4,quoted:''}
];
var api={verdict:verdict,LISTED_BETS:LISTED_BETS};
root.ModRecommendedBets=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
