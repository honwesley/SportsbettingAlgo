// Sports Algo: run the lab's model on a live game without the lab's page.
// Takes the live game state (LV.parse of ESPN's summary), the pregame and DraftKings live lines (American odds,
// as GL.parseOdds gives them) and your Model and Staking settings, builds the same inputs the lab reads from its
// boxes, and returns the model, every priced line and the recommendation. Pure: needs model.js and GL.amP only.
const SCAN=(()=>{
// your settings, saved by the lab in localStorage 'lll' (the boxes in Model and Staking, same units as there)
const GDEF={mom:'40',thresh:'3',bank:'1000',kelly:'0.25',fee:'2',maxp:'70'};
function settings(raw){const s=raw||{},g=Object.assign({},GDEF,s.g||{}),n=k=>num(g[k]);
 // the max price went from 80% to 75%, then 70% (Dec 2026): a setting still on an old default counts as 70
 const mp=!s.mx70&&['80','75'].includes(String(g.maxp).trim())?70:n('maxp');
 return{mom:(isFinite(n('mom'))?n('mom'):40)/100,thresh:(isFinite(n('thresh'))?n('thresh'):3)/100,fee:Math.max(0,isFinite(n('fee'))?n('fee'):2)/100,
  maxP:(mp>0&&mp<100?mp:70)/100,bank:isFinite(n('bank'))?n('bank'):1000,kelly:isFinite(n('kelly'))?n('kelly'):.25,mode:s.mode==='yn'?'yn':'book',fmt:s.fmt||'prob'}}
// a price: American odds text (DraftKings via ESPN) or already a probability (Kalshi)
const P=v=>{if(typeof v==='number'&&v>0&&v<1)return v;const p=GL.amP(v);return isFinite(p)?p:NaN};
// the lab's inputs for one game. r = LV.parse result, pre / live = {mlH, mlA, spH, spHo, spAo, tot, ov, un}
function inputs(sp,r,pre,live,S){const c=SPORTS[sp];pre=pre||{};live=live||{};
 // a fight: round, time left in it, scheduled rounds; no scorecard (that's yours to enter in the lab)
 if(sp==='mma'){const R=r.rounds===5?5:3,per=r.final?R+1:Math.min(Math.max(1,r.period||1),R);
  return{rounds:R,hs:0,as:0,period:per,clock:r.between||r.final?0:parseClock(r.clock),poss:0,preTot:num(pre.tot),preMLh:P(pre.mlH),preMLa:P(pre.mlA),
   mlH:P(live.mlH),mlA:P(live.mlA),totLine:num(live.tot),ov:P(live.ov),un:P(live.un),dsY:P(live.dsY),dsN:P(live.dsN),spLine:NaN,
   mom:S.mom,thresh:S.thresh,fee:S.fee,maxP:S.maxP,bank:S.bank,kelly:S.kelly,sdM:1,sdT:1}}
 const ht=!!r.half&&c.per%2===0,period=ht?c.per/2:Math.min(Math.max(1,r.period||1),c.per+1);
 const clock=ht||r.final||r.endPer?0:parseClock(r.clock);
 let poss=0,ytg=75,down=NaN,dist=NaN,pp=2;
 if(!ht&&c.poss!=='bb'&&r.poss!=null){poss=+r.poss||0;
  if(c.poss==='fb'&&poss){if(r.ytg!=null&&isFinite(+r.ytg))ytg=Math.min(99,Math.max(1,+r.ytg));const dd=parseDD(r.dd);if(dd){down=dd.down;dist=dd.dist}}
  if(c.poss==='hk'&&poss&&r.pp&&isFinite(r.pp.left))pp=Math.min(5,Math.max(0,r.pp.left))}
 const sh=num(live.spH);
 return{hs:+r.hs||0,as:+r.as||0,period,clock,poss,ytg,pp,down,dist,runH:0,runA:0,runMin:0,
  preSp:num(pre.spH),preTot:num(pre.tot),preMLh:P(pre.mlH),preMLa:P(pre.mlA),
  mlH:P(live.mlH),mlA:P(live.mlA),spLine:sh,spH:P(live.spHo),spA:P(live.spAo),totLine:num(live.tot),ov:P(live.ov),un:P(live.un),
  mom:S.mom,thresh:S.thresh,fee:S.fee,maxP:S.maxP,bank:S.bank,kelly:S.kelly,sdM:c.sdM,sdT:c.sdT,blow:true}}
// everything the page shows for one game: priced lines, the suggested ones (best power first), and why if none
function run(sp,r,pre,live,S,names){const c=SPORTS[sp],I=inputs(sp,r,pre,live,S),m=model(I,c);
 const Pr=price(I,m,names,{fee:I.fee,yn:S.mode==='yn',mlTeam:'h',spTeam:'h'}),Rc=recommend(Pr,I);
 const stake=x=>Math.round(Math.max(0,I.bank*(x.kelly||0)*I.kelly)*100)/100;
 const lines=Pr.sides.filter(x=>isFinite(x.listed)).map(x=>Object.assign(x,{stake:stake(x),pick:Rc.best===x||Rc.others.includes(x)}));
 const picks=[Rc.best,...Rc.others].filter(Boolean);
 return{I,m,lines,picks,near:Rc.near,capped:Rc.capped,cap:Rc.cap,priced:lines.length}}
return{settings,inputs,run,GDEF}})();
if(typeof module!=='undefined')module.exports={SCAN};
