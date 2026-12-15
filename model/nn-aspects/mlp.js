// Tiny MLP, pure JS, no deps. 1 hidden layer, tanh, dropout, L2,
// early stopping. For per-aspect fitting on Mac.
'use strict';
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
class MLP{
  constructor(nIn,nHid,seed){const r=rng(seed||1);const sc=Math.sqrt(2/(nIn+nHid));
    this.W1=Array.from({length:nHid},()=>Array.from({length:nIn},()=>(r()*2-1)*sc));
    this.b1=new Array(nHid).fill(0);this.W2=Array.from({length:nHid},()=>(r()*2-1)*sc);
    this.b2=0;this.nIn=nIn;this.nHid=nHid;}
  forward(x,train,drop,r){const h=this.W1.map((w,i)=>Math.tanh(
      w.reduce((a,wij,j)=>a+wij*x[j],this.b1[i])));
    const mask=h.map(()=>train&&r()<drop?0:1/(1-drop));
    const hd=h.map((v,i)=>v*mask[i]);
    const y=hd.reduce((a,v,i)=>a+v*this.W2[i],this.b2);
    return{y,h,hd,mask};}
  predict(x){return this.forward(x,false,0).y;}
  fit(X,Y,Xv,Yv,opt){opt=Object.assign({lr:.01,l2:.001,drop:.2,epochs:200,patience:15,seed:1},opt);
    const r=rng(opt.seed*7919);let best=1e18,bad=0,snap=null;
    const mse=(A,B)=>A.reduce((a,x,i)=>a+(this.predict(x)-B[i])**2,0)/A.length;
    for(let e=0;e<opt.epochs;e++){
      const order=X.map((_,i)=>i).sort(()=>r()-.5);
      for(const i of order){const x=X[i],{y,h,hd,mask}=this.forward(x,true,opt.drop,r);
        const dy=2*(y-Y[i]);
        const gW2=hd.map(v=>dy*v+opt.l2*this.W2[hd.indexOf(v)]);
        const dh=h.map((v,k)=>dy*this.W2[k]*mask[k]*(1-v*v));
        this.W2=this.W2.map((w,k)=>w-opt.lr*(dy*hd[k]+opt.l2*w));
        this.b2-=opt.lr*dy;
        this.W1=this.W1.map((w,k)=>w.map((wij,j)=>wij-opt.lr*(dh[k]*x[j]+opt.l2*wij)));
        this.b1=this.b1.map((b,k)=>b-opt.lr*dh[k]);}
      const v=mse(Xv,Yv);
      if(v<best-1e-6){best=v;bad=0;snap=JSON.stringify(this);}
      else if(++bad>=opt.patience)break;}
    if(snap)Object.assign(this,JSON.parse(snap));
    return{valMse:best};}
}
function standardize(X){const m=X[0].map((_,j)=>X.reduce((a,x)=>a+x[j],0)/X.length);
  const s=m.map((mu,j)=>Math.sqrt(X.reduce((a,x)=>a+(x[j]-mu)**2,0)/X.length)||1);
  return{apply:A=>A.map(x=>x.map((v,j)=>(v-m[j])/s[j])),mean:m,std:s};}
module.exports={MLP,standardize};
