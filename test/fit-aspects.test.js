const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');
const {run,ridgeFit}=require('../model/nn-aspects/fit-aspects.js');
// ridge sanity: y=2x+1
const f=ridgeFit([[0],[1],[2],[3]],[1,3,5,7],1e-6);assert(Math.abs(f([4])-9)<0.01);
// synthetic walk-forward: nonlinear pace effect, 5 seasons
let csv='season,target,pace_dev,pace_home,pace_away,ou10_sum\n';let s=7;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
for(const season of [2022,2023,2024,2025,2026])for(let i=0;i<160;i++){const p=rnd()*2-1;
 csv+=`${season},${(Math.tanh(2*p)+(rnd()-.5)*.2).toFixed(4)},${p.toFixed(4)},${(rnd()).toFixed(3)},${(rnd()).toFixed(3)},${(rnd()-.5).toFixed(3)}\n`;}
const tmp=path.join(os.tmpdir(),'nn-features-test.csv');fs.writeFileSync(tmp,csv);
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'../model/nn-aspects/aspects.json'),'utf8'));
cfg.arch.max_epochs=80;const out=run(tmp,cfg);
assert(out.aspects.pace.nn.n===480,'test rows '+out.aspects.pace.nn.n);
assert(out.aspects.pace.nn.corr>0.5,'pace corr '+out.aspects.pace.nn.corr);
assert(out.aspects.venue.error,'missing aspect reported, not faked');
console.log('fit-aspects: passed pace corr',out.aspects.pace.nn.corr.toFixed(3),
 'NN MSE',out.aspects.pace.nn.mse.toFixed(4),'linear',out.aspects.pace.linear.mse.toFixed(4));
