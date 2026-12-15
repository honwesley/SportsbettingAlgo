'use strict';
/* Robinhood event-contract fees.
   Commission = min(ceil_to_cent(k * p * (1-p) * c), $0.01 * c),
   k=0.10 non-Gold, 0.05 Gold. Cap: maximum commission $0.01/contract.
   Exchange fee $0.01/contract/side by default. NFA is NOT an event-contract
   fee (futures only) and defaults OFF; pass nfa:true only to model futures.
   Sources: robinhood.com/us/en/support/articles/event-contracts-overview/
   and cdn.robinhood.com/assets/robinhood/legal/RHD_Fee_Schedule.pdf */
(function(root){
function ceilCent(x){ if(!(x>0)) return 0; return Math.ceil(x*100-1e-9)/100; }
function calc(o){
  o=o||{};
  var p=Math.min(1,Math.max(0,+o.p||0));
  var c=Math.max(0,Math.round(+o.c||0));
  var k=o.k!=null?+o.k:(o.gold?0.05:0.10);
  var sides=Math.max(1,Math.round(+o.sides||1));
  var exRate=o.exchange===false?0:(o.exchangeRate!=null?+o.exchangeRate:0.01);
  var nfaRate=o.nfa===true?(o.nfaRate!=null?+o.nfaRate:0.02):0; // NFA: futures only, off for event contracts
  var commissionRaw=k*p*(1-p)*c;
  var commissionCap=0.01*c;
  var commission=Math.min(ceilCent(commissionRaw),commissionCap);
  var exchange=exRate*c*sides;
  var nfa=nfaRate*c*sides;
  var total=commission+exchange+nfa;
  var perContract=c?total/c:0;
  var effectivePrice=p+perContract; // breakeven win prob, $1 payout
  return {p:p,c:c,k:k,sides:sides,commissionRaw:commissionRaw,commissionCap:commissionCap,capped:ceilCent(commissionRaw)>commissionCap,commission:commission,
    exchange:exchange,nfa:nfa,total:total,perContract:perContract,
    effectivePrice:effectivePrice,breakeven:effectivePrice,
    contractCost:p*c,allInCost:p*c+total,profitIfWin:c-(p*c+total),lossIfLose:-(p*c+total)};
}
function curve(o,steps){ steps=steps||100; var pts=[]; for(var i=0;i<=steps;i++){var p=i/steps;var r=calc(Object.assign({},o,{p:p}));pts.push({p:p,total:r.total,commission:r.commission});} return pts; }
var api={calc:calc,curve:curve,ceilCent:ceilCent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.RHFees=api;
})(typeof window!=='undefined'?window:globalThis);
