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
 // baseball: the inning, top or bottom, outs and runners instead of a clock
 const bb=sp==='mlb'?{period:r.final?9:Math.max(r.state==='in'?1:0,r.inning||r.period||0),half:r.top===false?'bot':'top',outs:+r.outs||0,bases:+r.bases||0,final:!!r.final,clock:0}:null;
 return{...{hs:+r.hs||0,as:+r.as||0,period,clock,poss,ytg,pp,down,dist,runH:0,runA:0,runMin:0,
  preSp:num(pre.spH),preTot:num(pre.tot),preMLh:P(pre.mlH),preMLa:P(pre.mlA),
  mlH:P(live.mlH),mlA:P(live.mlA),spLine:sh,spH:P(live.spHo),spA:P(live.spAo),totLine:num(live.tot),ov:P(live.ov),un:P(live.un),
  mom:S.mom,thresh:S.thresh,fee:S.fee,maxP:S.maxP,bank:S.bank,kelly:S.kelly,sdM:c.sdM,sdT:c.sdT,blow:true},...(bb||{})}}
// everything the page shows for one game: priced lines, the suggested ones (best power first), and why if none
function run(sp,r,pre,live,S,names){const c=SPORTS[sp],I=inputs(sp,r,pre,live,S),m=model(I,c);
 const Pr=price(I,m,names,{fee:I.fee,yn:S.mode==='yn',mlTeam:'h',spTeam:'h'}),Rc=recommend(Pr,I);
 const stake=x=>Math.round(Math.max(0,I.bank*(x.kelly||0)*I.kelly)*100)/100;
 const lines=Pr.sides.filter(x=>isFinite(x.listed)).map(x=>Object.assign(x,{stake:stake(x),pick:Rc.best===x||Rc.others.includes(x)}));
 const picks=[Rc.best,...Rc.others].filter(Boolean);
 return{I,m,lines,picks,near:Rc.near,capped:Rc.capped,cap:Rc.cap,priced:lines.length}}
// ---------- guards against a stale feed ----------
// ESPN's score and DraftKings' live lines update on their own schedules, so for a few seconds one can lag the other
// and the model sees an edge that isn't there (Dec 2026: on 85 of 112 game lines with paper picks, both sides got
// picked at some point). A suggested line is only taken (paper pick, text) once it holds up:
//  · confirm: the same score and period on two updates at least 15 s apart (within 3 min), the line priced within 3¢
//    both times. Score corrections and one-off lags drop out.
//  · not in the last minute of the game: lines lag the clock there (most 0:00 picks were already decided).
//  · no edge over 25 points: that size almost always means a stale line or score, not a real price.
//  · no flip-flops: once a side of a line is taken, the other side isn't for 5 minutes.
// mem: a Map kept by the caller across updates (key = 'sp:id'). Returns o with picks = the confirmed ones and
// held = [{x, why}] for the ones waiting or blocked.
const GUARD={minLeft:1,maxEdge:.25,confirmMs:15e3,windowMs:180e3,drift:.03,flipMs:5*60e3};
function guard(mem,gk,sp,o,now=Date.now()){if(!o||!o.picks)return o;
 for(const[k,v]of mem)if(now-v.at>30*60e3)mem.delete(k);
 const c=SPORTS[sp],I=o.I,m=o.m,state=`${I.hs}-${I.as}-${I.period}`,prev=mem.get(gk),id=x=>x.key+(x.yes?'+':'-');
 const cur={state,at:now,px:{},side:prev?prev.side:{}},held=[],ok=[];
 const late=sp!=='mma'&&I.period>=c.per&&m.tRem<GUARD.minLeft;
 for(const x of o.picks){
  if(late){held.push({x,why:'late'});continue}
  if(x.edge>GUARD.maxEdge){held.push({x,why:'edge'});continue}
  cur.px[id(x)]=x.listed;
  const t=cur.side[x.grp];if(t&&t.id!==id(x)&&now-t.at<GUARD.flipMs){held.push({x,why:'flip'});continue}
  const p=prev&&prev.state===state&&now-prev.at>=GUARD.confirmMs&&now-prev.at<=GUARD.windowMs?prev.px[id(x)]:NaN;
  if(isFinite(p)&&Math.abs(p-x.listed)<=GUARD.drift){ok.push(x);cur.side[x.grp]={id:id(x),at:now}}else held.push({x,why:'confirm'})}
 // a pass inside 15 s of the last one keeps the older snapshot, so the next one still compares 15 s+ apart
 if(!(prev&&prev.state===state&&now-prev.at<GUARD.confirmMs))mem.set(gk,cur);else prev.side=cur.side;
 for(const x of o.picks)x.pick=ok.includes(x);
 o.picks=ok;o.held=held;return o}
const heldText=h=>{if(!h||!h.length)return '';const n=w=>h.filter(z=>z.why===w).length,L=[];
 if(n('late'))L.push('last minute: lines lag the clock, so no picks');if(n('edge'))L.push(`${n('edge')} with over 25 pts of edge skipped as a likely stale line or score`);
 if(n('confirm'))L.push(`${n('confirm')} waiting for one more update to confirm the price`);if(n('flip'))L.push(`${n('flip')} on the other side of a line taken in the last 5 min`);return L.join(' · ')};
return{settings,inputs,run,guard,heldText,GUARD,GDEF}})();
if(typeof module!=='undefined')module.exports={SCAN};
