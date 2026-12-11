// Sports Algo: pricing model (pure functions, no DOM).
// Loaded in the browser before app.js; also importable from Node for tests.
const SPORTS={
 nba:{blow:{start:18,full:30,cut:.12},name:'NBA',per:4,len:12,ot:5,lab:['1st qtr','2nd qtr','3rd qtr','4th qtr'],sdM:12.5,sdT:17.5,T:228,poss:'bb',key:null},
 cbb:{blow:{start:15,full:25,cut:.12},name:'CBB',per:2,len:20,ot:5,lab:['1st half','2nd half'],sdM:11,sdT:14,T:143,poss:'bb',key:null},
 nfl:{blow:{start:16,full:28,cut:.35},name:'NFL',per:4,len:15,ot:10,lab:['1st qtr','2nd qtr','3rd qtr','4th qtr'],sdM:13.5,sdT:13,T:44,poss:'fb',key:{0:1.3,1:1.4,2:.95,3:2.1,4:1.25,6:1.1,7:1.5,8:1.05,10:1.3,14:1.25,17:1.1}},
 cfb:{blow:{start:17,full:30,cut:.35},name:'CFB',per:4,len:15,ot:8,lab:['1st qtr','2nd qtr','3rd qtr','4th qtr'],sdM:16,sdT:16.5,T:55,poss:'fb',key:{1:1.2,3:1.6,4:1.1,7:1.35,10:1.15,14:1.15}},
 // Hockey: goals one at a time (Poisson-style), no ties (overtime or a shootout adds one goal for the winner).
 // 'poss' here is the power play. mk scales momentum down: hockey scoring is streaky but mostly noise.
 nhl:{blow:{start:3,full:5,cut:.15},name:'NHL',per:3,len:20,ot:5,lab:['1st period','2nd period','3rd period'],sdM:2.45,sdT:2.45,T:6.1,poss:'hk',key:null,mk:.5}
};
const cdf=x=>{const t=1/(1+0.2316419*Math.abs(x)),d=0.3989422804*Math.exp(-0.5*x*x),p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p};
const inv=p=>{p=Math.min(.998,Math.max(.002,p));const a=[-39.6968302866538,220.946098424521,-275.928510446969,138.357751867269,-30.6647980661472,2.50662827745924],b=[-54.4760987982241,161.585836858041,-155.698979859887,66.8013118877197,-13.2806815528857],c=[-0.00778489400243029,-0.322396458041136,-2.40075827716184,-2.54973253934373,4.37466414146497,2.93816398269878],d=[0.00778469570904146,0.32246712907004,2.445134137143,3.75440866190742],pl=0.02425;let q,r;
 if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 q=p-.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)};
const num=v=>parseFloat(String(v??'').replace(/[−–]/g,'-').replace(/[$,%\s]/g,''));
const toProb=(v,f)=>{const x=num(v);if(!isFinite(x))return NaN;
 if(f==='prob'){const p=x>=1?x/100:x;return p>0&&p<1?p:NaN}
 if(f==='dec')return x>1?1/x:NaN;
 if(x<=-100)return-x/(-x+100);if(x>=100)return 100/(x+100);return NaN};
