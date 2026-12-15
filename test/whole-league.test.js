const assert = require('assert');
const { parseRec, sortWholeLeague, flattenGroups } = require('../js/shared/whole-league-standings.js');

assert.deepStrictEqual(parseRec('20-5'), { w: 20, l: 5 });
assert.deepStrictEqual(parseRec(''), { w: 0, l: 0 });

const east = [{ name: 'East', rows: [
  { name: 'Celtics', rec: '20-5' }, { name: 'Knicks', rec: '18-7' }, { name: 'Wizards', rec: '5-20' }] },
  { name: 'West', rows: [
  { name: 'Thunder', rec: '21-4' }, { name: 'Lakers', rec: '18-6' }, { name: 'Jazz', rec: '5-21' }] }];
const all = flattenGroups(east);
assert.strictEqual(all.length, 6);
assert.deepStrictEqual(all.map(r => r.name),
  ['Thunder', 'Celtics', 'Lakers', 'Knicks', 'Wizards', 'Jazz']); // wins desc, tie -> fewer losses
assert.strictEqual(all[0].gb, 0);
assert.strictEqual(all[1].gb, 1);   // ((21-20)+(5-4))/2
assert.strictEqual(all[5].gb, 16.5);

// full 30-team sanity: ranks 1..30 unique, sorted by wins
const rows = Array.from({ length: 30 }, (_, i) => ({ name: 'T' + i, rec: (30 - i) + '-' + i }));
const sorted = sortWholeLeague(rows.slice().reverse());
assert.strictEqual(sorted[0].name, 'T0');
assert.strictEqual(sorted[29].name, 'T29');
console.log('whole-league.test.js PASS');
