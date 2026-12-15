// In-Range (middle) — bet Over (listed-X) AND Under (listed+X), equal contracts.
// Both legs win inside ±X; exactly one wins outside. Per contract pair:
// expected payout = 2*P(inside)+1*P(outside)=1+P(inside).
// Fair inside prob: empirical closing totals 2016+, n=13,221 (Straddle ANALYSIS).
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;root.InRange=api})(typeof self!=='undefined'?self:this,function(){
'use strict';const NAME='In-Range',SD=18.05,MEAN=0.42;
const WITHIN=[[0,0.007],[1,0.052],[2,0.097],[3,0.140],[5,0.227],[10,0.432],[18,0.694],[36,0.956]];
const erf=z=>{const s=z<0?-1:1;z=Math.abs(z);const t=1/(1+0.3275911*z);return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-z*z))};
const normCdf=z=>0.5*(1+erf(z/Math.SQRT2));
const withinNormal=x=>normCdf((x-MEAN)/SD)-normCdf((-x-MEAN)/SD);
function withinProb(x){x=Math.max(0,+x||0);if(x>=36){const w=Math.min(1,(x-36)/24);return Math.min(0.999,(1-w)*0.956+w*Math.max(0.956,withinNormal(x)))}
 for(let i=1;i<WITHIN.length;i++)if(x<=WITHIN[i][0]){const[x0,y0]=WITHIN[i-1],[x1,y1]=WITHIN[i];return y0+(y1-y0)*(x-x0)/(x1-x0)}return 0.956}
const outsideProb=x=>1-withinProb(x);
const fairCombined=x=>1+withinProb(x); // breakeven quoted combined per pair, pre-fee
function legProbs(x){ // P(Over listed-X), P(Under listed+X), Normal split rescaled to empirical inside
 const w=withinProb(x),oN=1-normCdf((-x-MEAN)/SD),uN=normCdf((x-MEAN)/SD);
 // scale so o+u = 1+w exactly
 const s=(1+w)/(oN+uN||1);return{over:oN*s,under:uN*s,within:w,outside:1-w}}
const americanToProb=a=>a==null||a===0?null:(a<0?-a/(-a+100):100/(a+100));
function toProb(v,mode){if(v==null||v===''||isNaN(+v))return null;if(mode==='am')return americanToProb(+v);const p=+v>1?+v/100:+v;return p>0&&p<1?p:null}
function evaluate(o){o=o||{};const x=Math.max(0,Math.round(+o.x||0)),stake=Math.max(0,+o.stake||0);
 const pOver=toProb(o.overPrice,o.priceMode),pUnder=toProb(o.underPrice,o.priceMode),s=legProbs(x);
 const r={name:NAME,x,listedTotal:+o.listedTotal||null,overLine:o.listedTotal?+o.listedTotal-x:null,underLine:o.listedTotal?+o.listedTotal+x:null,
 withinProb:s.within,insideProb:s.within,outsideProb:s.outside,overProb:s.over,underProb:s.under,
 fairCombined:1+s.within,fairCombinedPct:(1+s.within)*100,fairOverPct:s.over*100,fairUnderPct:s.under*100,pOver,pUnder,stake,verdict:'PASS',reasons:[]};
 if(pOver==null||pUnder==null){r.reasons.push('Enter both alternate prices.');return r}
 r.combinedPrice=pOver+pUnder;r.edge=r.fairCombined-r.combinedPrice;
 r.contracts=stake/r.combinedPrice; // equal contracts per leg
 r.grossPayout=r.contracts; // one leg always pays; inside pays 2x this
 r.expectedPayout=r.contracts*r.fairCombined;r.ev=r.expectedPayout-stake;r.evPerDollar=r.fairCombined/r.combinedPrice-1;
 r.profitIfInside=2*r.contracts-stake;r.profitIfOutside=r.contracts-stake;
 r.stakeOver=r.contracts*pOver;r.stakeUnder=r.contracts*pUnder;
 r.legEvOver=s.over/pOver-1;r.legEvUnder=s.under/pUnder-1;
 r.kelly=Math.max(0,r.edge);r.quarterKelly=r.kelly/4; // approx, capped in UI display
 r.score=0.9*s.within+0.1*Math.max(0,Math.min(1,0.5+r.edge*5));
 if(r.edge>=0.02)r.verdict='TAKE';else if(r.edge>0)r.verdict='WATCH';
 r.reasons.push('Paper forward test only; both win inside, one wins outside.');
 return r}
return{NAME,SD,MEAN,WITHIN,withinProb,outsideProb,fairCombined,legProbs,americanToProb,toProb,evaluate}});