const toAm=p=>!(p>0&&p<1)?'—':p>=.5?String(Math.round(-100*p/(1-p))).replace('-','−'):'+'+Math.round(100*(1-p)/p);
const fromProb=(p,f)=>f==='prob'?String(+(p*100).toFixed(1)):f==='dec'?(1/p).toFixed(2):toAm(p).replace('−','-');
const EPT=[[1,6],[5,5.3],[10,4.7],[20,4],[25,3.7],[30,3.3],[40,2.7],[50,2.1],[60,1.6],[70,1.1],[75,.8],[80,.4],[90,-.3],[99,-1]];
const ep=y=>{for(let i=1;i<EPT.length;i++){const[a,va]=EPT[i-1],[b,vb]=EPT[i];if(y<=b)return va+(vb-va)*(y-a)/(b-a)}return-1};
// Down and distance: adjust first-and-10 expected points (rough fit; later downs and long distances are worth less)
const parseDD=x=>{const m=String(x??'').toLowerCase().match(/^\s*([1-4])\s*(?:st|nd|rd|th)?\s*(?:[,&/]|and)\s*(\d+|g|goal)\s*$/);return m?{down:+m[1],dist:/^g/.test(m[2])?NaN:+m[2]}:null};
const epDD=(y,down,dist)=>{let v=ep(y);if(down>=1&&down<=4){const base=Math.min(10,y),g=isFinite(dist)&&dist>0?Math.min(dist,y):base;v-=[0,.35,.85,1.6][down-1]+(down>1?.05:.03)*(g-base)}return Math.max(-1.5,v)};
const pair=(a,b)=>{const A=isFinite(a),B=isFinite(b);if(A&&B){const s=a+b;return{fa:a/s,fb:b/s,vig:s-1,both:true}}if(A)return{fa:a,fb:1-a,vig:NaN,both:false};if(B)return{fa:1-b,fb:b,vig:NaN,both:false};return null};
const parseClock=s=>{s=String(s||'').trim();if(!s)return 0;if(s.includes(':')){const[m,x]=s.split(':');return(+m||0)+(+x||0)/60}return Math.max(0,num(s)||0)};
const sumIf=(map,fn)=>{let s=0;for(const[k,v]of map)if(fn(k))s+=v;return s};

// Hockey helpers: independent Poisson goals for the rest of regulation; a tie goes to overtime/shootout,
// which adds one goal for the winner (how sportsbooks settle NHL moneylines, puck lines and totals).
const pois=(l,n=22)=>{l=Math.max(l,1e-9);const o=[Math.exp(-l)];for(let k=1;k<=n;k++)o.push(o[k-1]*l/k);return o};
const HK={enBase:.25,pp:2.6,sh:.45,pull:{1:2.25,2:3.25},trail:2.3,en:.17,otTilt:.3,dt:1/6,cap:15};
const hkOT=(rH,rA)=>rH+rA>1e-9?Math.min(.7,Math.max(.3,.5+HK.otTilt*(rH-rA)/(rH+rA))):.5;
function hkMaps(curM,curT,lH,lA,pOT){const H=pois(lH),A=pois(lA),pm=new Map(),pt=new Map(),add=(m,k,v)=>m.set(k,(m.get(k)||0)+v);
 for(let h=0;h<H.length;h++)for(let a=0;a<A.length;a++){const w=H[h]*A[a],m=curM+h-a,t=curT+h+a;
  if(m===0){add(pm,1,w*pOT);add(pm,-1,w*(1-pOT));add(pt,t+1,w)}else{add(pm,m,w);add(pt,t,w)}}
 return{pm,pt}}
const hkNoPush=(map,fn)=>{let w=0,l=0;for(const[k,v]of map){const x=fn(k);if(x>0)w+=v;else if(x<0)l+=v}return w+l>0?w/(w+l):.5};
const bisect=(f,lo,hi,target,n=34)=>{for(let i=0;i<n;i++){const md=(lo+hi)/2;f(md)<target?lo=md:hi=md}return(lo+hi)/2};
// Back out expected remaining goals: d = home minus away, T = total. Win chance rises with d, over chance with T.
const hkBackM=(curM,curT,T,fn,target,ratio)=>bisect(d=>{const lH=Math.max(.001,(T+d)/2),lA=Math.max(.001,(T-d)/2);return hkNoPush(hkMaps(curM,curT,lH,lA,hkOT(ratio?ratio[0]:lH,ratio?ratio[1]:lA)).pm,fn)},-T*.98,T*.98,target);
const hkBackT=(curM,curT,d,line,target)=>bisect(T=>{const Tt=Math.max(T,Math.abs(d)+.002),lH=(Tt+d)/2,lA=(Tt-d)/2;return hkNoPush(hkMaps(curM,curT,lH,lA,hkOT(lH,lA)).pt,x=>x-line)},.01,16,target);
function hkBase(I,cfg,tRem,L,curM,curT){
 // returns {mu0,src,T0,tsrc} for hockey: totals first (needs a margin guess), then the margin, then the total again
 const reg=I.period>cfg.per?0:tRem,pre=pair(I.preMLh,I.preMLa),sp=pair(I.spH,I.spA),ml=pair(I.mlH,I.mlA),tp=pair(I.ov,I.un);
 let d=0,T=cfg.T,src='none',tsrc='none';
 for(let it=0;it<2;it++){
  // before puck drop the live total and its prices are the pregame market, so use the over price too
  if(I.period<=0&&isFinite(I.totLine)&&tp&&(!isFinite(I.preTot)||I.preTot===I.totLine)){T=hkBackT(0,0,d,I.totLine,tp.fa);tsrc=isFinite(I.preTot)?'pregame':'live'}
  else if(isFinite(I.preTot)&&I.preTot>0){T=hkBackT(0,0,d,I.preTot,.5);tsrc='pregame'}
  else if(reg>0&&isFinite(I.totLine)){const Tr=hkBackT(curM,curT,d*reg/L,I.totLine,tp?tp.fa:.5);T=Tr/reg*L;tsrc='live'}
  if(pre){d=hkBackM(0,0,T,m=>m,pre.fa);src='moneyline'}
  else if(isFinite(I.preSp)){d=-I.preSp*.45;src='spread'}
  else if(reg>0&&(isFinite(I.spLine)||ml)){const Tr=T*reg/L;let dr;
   if(isFinite(I.spLine)){dr=hkBackM(curM,curT,Tr,m=>m+I.spLine,sp?sp.fa:.5);src='live spread'}
   else{dr=hkBackM(curM,curT,Tr,m=>m,ml.fa);src='live moneyline'}
   d=dr/reg*L}}
 return{mu0:d,src,T0:T,tsrc}}
