// Finished-game archive: path safety, Pacific game date, gzip payload and idempotence.
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib');
const A=require('../tools/game-archive.js'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-archive-'));
let calls=0;const summary={header:{competitions:[]},plays:[{id:'p1'}],pickcenter:[{spread:-3.5,overUnder:221.5}]};
const archive=A.make(dir,async()=>{calls++;return{ok:true,status:200,json:async()=>summary}});
(async()=>{
 assert.strictEqual(A.pacificDay('2026-12-15T07:30:00Z'),'2026-12-14');
 const game={id:'401/unsafe',t:'2026-12-15T07:30:00Z',st:'post',a:{score:101},h:{score:104}};
 let r=await archive.game('nba',game,'https://example.test/summary');assert.strictEqual(r.status,'saved');assert.strictEqual(calls,1);
 assert.ok(r.file.endsWith(path.join('nba','2026-12-14','401_unsafe.json.gz')));
 const saved=JSON.parse(zlib.gunzipSync(fs.readFileSync(r.file)));assert.deepStrictEqual(saved.summary,summary);assert.strictEqual(saved.scoreboard.h.score,104);
 r=await archive.game('nba',game,'https://example.test/summary');assert.strictEqual(r.status,'exists');assert.strictEqual(calls,1);
 assert.strictEqual((await archive.game('',game,'x')).status,'invalid');
 fs.rmSync(dir,{recursive:true,force:true});process.stdout.write('game archive: all checks passed\n');
})().catch(e=>{process.stdout.write(String(e&&e.stack||e)+'\n');process.exit(1)});
