// Sports Algo phone site: live stats chips under each open bet on the Bets tab (js/phone/views.js).
// Pure: takes the bet, the live game entry from now.js ({sp,g,r,lo,out}) and the scoreboard game,
// returns short strings like "Q3 4:12", "Run 12–4 last 4 min", "Model 63% to win", "Live total 224.5".
// Everything comes from data the phone already loads every 20s; no extra requests. Tested in Node.
const LS=(()=>{
const fin=v=>typeof v==='number'&&isFinite(v);
const pct=p=>fin(p)?(p*100).toFixed(p>0.995||p<0.005?1:0)+'%':'';
const sgn=v=>fin(v)?(v>0?'+'+v:v<0?'−'+Math.abs(v):'PK'):'';
const ord=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][Math.min(n%10,4)]||'th');
// model chance the home team wins, from the final-margin map (same as js/phone/game.js; calW = D-021)
function winH(out){try{const m=out&&out.m,pm=m&&m.D&&m.D.pm;if(!pm)return NaN;let w=0;for(const[k,v]of pm)if(k>0)w+=v;
 w+=(pm.get(0)||0)/2;return typeof calW==='function'?calW(m,w):w}catch(e){return NaN}}
// the priced line that is this bet right now, if the live board still offers the same market and number
function myLine(b,out){const r=b&&b.rule;if(!r||!out||!Array.isArray(out.lines))return null;
 const key=r.m==='ml'?(r.p==='h'?'mlH':'mlA'):r.m==='sp'?(r.p==='h'?'spH':'spA'):r.m==='tot'?(r.p==='o'?'ov':'un'):null;
 if(!key)return null;const z=out.lines.find(x=>x.key===key);if(!z)return null;
 if(r.m==='sp'||r.m==='tot'){const I=out.I||{},cur=r.m==='tot'?+I.totLine:(r.p==='h'?+I.spLine:-+I.spLine);
  if(!fin(cur)||Math.abs(cur-+r.L)>1e-9)return null} // line moved: the model's chance is for a different number
 return z}
function chips(b,x,g){const out=[];if(!b||!x||!g||g.st!=='in')return out;
 const r=x.r||{},sp=b.sp||x.sp,A=(g.a&&g.a.abbr)||'Away',H=(g.h&&g.h.abbr)||'Home';
 // clock / period
 if(sp==='mlb'&&r.inning)out.push(`${r.top?'Top':'Bot'} ${ord(r.inning)} · ${r.outs||0} out${r.outs===1?'':'s'}${r.bases?` · ${[1,2,3].filter(i=>r.bases&(1<<(i-1))).map(ord).join(', ')}`:''}`);
 else if(r.half)out.push('Halftime');
 else if(r.detail)out.push(String(r.detail));
 else if(r.period)out.push(`${sp==='nhl'?'P':sp==='cbb'?'H':'Q'}${r.period}${r.clock?' '+r.clock:''}`);
 // football situation / hockey power play
 if((sp==='nfl'||sp==='cfb')&&r.poss){const dd=String(r.dd||'').split(',').map(s=>+s.trim());
  out.push(`${r.poss===1?H:A} ball${dd[0]>=1?` · ${ord(dd[0])} & ${dd[1]}`:''}${fin(r.ytg)?` · ${r.ytg} to goal`:''}`)}
 if(sp==='nhl'&&r.pp)out.push(`${r.pp.team===1?H:A} power play${r.ytg?' '+r.ytg:''}`);
 // recent run (points in the last few minutes, from LV.parse)
 if(r.run&&(r.run.a||r.run.h))out.push(`Run ${A} ${r.run.a}–${r.run.h} ${H} · last ${r.run.min} min`);
 // model win chance for the side you bet (moneyline/spread), else both sides
 const w=winH(x.out),rule=b.rule||{};
 if(fin(w)){if(rule.p==='h'||rule.p==='a')out.push(`Model ${pct(rule.p==='h'?w:1-w)} ${rule.p==='h'?H:A} wins`);
  else out.push(`Model ${A} ${pct(1-w)} · ${H} ${pct(w)}`)}
 // your bet's current model chance vs the live price, when the same line is still offered
 const z=myLine(b,x.out);
 if(z&&fin(z.mp))out.push(`Your bet now: model ${pct(z.mp)}${fin(z.listed)?` · live price ${pct(z.listed)}`:''}`);
 // live market
 const lv=x.lo&&x.lo.live;
 if(lv&&sp!=='mma'){const bits=[];if(fin(+lv.spH))bits.push(`${H} ${sgn(+lv.spH)}`);if(fin(+lv.tot))bits.push(`total ${lv.tot}`);
  if(bits.length)out.push('Live: '+bits.join(' · '))}
 return out}
// flags for a phone-logged bet: pregame only if the game hasn't started; a model pick only if it
// came from the model at the model's own line (a moved line is Wesley's number, not the model's)
function betFlags(g,moved){return{pre:!!g&&g.st==='pre',mdl:!moved}}
return{chips,winH,myLine,betFlags}})();
if(typeof module!=='undefined')module.exports={LS};