function model(I,cfg){
 const L=cfg.per*cfg.len,ck=Math.max(0,I.clock);let tRem,el;
 if(I.period<=0){tRem=L;el=0}
 else if(I.period<=cfg.per){const c=Math.min(ck,cfg.len);tRem=(cfg.per-I.period)*cfg.len+c;el=L-tRem}
 else{const c=Math.min(ck,cfg.ot);tRem=c;el=L+cfg.ot-c}
 const hk=cfg.poss==='hk',tied=I.hs===I.as;
 // hockey: a tie at the end of regulation (or in overtime) still has a winner to come; a goal in overtime ends it
 if(hk&&I.period>cfg.per&&!tied){tRem=0}else if(hk&&tRem<=0&&tied&&I.period>=cfg.per)tRem=1e-3;
 const f=tRem/L,curM=I.hs-I.as,curT=I.hs+I.as,sdM=I.sdM||cfg.sdM,sdT=I.sdT||cfg.sdT;
 let sM=Math.max(sdM*Math.sqrt(f),.45),sT=Math.max(sdT*Math.sqrt(f),.45);
 let pm=0,pt=0;
 if(I.poss&&tRem>0&&!hk){const sc=Math.min(1,tRem*(cfg.poss==='fb'?1:3)),v=cfg.poss==='fb'?epDD(I.ytg,I.down,I.dist):.55;pm=I.poss*v*sc;pt=Math.max(0,v)*(cfg.poss==='fb'?.6:1)*sc}
 const pre=pair(I.preMLh,I.preMLa);
 // Baseline scoring rates: from the pregame lines, or, without them, backed out of the live lines.
 let mu0=0,src='none',T0=cfg.T,tsrc='none';
 if(hk)({mu0,src,T0,tsrc}=hkBase(I,cfg,tRem,L,curM,curT));
 else{if(isFinite(I.preSp)){mu0=-I.preSp;src='spread'}else if(pre){mu0=sdM*inv(pre.fa);src='moneyline'}
 else if(tRem>0){const sp=pair(I.spH,I.spA),ml=pair(I.mlH,I.mlA);let mF=NaN;
  if(isFinite(I.spLine)){mF=(sp?sM*inv(sp.fa):0)-I.spLine;src='live spread'}else if(ml){mF=sM*inv(ml.fa);src='live moneyline'}
  if(isFinite(mF))mu0=(mF-curM-pm)/tRem*L}
 if(isFinite(I.preTot)&&I.preTot>0){T0=I.preTot;tsrc='pregame'}
 else if(tRem>0&&isFinite(I.totLine)){const tp=pair(I.ov,I.un),tF=I.totLine+(tp?sT*inv(tp.fa):0),x=(tF-curT-pt)/tRem*L;if(x>0){T0=x;tsrc='live'}}}
 const rP=mu0/L,pP=T0/L,S=I.mom;
 let dG=0,dR=0,dPg=0,dPr=0,z=0,rz=0,run=false;
 if(el>0){dG=(curM/el-rP)*el/(el+L);dPg=(curT/el-pP)*el/(el+L/2);z=(curM-rP*el)/(sdM*Math.sqrt(el/L))}
 if(el>0&&I.runMin>0&&(I.runH>0||I.runA>0)){const rm=Math.min(I.runMin,el);run=true;
  dR=((I.runH-I.runA)/rm-rP)*rm/(rm+3*L);dPr=((I.runH+I.runA)/rm-pP)*rm/(rm+3*L);rz=((I.runH-I.runA)-rP*rm)/(sdM*Math.sqrt(rm/L))}
 const momIdx=el>0?Math.tanh((run?.6*z+.4*rz:z)/1.5):0;
 const mk=cfg.mk||1,shM=mk*S*(dG+dR)*tRem,shT=mk*S*(dPg+dPr)*tRem,shRun=mk*S*dR*tRem,shGame=mk*S*dG*tRem;
 // Blowout slowdown: a big lead in the final period means the leader runs the clock and backups play,
 // so fewer points are scored the rest of the way and the remaining margin moves less.
 const B=cfg.blow,lead=Math.abs(curM),finalPer=I.period===cfg.per&&tRem>0;
 const blow=I.blow!==false&&B&&finalPer?Math.min(1,Math.max(0,(lead-B.start)/(B.full-B.start))):0,slow=1-(B?B.cut:0)*blow;
 // A baseline backed out of the live lines already includes the market's view of the slowdown, so it is not slowed again.
 const sM0=src.startsWith('live')?1:slow,sT0=tsrc==='live'?1:slow;
 const muM=rP*tRem*sM0+shM*slow+pm,muT=Math.max(0,pP*tRem*sT0+shT*slow+pt);
 if(blow>0){sM=Math.max(sM*Math.sqrt(slow),.45);sT=Math.max(sT*Math.sqrt(slow),.45)}
 const r={blow,slow,L,tRem,el,f,curM,curT,mu0,src,tsrc,T0,rP,pP,z,rz,run,momIdx,shM,shT,shRun,shGame,pm,muM,muT,sM,sT,sdM,sdT,pre,
  priorM:curM+rP*tRem+pm,priorT:curT+pP*tRem+pt,meanM:curM+muM,meanT:curT+muT,obsPace:el>0?curT/el:pP};
 r.D=dist(I,cfg,r);return r;
}
// Football: points only come from scoring drives. Each remaining drive either scores or not; a score is a
// field goal (3) or a touchdown (7, sometimes 6 after a missed kick or 8 after a two-point try). No safeties.
// Drives per team per full game and the share of scores that are touchdowns are approximate league averages.
const FBD={NFL:{D:11,q:.6},CFB:{D:12.5,q:.66}};
// Drive in progress, by yards to goal: [yards, chance the drive scores, share of those scores that are TDs]
const CUR=[[1,.92,.86],[5,.85,.76],[10,.78,.64],[20,.70,.57],[30,.60,.50],[40,.52,.47],[50,.45,.50],[60,.40,.52],[70,.36,.55],[80,.32,.57],[90,.28,.58],[99,.25,.60]];
const lerp=(t,y,c)=>{if(y<=t[0][0])return t[0][c];for(let i=1;i<t.length;i++)if(y<=t[i][0]){const[a]=t[i-1],[b]=t[i];return t[i-1][c]+(t[i][c]-t[i-1][c])*(y-a)/(b-a)}return t[t.length-1][c]};
const conv=(x,y)=>{const o=new Array(x.length+y.length-1).fill(0);for(let i=0;i<x.length;i++)if(x[i])for(let j=0;j<y.length;j++)o[i+j]+=x[i]*y[j];return o};
const scorePmf=(q,p=1)=>{const o=new Array(9).fill(0);o[0]=1-p;o[3]=p*(1-q);o[6]=p*q*.03;o[7]=p*q*.94;o[8]=p*q*.03;return o};
const pmfMean=x=>x.reduce((a,v,i)=>a+v*i,0);
// Points from a team's remaining regular drives: n drives (fractional n = mix of floor and ceil), each scoring
// with the chance that makes the expected points equal lam.
function drivePts(lam,n,q){const X=scorePmf(q).map((v,i)=>i===0?0:v),m1=pmfMean(X);
 if(!(lam>1e-6))return[1];
 const ne=Math.max(n,lam/(.85*m1)),p=Math.min(.85,lam/(ne*m1)),n0=Math.floor(ne),fr=ne-n0;
 const binom=n=>{const o=[1];for(let k=0;k<n;k++){o.push(0);for(let j=o.length-1;j>=0;j--)o[j]=o[j]*(1-p)+(j>0?o[j-1]*p:0)}return o};
 const cnt=new Array(n0+2).fill(0);binom(n0).forEach((v,k)=>cnt[k]+=v*(1-fr));if(fr>0)binom(n0+1).forEach((v,k)=>cnt[k]+=v*fr);
 let pts=[0],Xk=[1];for(let j=0;j<cnt.length;j++){if(cnt[j]){while(pts.length<Xk.length)pts.push(0);Xk.forEach((v,i)=>pts[i]+=cnt[j]*v)}Xk=conv(Xk,X)}
 return pts}
