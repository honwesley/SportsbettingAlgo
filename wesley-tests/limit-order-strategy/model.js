(function(root){
'use strict';
// Limit Order Strategy: execution overlay, paper only.
// Edge = breakeven - price paid (fees included in breakeven).
function suggestedBid(takeMax){return Math.floor(Number(takeMax)-2);}
function plan(bet){
  var ask=Number(bet.quoted),take=Number(bet.takeMax),be=Number(bet.breakevenMax),bid=suggestedBid(take);
  var edgeBid=be-bid,edgeAsk=isFinite(ask)?be-ask:null,action,instruction;
  if(!isFinite(ask)){action='LIMIT BID '+bid+'c';instruction='Set limit bid '+bid+'c early. If no fill, recheck closing total before tipoff.';}
  else if(ask<=take){action='TAKE ASK';instruction='Ask qualifies. Optional limit bid '+bid+'c for a better fill; log actual fill only.';}
  else if(ask<=be){action='LIMIT BID '+bid+'c';instruction='Ask is above paper take. Bid '+bid+'c only; recheck before tipoff.';}
  else{action='PASS';instruction='Need ask <= '+take+'c. Limit bid '+bid+'c only if line still qualifies.';}
  return {bid:bid,edgeBid:edgeBid,edgeAsk:edgeAsk,action:action,instruction:instruction};
}
function adjustedTruePct(baseTruePct,side,robinhoodLine,sportsbookTotal){
  var d=Number(robinhoodLine)-Number(sportsbookTotal);
  if(!isFinite(d)) return baseTruePct;
  return baseTruePct+(String(side).toLowerCase()==='under'?2.2*d:-2.2*d);
}
var api={suggestedBid:suggestedBid,plan:plan,adjustedTruePct:adjustedTruePct};
root.LimitOrderStrategy=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
