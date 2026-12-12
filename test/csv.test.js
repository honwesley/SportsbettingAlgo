// Bet history CSV (js/core/bets.js): Export CSV then Import CSV gives back the same bets, a hand-made CSV
// with just bet / price / stake works, and importing the same file twice adds nothing new. Run: node test/csv.test.js
const assert=require('assert');const {BT}=require('../js/core/bets.js');
// a quoted field can hold commas, quotes and line breaks
assert.deepStrictEqual(BT.parseCsv('a,b\n"x, ""y""\nz",2\n'),[['a','b'],['x, "y"\nz','2']]);
// round trip: every column the site needs travels in the data column
const bets=[{id:'b1',at:'2026-12-01T18:00:00.000Z',sp:'nba',away:'LAL',home:'BOS',label:'BOS -3.5',listed:.55,cost:.56,stake:100,mdl:true},
 {id:'b2',at:'2026-12-02T18:00:00.000Z',sp:'nfl',away:'SEA',home:'SF',label:'SEA ML',listed:.4,cost:.41,stake:50,mdl:false,res:'win',pnl:72,setAt:'2026-12-02T22:00:00.000Z'}];
let r=BT.fromCsv(BT.csv(bets));assert.strictEqual(r.bets.length,2);assert.strictEqual(r.skipped,0);
assert.deepStrictEqual(r.bets.map(b=>[b.id,b.label,b.stake,b.cost,b.res||'']),[['b1','BOS -3.5',100,.56,''],['b2','SEA ML',50,.41,'win']]);
// hand-made CSV: American odds or a 0-1 price; a row without a price or stake is skipped
const mine='Bet,Price,Stake,League,Date\n"Lakers ML",-150,"$1,000",nba,2026-12-01\nCeltics -3.5,0.55,50,NBA,2026-12-02\nNo price,,10,nba,2026-12-03\n';
r=BT.fromCsv(mine);assert.strictEqual(r.bets.length,2);assert.strictEqual(r.skipped,1);
assert.strictEqual(r.bets[0].stake,1000);assert.ok(Math.abs(r.bets[0].cost-.6)<1e-9);assert.strictEqual(r.bets[1].sp,'nba');
// the same file twice gives the same ids, so merging it again adds nothing
const again=BT.fromCsv(mine);assert.deepStrictEqual(again.bets.map(b=>b.id),r.bets.map(b=>b.id));
assert.strictEqual(BT.merge(r.bets,[],again.bets,[]).bets.length,2);
assert.deepStrictEqual(BT.fromCsv(''),{bets:[],skipped:0,rows:0});
console.log('csv: ok');