function footballDist(I,cfg,r){const F=FBD[cfg.name]||FBD.NFL,q=F.q,has=r.tRem>0?I.poss:0;
 const drives=F.D*r.f*(r.slow||1);
 let cur=null;
 if(has){const y=Math.min(99,Math.max(1,I.ytg||75));let pc=lerp(CUR,y,1),qc=lerp(CUR,y,2);
  if(I.down===3&&isFinite(I.dist)&&I.dist>6)pc*=.88;
  if(I.down===4){if(y<=35)qc*=isFinite(I.dist)&&I.dist<=2?1:.35;else pc*=.45}
  pc*=Math.min(1,r.tRem/.5);cur=scorePmf(Math.min(.98,qc),Math.min(.95,pc))}
 const muH=Math.max(0,(r.muT+r.muM)/2),muA=Math.max(0,(r.muT-r.muM)/2),cm=cur?pmfMean(cur):0;
 let PH=drivePts(Math.max(0,muH-(has>0?cm:0)),Math.max(0,drives-(has>0?.5:0)),q),PA=drivePts(Math.max(0,muA-(has<0?cm:0)),Math.max(0,drives-(has<0?.5:0)),q);
 if(has>0)PH=conv(PH,cur);if(has<0)PA=conv(PA,cur);
 // End-of-game strategy piles real margins onto key numbers (3, 7, 10...) more than independent drives do;
 // this adjustment fades out as the game ends, when the drives themselves decide it.
 const keyW=m=>{const k=cfg.key&&cfg.key[Math.abs(m)];return k?1+(k-1)*Math.min(1,2*r.f):1};
 const cells=[];let m0=0,z0=0;for(let h=0;h<PH.length;h++)if(PH[h]>1e-9)for(let a=0;a<PA.length;a++){const w0=PH[h]*PA[a];if(w0>1e-9){m0+=w0*(h-a);z0+=w0;cells.push([I.hs+h,I.as+a,w0*keyW(r.curM+h-a),h-a])}}
 // keep the average margin where it was: tilt the weights slightly (bisection on t in w*exp(t*margin))
 const target=m0/z0,meanAt=t=>{let s=0,z=0;for(const c of cells){const w=c[2]*Math.exp(t*c[3]);s+=w*c[3];z+=w}return s/z};
 let lo=-.3,hi=.3;for(let i=0;i<40;i++){const md=(lo+hi)/2;meanAt(md)<target?lo=md:hi=md}
 const t=(lo+hi)/2;for(const c of cells){c[2]*=Math.exp(t*c[3]);c.length=3}
 return cells}
