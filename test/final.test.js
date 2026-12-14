// A finished game: the model plays nothing more out, even when the period box is wrong (ESPN's final summary can
// carry no period, which the lab read as the 1st quarter). Also the fair line search covers any total.
// Run: node test/final.test.js
const assert=require('assert');const M=require('../js/core/model.js');
const I={hs:106,as:116,period:1,clock:0,poss:0,preSp:-5,preTot:228,mom:.7,sdM:12.5,sdT:17.5,runH:0,runA:0,runMin:0,blow:true,fee:0,final:true};
for(const sp of ['nba','cbb','nfl','nhl']){const r=M.model({...I,hs:sp==='nhl'?2:I.hs,as:sp==='nhl'?4:I.as,preTot:M.SPORTS[sp].T},M.SPORTS[sp]),hs=sp==='nhl'?2:106,as=sp==='nhl'?4:116;
 assert.strictEqual(r.tRem,0,sp);assert.strictEqual(r.meanT,hs+as,sp);assert.strictEqual(r.meanM,hs-as,sp);assert.strictEqual(r.D.cells.length,1,sp);
 const P=M.price(I,r,{h:'H',a:'A'},{fee:0});assert.strictEqual(P.wH,0,sp);assert.strictEqual(P.fairT,hs+as,sp)}
// without the flag the same inputs still project the rest of the game
assert.ok(M.model({...I,final:false},M.SPORTS.nba).tRem>0);
// fair total past the old 400 cap
{const x=M.fairLine(new Map([[520,.5],[530,.5]]),1);assert.ok(x>520&&x<530,String(x))}
assert.strictEqual(M.fairLine(new Map([[-180,1]]),1),-180);
console.log('final: ok');
