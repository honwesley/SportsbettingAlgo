const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
// Mod fills show on the profile's My bets (2026-12-18)
const vm=require('vm'),fs=require('fs'),R=require('path').join(__dirname,'..');for(const f of['js/shared/tz.js','js/core/model.js','js/data/teamdata.js','js/data/teams.js','js/core/loader.js','js/core/bets.js','js/core/mod-log.js'])vm.runInThisContext(fs.readFileSync(R+'/'+f,'utf8'),{filename:f});
const B=vm.runInThisContext('BT'),M=vm.runInThisContext('MODLOG'),assert=require('assert');
M.add('strength-of-teams',{game:'LAL @ MIN',game_id:'401910142',strategy:'Strength of Teams',side:'Under',line:224.5,price:48,contracts:22,fee:2,true_pct:50.9,order:'limit'}).then(()=>{
 let L=B.load();assert.strictEqual(L.length,1);const b=L[0];assert.strictEqual(b.label,'Under 224.5');assert.strictEqual(b.gid,'401910142');assert.strictEqual(b.qty,22);assert.strictEqual(b.stake,11);assert.strictEqual(b.mdl,false);
 assert.strictEqual(M.toBets(),0,'no duplicates');
 const A=M.all();M.settle(A['strength-of-teams'][0],'win');localStorage.setItem('sa-mod-log',JSON.stringify(A));assert.strictEqual(M.toBets(),1);L=B.load();assert.strictEqual(L[0].res,'win');assert.strictEqual(L[0].pnl,11);
 B.save([]);B.saveDel([{id:L[0].id,at:new Date().toISOString()}]);assert.strictEqual(M.toBets(),0,'deleted stays deleted');console.log('modlog to bets ok')}).catch(e=>{console.error(e);process.exit(1)});
