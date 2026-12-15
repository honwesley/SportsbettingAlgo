const assert=require('assert');const{MLP,standardize}=require('../model/nn-aspects/mlp.js');
// Learn y = x0 - x1 on synthetic, validate generalizes
const X=[],Y=[];for(let i=0;i<400;i++){const a=Math.random()*2-1,b=Math.random()*2-1;
  X.push([a,b]);Y.push(a-b);}
const st=standardize(X.slice(0,300));
const net=new MLP(2,8,42);
const r=net.fit(st.apply(X.slice(0,300)),Y.slice(0,300),
  st.apply(X.slice(300)),Y.slice(300),{epochs:120});
assert(r.valMse<0.05,'valMse '+r.valMse);
console.log('mlp: passed valMse',r.valMse.toFixed(4));