// Hockey: step through the rest of regulation in 10-second slices. Each slice either team may score, at its
// baseline rate, changed by the game state: a power play (scoring team's rate up, the short-handed team's down,
// ended by a power-play goal) and, late in the 3rd period, an empty net when a team trails by 1 or 2
// (trailing team scores more often, leader adds empty-net goals). A tie after regulation goes to OT/shootout.
function hockeyDist(I,cfg,r){
 const reg=I.period>cfg.per?0:Math.max(0,r.tRem),cells=[];
 const muH=Math.max(0,(r.muT+r.muM)/2),muA=Math.max(0,(r.muT-r.muM)/2);
 const bH=(r.pP+r.rP)/2,bA=(r.pP-r.rP)/2,pOT=hkOT(Math.max(bH,.01),Math.max(bA,.01));
 const C=HK.cap,W=C+1,idx=(p,h,a)=>(p*W+h)*W+a;let P=new Float64Array(2*W*W);
 const ppLeft=I.poss&&reg>0?Math.min(5,Math.max(0,isFinite(I.pp)?I.pp:2)):0;P[idx(ppLeft>0?1:0,0,0)]=1;
 if(reg>1e-6){const n=Math.max(1,Math.ceil(reg/HK.dt)),dt=reg/n,k0=1-HK.enBase/Math.max(3,r.pP*r.L),rH=k0*muH/reg,rA=k0*muA/reg; // the baseline already includes the usual empty-net goals; take them out so the model doesn't count them twice
  for(let k=0;k<n;k++){const tr=reg-k*dt,Q=new Float64Array(P.length),late=tr<=cfg.len+1e-9;
   for(let p=0;p<2;p++)for(let h=0;h<W;h++)for(let a=0;a<W;a++){const w=P[idx(p,h,a)];if(!w)continue;
    let xh=rH,xa=rA,pp=p&&k*dt<ppLeft;
    if(pp){if(I.poss>0){xh*=HK.pp;xa*=HK.sh}else{xa*=HK.pp;xh*=HK.sh}}
    const df=r.curM+h-a,ad=Math.abs(df);
    if(late&&(ad===1||ad===2)&&tr<=HK.pull[ad]){if(df<0){xh*=HK.trail;xa+=HK.en}else{xa*=HK.trail;xh+=HK.en}}
    const ph=1-Math.exp(-xh*dt),pa=1-Math.exp(-xa*dt),h1=Math.min(C,h+1),a1=Math.min(C,a+1);
    const pend=sc=>pp&&sc===(I.poss>0?'h':'a')?0:(pp?1:0); // a power-play goal ends the power play
    Q[idx(pp?1:0,h,a)]+=w*(1-ph)*(1-pa);
    Q[idx(pend('h'),h1,a)]+=w*ph*(1-pa);
    Q[idx(pend('a'),h,a1)]+=w*pa*(1-ph);
    Q[idx(0,h1,a1)]+=w*ph*pa}
   P=Q}}
 let ot=0;
 for(let p=0;p<2;p++)for(let h=0;h<W;h++)for(let a=0;a<W;a++){const w=P[idx(p,h,a)];if(w<1e-12)continue;
  const H=I.hs+h,A=I.as+a;if(H===A){ot+=w;cells.push([H+1,A,w*pOT],[H,A+1,w*(1-pOT)])}else cells.push([H,A,w])}
 return{cells,ot,pOT}}
