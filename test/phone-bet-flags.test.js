// phone bet flags: pregame/live and model-pick marking (v7 queue #1)
const assert=require('assert');
const {LS}=require('../js/phone/livestats.js');
assert.deepStrictEqual(LS.betFlags({st:'pre'},false),{pre:true,mdl:true});
assert.deepStrictEqual(LS.betFlags({st:'in'},false),{pre:false,mdl:true});
assert.deepStrictEqual(LS.betFlags({st:'in'},true),{pre:false,mdl:false}); // moved line: not a model pick
assert.deepStrictEqual(LS.betFlags(null,false),{pre:false,mdl:true});
console.log('phone-bet-flags: PASS');
