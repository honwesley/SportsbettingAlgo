// The F1 season page's numbers (js/core/f1season.js) from a made-up 4-round season in Jolpica's format
// (test/fixtures/f1season.json): round 2 a sprint weekend, Lawson and Tsunoda swap teams after round 2,
// round 4 still to run. Run: node test/f1season.test.js
const assert=require('assert'),{F1S}=require('../js/core/f1season.js'),F=require('./fixtures/f1season.json');
const S=F1S.build(F.sch,F.res,F.spr,Date.parse('2026-04-01T00:00Z'));
assert.strictEqual(S.year,2026);assert.strictEqual(S.rounds.length,4);assert.strictEqual(S.done.length,3);assert.strictEqual(S.over,false);
assert.strictEqual(S.next.r,4);assert.ok(S.rounds[1].sprint&&!S.rounds[0].sprint);
assert.deepStrictEqual(S.rounds[1].ses.map(s=>s.name),['Practice 1','Sprint Qualifying','Sprint','Qualifying','Race']);
// running totals, race + sprint
assert.deepStrictEqual(S.cum.d.max_verstappen,[18,51,69]);assert.deepStrictEqual(S.cum.d.norris,[25,50,62]);
assert.deepStrictEqual(S.cum.d.perez,[0,11,11]);
assert.deepStrictEqual(S.cum.t.red_bull,[30,83,116]);assert.deepStrictEqual(S.cum.t.mclaren,[40,83,120]);assert.deepStrictEqual(S.cum.t.rb,[10,35,45]);
// the championship after each round
assert.deepStrictEqual(S.stand[0].d,['norris','max_verstappen','piastri','lawson','tsunoda','perez']);
assert.deepStrictEqual(S.stand[2].d,['max_verstappen','norris','piastri','lawson','tsunoda','perez']);
assert.deepStrictEqual(S.pos.d.max_verstappen,[2,1,1]);assert.deepStrictEqual(S.stand[2].t,['mclaren','red_bull','rb']);
const a=F1S.after(S,1,'d');assert.deepStrictEqual(a[0],{id:'max_verstappen',pts:51,pos:1,was:2,gain:33,wins:1});
assert.strictEqual(F1S.after(S,2,'t')[0].wins,2);assert.deepStrictEqual(F1S.after(S,-1),[]);
// team changes: the latest team, and every team raced for
assert.strictEqual(S.drivers.get('lawson').team,'rb');assert.deepStrictEqual(S.drivers.get('lawson').teams,['red_bull','rb']);
assert.strictEqual(S.drivers.get('tsunoda').team,'red_bull');
// a driver's season
const v=F1S.driver(S,'max_verstappen');
assert.deepStrictEqual([v.place,v.pts,v.starts,v.wins,v.pods,v.poles,v.fl,v.dnf,v.best,v.sprPts,v.inPts],[1,69,3,1,3,2,1,0,1,8,3]);
assert.strictEqual(v.avgFin.toFixed(2),'1.67');assert.deepStrictEqual(v.h2h,{race:[3,0],quali:[3,0],mate:'lawson'});
assert.strictEqual(v.rows.length,4);assert.ok(v.rows[3].up);assert.deepStrictEqual(v.rows.slice(0,3).map(r=>r.pts),[18,33,18]);
const p=F1S.driver(S,'perez');assert.strictEqual(p.dnf,2);assert.strictEqual(F1S.finTxt(p.rows[0].x),'DNF');assert.strictEqual(p.rows[2].x.grid,0);
assert.strictEqual(F1S.driver(S,'norris').fl,1);assert.strictEqual(F1S.driver(S,'nobody'),null);
// finding a driver however the link names them
for(const q of['VER','ver','max_verstappen','Max Verstappen','33','Verstappen'])assert.strictEqual(F1S.find(S,q).id,'max_verstappen',q);
assert.strictEqual(F1S.find(S,'Sergio Perez').id,'perez');assert.strictEqual(F1S.find(S,'Pérez').id,'perez');assert.strictEqual(F1S.find(S,'Hamilton'),null);
// drawing: links to drivers, the chart, the calendar
const h=F1S.driverHTML(S,'lawson');assert.ok(h.includes('Liam Lawson')&&h.includes('also Red Bull')&&h.includes('Race by race'));
assert.ok(F1S.calendarHTML(S).includes('f1.html?y=2026&d=norris')&&F1S.calendarHTML(S).includes('Weekend times'));
const c=F1S.chart(S,S.stand[2].d,'d');assert.strictEqual((c.match(/<polyline/g)||[]).length,6);assert.ok(c.includes('stroke-dasharray'));
assert.ok(F1S.tableHTML(S,2,'t').includes('McLaren'));
// a season with nothing run yet
const E=F1S.build(F.sch,[],[],Date.parse('2026-01-01T00:00Z'));assert.strictEqual(E.done.length,0);assert.strictEqual(E.next.r,1);assert.ok(F1S.chart(E,[],'d').includes('No races'));
// Jolpica's 100-row pages: one race split across two pages is put back together
(async()=>{const big=F.res[0],half=Math.ceil(big.Results.length/2),pg=[{...big,Results:big.Results.slice(0,half)},{...big,Results:big.Results.slice(half)}];let calls=0;
 global.fetch=async u=>{const off=+new URL(u).searchParams.get('offset');calls++;return{ok:true,json:async()=>({MRData:{total:'150',RaceTable:{Races:[pg[off/100]]}}})}};
 const r=await F1S.pages('2026/results');assert.strictEqual(calls,2);assert.strictEqual(r.length,1);assert.strictEqual(r[0].Results.length,big.Results.length);
 console.log('f1season: all checks passed')})().catch(e=>{console.error(e);process.exit(1)});