function dist(I,cfg,r){
 const pm=new Map(),pt=new Map();let cells=[],ot=0,pOT=NaN;
 if(r.tRem<=0)cells.push([I.hs,I.as,1]);
 else if(cfg.poss==='hk'){const o=hockeyDist(I,cfg,r);cells=o.cells;ot=o.ot;pOT=o.pOT}
 else if(cfg.poss==='fb')cells=footballDist(I,cfg,r);
 else{const muH=(r.muT+r.muM)/2,muA=(r.muT-r.muM)/2,sh=Math.sqrt(r.sT*r.sT+r.sM*r.sM)/2;
  const lo=x=>Math.max(0,Math.floor(x-5*sh)),hi=x=>Math.ceil(x+5*sh)+1;
  for(let h=lo(muH);h<=hi(muH);h++)for(let a=lo(muA);a<=hi(muA);a++){
   const zm=(h-a-r.muM)/r.sM,zt=(h+a-r.muT)/r.sT,w=Math.exp(-0.5*(zm*zm+zt*zt));
   if(w>1e-10)cells.push([I.hs+h,I.as+a,w])}}
 const tot=cells.reduce((x,c)=>x+c[2],0);for(const c of cells)c[2]/=tot;
 let max=0,best=cells[0];
 for(const c of cells){if(c[2]>max){max=c[2];best=c}const m=c[0]-c[1],t=c[0]+c[1];pm.set(m,(pm.get(m)||0)+c[2]);pt.set(t,(pt.get(t)||0)+c[2])}
 // football and hockey: the real spread of outcomes comes from the drive / goal model
 if(cfg.poss!=='bb'&&r.tRem>0){const mom=(map)=>{let m=0,v=0;for(const[k,p]of map)m+=k*p;for(const[k,p]of map)v+=p*(k-m)**2;return[m,Math.sqrt(v)]};
  const[mM,sM]=mom(pm),[mT,sT]=mom(pt);r.meanM=mM;r.meanT=mT;r.sM=Math.max(sM,.45);r.sT=Math.max(sT,.45)}
 if(cfg.poss!=='hk')ot=pm.get(0)||0;
 return{pm,pt,cells,max,best,ot,pOT};
}
function fairLine(map,sign){let best=0,bd=9;for(let x=-150;x<=400;x+=.5){const a=sumIf(map,k=>sign*(k-x)>0),b=sumIf(map,k=>sign*(k-x)<0),d=Math.abs(a-b);if(d<bd){bd=d;best=x}}return best}
const power=(mp,price)=>isFinite(mp)&&price>0&&price<1?Math.max(0,Math.min(10,5+50*(mp-price))):NaN;
const verdict=x=>!isFinite(x)?'':x>=8?'Strong':x>=6?'Lean':x>4?'Fair, no edge':x>2?'Overpriced':'Avoid';
// o = {yn: Yes/No contracts, mlTeam/spTeam: 'h'|'a' team the contract asks about}
// In Yes/No mode there are no pushes: a tie on the number settles NO.
function price(I,r,names,o={}){
 const yn=!!o.yn,fee=isFinite(o.fee)?o.fee:0,{pm,pt}=r.D,p0=pm.get(0)||0,wH=sumIf(pm,m=>m>0)+p0/2,sides=[];
 const sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
 const add=(key,grp,label,listed,fair,w,push,yes)=>{const l=Math.max(0,1-w-push),mp=w+l>0?w/(w+l):0;
  const x={key,grp,label,listed,fair,w,push,mp,yes};
  // cost = the listed price plus the fee per contract; edge, EV, stake and power all use what you actually pay
  if(isFinite(listed)){const cost=Math.min(.995,listed+fee),b=1/cost-1;x.cost=cost;x.ev=w*b-l;x.kelly=Math.max(0,(b*w-l)/b);x.edge=mp-cost;x.power=power(mp,cost)}
  sides.push(x)};
 const ml=pair(I.mlH,I.mlA);
 if(yn){const C=o.mlTeam==='a'?'a':'h',q=`${names[C]} wins`;
  add('mlA','ml',`${C==='a'?'YES':'NO'} · ${q}`,I.mlA,ml?.fb,1-wH,0,C==='a');
  add('mlH','ml',`${C==='h'?'YES':'NO'} · ${q}`,I.mlH,ml?.fa,wH,0,C==='h')}
 else{add('mlA','ml',`${names.a} moneyline`,I.mlA,ml?.fb,1-wH,0,false);add('mlH','ml',`${names.h} moneyline`,I.mlH,ml?.fa,wH,0,true)}
 const sp=pair(I.spH,I.spA),s=I.spLine,hasS=isFinite(s);
 if(hasS){const hw=sumIf(pm,m=>m+s>0),pu=sumIf(pm,m=>m+s===0),aw=Math.max(0,1-hw-pu);
  if(yn){const C=o.spTeam==='a'?'a':'h',q=`${names[C]} ${sg(C==='h'?s:-s)}`;
   add('spA','sp',`${C==='a'?'YES':'NO'} · ${q}`,I.spA,sp?.fb,C==='a'?aw:aw+pu,0,C==='a');
   add('spH','sp',`${C==='h'?'YES':'NO'} · ${q}`,I.spH,sp?.fa,C==='h'?hw:hw+pu,0,C==='h')}
  else{add('spA','sp',`${names.a} ${sg(-s)}`,I.spA,sp?.fb,aw,pu,false);add('spH','sp',`${names.h} ${sg(s)}`,I.spH,sp?.fa,hw,pu,true)}}
 const tp=pair(I.ov,I.un),t=I.totLine;
 if(isFinite(t)){const ow=sumIf(pt,x=>x>t),pu=sumIf(pt,x=>x===t);
  if(yn){add('ov','tot',`YES · Over ${t}`,I.ov,tp?.fa,ow,0,true);add('un','tot',`NO · Over ${t}`,I.un,tp?.fb,1-ow,0,false)}
  else{add('ov','tot',`Over ${t}`,I.ov,tp?.fa,ow,pu,true);add('un','tot',`Under ${t}`,I.un,tp?.fb,1-ow-pu,pu,false)}}
 if(yn){const g={ml:0,sp:1,tot:2};sides.sort((a,b)=>g[a.grp]-g[b.grp]||b.yes-a.yes)}
 const mk={ml,sp,tp};
 mk.mML=ml?r.sM*inv(ml.fa):NaN;
 mk.mSP=hasS&&sp?r.sM*inv(sp.fa)-s:hasS?-s:NaN;
 mk.tMk=isFinite(t)?(tp?t+r.sT*inv(tp.fa):t):NaN;
 return{sides,wH,p0,mk,fairS:-fairLine(pm,1),fairT:fairLine(pt,1)};
}
// Rate any line at any price. S = {mkt:'ml'|'sp'|'tot', pick:'h'|'a'|'o'|'u', line, side:'yes'|'no', price}
// Power score: 5 = price equals the model's probability; each point = 2 percentage points of edge; 0 to 10.
function rate(r,S,yn,fee=0){
 const{pm,pt}=r.D,p0=pm.get(0)||0;let w,pu=0;
 if(S.mkt==='ml'){const wH=sumIf(pm,m=>m>0)+p0/2;w=S.pick==='a'?1-wH:wH}
 else if(S.mkt==='sp'){if(!isFinite(S.line))return null;const d=S.pick==='a'?-1:1;w=sumIf(pm,m=>d*m+S.line>0);pu=sumIf(pm,m=>d*m+S.line===0)}
 // range: the total lands strictly between lo and hi (a total on either number is outside; no pushes)
 else if(S.mkt==='rng'){if(!(S.lo<S.hi))return null;w=sumIf(pt,t=>t>S.lo&&t<S.hi)}
 else{if(!isFinite(S.line))return null;const ov=S.pick!=='u';w=sumIf(pt,t=>ov?t>S.line:t<S.line);pu=sumIf(pt,t=>t===S.line)}
 if(yn){if(S.side==='no')w=1-w;pu=0}
 const l=Math.max(0,1-w-pu),mp=w+l>0?w/(w+l):0,out={w,push:pu,mp};
 if(S.price>0&&S.price<1){const cost=Math.min(.995,S.price+fee),b=1/cost-1;out.cost=cost;out.ev=w*b-l;out.edge=mp-cost;out.score=power(mp,cost);out.kelly=Math.max(0,(b*w-l)/b)}
 return out;
}
function recommend(P,I){
 const ok=P.sides.filter(x=>isFinite(x.ev)&&isFinite(x.edge)),cap=I.maxP>0&&I.maxP<1?I.maxP:1;
 // a line priced above your limit (80% by default) is never recommended, however big the edge
 ok.forEach(x=>{x.over=x.listed>cap+1e-9});
 const pass=x=>x.edge>=I.thresh&&x.ev>0;
 const good=ok.filter(x=>pass(x)&&!x.over).sort((a,b)=>(b.power-a.power)||(b.ev-a.ev)); // strongest power score first
 const near=[...ok].filter(x=>!x.over).sort((a,b)=>b.edge-a.edge)[0]||null;
 const capped=ok.filter(x=>pass(x)&&x.over).sort((a,b)=>b.edge-a.edge);
 return{best:good[0]||null,others:good.slice(1),near,capped,cap,count:ok.length};
}

if(typeof module!=='undefined')module.exports={hkMaps,hkOT,SPORTS,cdf,inv,num,toProb,toAm,fromProb,ep,epDD,parseDD,pair,parseClock,sumIf,model,dist,fairLine,price,recommend,power,verdict,rate};
