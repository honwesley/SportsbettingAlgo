// Live odds log (tools/live-odds.js): a line only when the score or a price moves, the pregame lines on a game's
// first line, one final per game, a restart picks up where it left off, and earlier days are compressed to
// .jsonl.gz (checked before the plain file goes). Run: node test/liveodds.test.js
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib');
const {make}=require('../tools/live-odds.js');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lo-'));
const g={id:'401',a:{score:null},h:{score:null},o:{spH:'-3.5',tot:'221.5',mlA:'+130',mlH:'-155',prov:'DraftKings'}};
const N={a:'Lakers',h:'Celtics'};
const od=(spH,tot)=>({live:{prov:'DraftKings live',spH,spHo:'-110',spAo:'-110',tot,ov:'-112',un:'-108',mlA:'+150',mlH:'-180'},pre:null});
let L=make(dir);L.start('2026-12-11');
assert.ok(L.game('nba',g,{period:1,detail:'8:00 - 1st',as:10,hs:12},od('-4.5','220.5'),N));
assert.ok(!L.game('nba',g,{period:1,detail:'7:40 - 1st',as:10,hs:12},od('-4.5','220.5'),N)); // nothing moved
assert.ok(L.game('nba',g,{period:1,detail:'7:10 - 1st',as:10,hs:12},od('-5.5','220.5'),N)); // spread moved
assert.ok(L.game('nba',g,{period:1,detail:'6:50 - 1st',as:12,hs:12},od('-5.5','220.5'),N)); // score moved
assert.ok(!L.game('nba',g,{period:1,detail:'x',as:12,hs:12},{live:null},N)); // no live lines
// restart: today's file is read back, so no second "first line" and the final still gets written
L=make(dir);L.start('2026-12-11');assert.strictEqual(L.n,3);
assert.ok(L.final('nba',{...g,a:{score:101},h:{score:99}}));assert.ok(!L.final('nba',{...g,a:{score:101},h:{score:99}}));
let rows=fs.readFileSync(path.join(dir,'2026-12-11.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
assert.strictEqual(rows.length,4);assert.deepStrictEqual(rows[0].pre,{sp_h:'-3.5',tot:'221.5',ml_a:'+130',ml_h:'-155',src:'DraftKings'});
assert.strictEqual(rows[1].pre,undefined);assert.strictEqual(rows[1].sp_h,'-5.5');assert.strictEqual(rows[2].as,12);
assert.deepStrictEqual([rows[3].type,rows[3].as,rows[3].hs],['final',101,99]);
// next day: yesterday is compressed, today stays plain
assert.strictEqual(L.start('2026-12-12'),1);
assert.ok(!fs.existsSync(path.join(dir,'2026-12-11.jsonl')));
const back=zlib.gunzipSync(fs.readFileSync(path.join(dir,'2026-12-11.jsonl.gz'))).toString().trim().split('\n').map(JSON.parse);
assert.deepStrictEqual(back,rows);
L.game('nba',{...g,id:'402'},{period:2,detail:'',as:40,hs:41},od('-1.5','230.5'),N);assert.ok(fs.existsSync(path.join(dir,'2026-12-12.jsonl')));
fs.rmSync(dir,{recursive:true,force:true});console.log('liveodds: ok');
