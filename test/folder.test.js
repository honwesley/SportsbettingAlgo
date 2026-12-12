// The profile folder (Logs): a bet file split into its files and joined back. Run: node test/folder.test.js
const assert=require('assert'),{BT}=require('../js/core/bets.js');
const b={id:'1',at:'2026-01-01T00:00Z',sp:'nba',gid:'9',away:'A',home:'H',label:'H',rule:{m:'ml',p:'h',ex:'push'},listed:.5,cost:.5,stake:10};
const f=BT.toFile([b,{...b,id:'2',res:'win',pnl:10}],[{id:'z',deleted_at:'2026-01-02T00:00Z'}],{name:'W',id:'w1',pass:{salt:'s',sha256:'h'},bank:500});
f.user={lll:{theme:'light',fmt:'am'},'sa-myteams':[{g:'nba',loc:'Boston'}],'sa-follow':['nba:1'],'sa-cal':1,'sa-cfp-picks':{a:1}};
const F=BT.toFolder(f);
assert.strictEqual(Object.keys(F).length,13);
assert.deepStrictEqual(Object.keys(F).sort(),Object.values(BT.FOLDER).sort());
assert.strictEqual(F['bets-open.json'].bets.length,1);assert.strictEqual(F['bets-settled.json'].bets.length,1);
assert.deepStrictEqual(F['appearance.json'],{theme:'light'});assert.deepStrictEqual(F['settings.json'],{fmt:'am'});assert.strictEqual(F['password.json'].sha256,'h');
const back=BT.fromFile(BT.fromFolder(F));
assert.strictEqual(back.bets.length,2);assert.strictEqual(back.deleted.length,1);
assert.deepStrictEqual(back.owner,{name:'W',id:'w1',pass:{salt:'s',sha256:'h'},bank:500});
assert.deepStrictEqual(back.user['sa-myteams'],[{g:'nba',loc:'Boston'}]);assert.deepStrictEqual(back.user.lll,{fmt:'am',theme:'light'});assert.strictEqual(back.user['sa-cal'],1);
// someone not logged in (no id) doesn't touch the account files; a file without prefs leaves the pref files alone
const G=BT.toFolder(BT.toFile([b],[],{name:'Nobody'}));assert.ok(!G['account.json']&&!G['password.json']&&!G['my-teams.json']);
// a folder without account.json has no profile
assert.strictEqual(BT.fromFolder({}),null);
console.log('Profile folder tests passed');
