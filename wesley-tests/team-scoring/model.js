// Team Scoring model (browser + Node). Trained by historical.js, n=11,520.
// expTotal = (homePPG+awayPAPG)/2 + (awayPPG+homePAPG)/2; gap = expTotal-listed.
(function(g){
const W={gap:-0.04231,ppgSum:-0.04336,papgSum:0.01554,paceProxy:-0.01693,listed:0.00279,spread:-0.00177};
const INTERCEPT=9.8758,SD=18.01;
function cdf(z){return 0.5*(1+Math.tanh(z/Math.SQRT2*0.7978845608*(1+0.044715*z*z)));} // approx
function predict(o){
 const expHome=(o.homePPG+o.awayPAPG)/2,expAway=(o.awayPPG+o.homePAPG)/2;
 const expTotal=expHome+expAway,gap=expTotal-o.listed;
 const f={gap,ppgSum:o.homePPG+o.awayPPG,papgSum:o.homePAPG+o.awayPAPG,
  paceProxy:(o.homePPG+o.homePAPG+o.awayPPG+o.awayPAPG)/2,listed:o.listed,spread:o.spread||0};
 const diff=INTERCEPT+Object.keys(W).reduce((s,k)=>s+W[k]*f[k],0);
 return{expHome,expAway,expTotal,gap,modelDiff:diff,modelTotal:o.listed+diff,
  overProb:cdf(diff/SD)};
}
const api={predict,WEIGHTS:W,INTERCEPT,
 SUMMARY:{n:11520,corrGapDiff:-0.014,over:50.1,hasPossessions:false}};
if(typeof module!=='undefined')module.exports=api;g.TeamScoringModel=api;
})(typeof window!=='undefined'?window:globalThis);
