// Mod-only alerts (tools/mod-signals.js): Strength of Teams priced combos, Muse's listed bets, Line Move bets; no Quarter Pace
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
global.GL={today:()=>'2026-12-16',name:t=>t.abbr,status:()=>''};
const MS=require('../tools/mod-signals.js');
const rows=Array.from({length:30},(_,i)=>({abbr:'T'+i,pct:1-i/30,gp:26}));rows[2].abbr='HOU';rows[29].abbr='MIL';
const games=[{id:'1',st:'pre',t:'2026-12-17T01:30Z',a:{abbr:'MIL'},h:{abbr:'HOU'},o:{tot:228.5}},{id:'2',st:'pre',t:'2026-12-17T01:30Z',a:{abbr:'T12'},h:{abbr:'T13'},o:{tot:220}}];
const lm={games:[{gid:'9',game:'WSH @ BOS',kickoff:'2026-12-17T00:00Z',open_total:218.5,now_total:218.5,predicted_move:-1.8,direction:'under',bet:true,action:'BET UNDER'},{gid:'8',game:'A @ B',kickoff:'2026-12-17T00:00Z',predicted_move:.2,direction:'over',bet:false}]};
const S=MS.signals({day:'2026-12-16',games,rows,lineMove:lm});
assert.ok(S.some(x=>/MIL @ HOU Over 228\.5/.test(x.title)),'Bucks game: Strength of Teams signal');
assert.ok(!S.some(x=>/T12 @ T13/.test(x.title)),'middle v middle: no signal');
assert.ok(S.some(x=>/WSH @ BOS Under \(Line Move\)/.test(x.title))&&!S.some(x=>/A @ B/.test(x.title)),'Line Move bets only');
assert.ok(!S.some(x=>/quarter/i.test(x.strategy)),'no Quarter Pace');
const f=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ms-')),'sent.json'),a=MS.fresh(S,f);assert.strictEqual(a.list.length,S.length);a.mark();
assert.strictEqual(MS.fresh(S,f).list.length,0,'each signal once');
console.log('mod signals ok');
