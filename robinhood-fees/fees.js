'use strict';
/* Robinhood event-contract fees.
   Commission = ceil_to_cent(k * p * (1-p) * c), k=0.10 non-Gold, 0.05 Gold.
   Plus optional exchange + NFA per contract per side. Verify official schedule. */
(function(root){
function ceilCent(x){ if(!(x>0)) return 0; return Math.ceil(x*100-1e-9)/100; }
function calc(o){
  o=o||{};
  var p=Math.min(1,Math.max(0,+o.p||0));
  var c=Math.max(0,Math.round(+o.c||0));
  var k=o.k!=null?+o.k:(o.gold?0.05:0.10);
  var sides=Math.max(1,Math.round(+o.sides||1));
  var exRate=o.exchange===false?0:(o.exchangeRate!=null?+o.exchangeRate:0.01);
  var nfaRate=o.nfa===false?0:(o.nfaRate!=null?+o.nfaRate:0.02);
  var commissionRaw=k*p*(1-p)*c;
  var commission=ceilCent(commissionRaw);
  var exchange=exRate*c*sides;
  var nfa=nfaRate*c*sides;
  var total=commission+exchange+nfa;
  var perContract=c?total/c:0;
  var effectivePrice=p+perContract; // breakeven win prob, $1 payout
  return {p:p,c:c,k:k,sides:sides,commissionRaw:commissionRaw,commission:commission,
    exchange:exchange,nfa:nfa,total:total,perContract:perContract,
    effectivePrice:effectivePrice,breakeven:effectivePrice,
    contractCost:p*c,allInCost:p*c+total,profitIfWin:c-(p*c+total),lossIfLose:-(p*c+total)};
}
function curve(o,steps){ steps=steps||100; var pts=[]; for(var i=0;i<=steps;i++){var p=i/steps;var r=calc(Object.assign({},o,{p:p}));pts.push({p:p,total:r.total,commission:r.commission});} return pts; }
var api={calc:calc,curve:curve,ceilCent:ceilCent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.RHFees=api;
})(typeof window!=='undefined'?window:globalThis);
