'use strict';
// Tests for the NFL live win-probability simulator (model/live/).
const assert = require('assert');
const M = require('../model/live/nfl-live-sim.js');
const S = require('../model/live/nfl-pbp-states.js');
const B = require('../model/backtesting/nfl-live-wp.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Fake possession history: every spot in every half/clock/score/field/down,
// with simple outcomes (25% TD, 15% FG, 2% defense TD, rest nothing).
function fakePlays() {
  const rand = M.rng(5), plays = [];
  for (let i = 0; i < 60000; i++) {
    const half = rand() < 0.5 ? 1 : 2, t = Math.floor(rand() * 1800) + 1, yard = Math.floor(rand() * 99) + 1;
    const down = 1 + Math.floor(rand() * 4), diff = Math.floor(rand() * 41) - 20, u = rand();
    const pf = u < 0.25 ? 7 : u < 0.40 ? 3 : 0, pa = u >= 0.40 && u < 0.42 ? 7 : 0;
    const dur = Math.min(t, 60 + Math.floor(rand() * 180));
    plays.push({ half, t, yard, down, togo: 10, diff, pf, pa, dur, endHalf: dur >= t, nextSame: pa > 0, nextYard: 75 });
  }
  return plays;
}
const tables = M.buildTables(fakePlays());
const even = { home: 0, away: 0 };
const opts = { ...M.SIM, n: 3000, sigma: 0, home: 0 };
const st = o => ({ half: 2, t: 600, diff: 0, yard: 75, down: 1, togo: 10, offHome: true, toDef: 3, recv2Home: false, ...o });

test('big lead with seconds left is a near lock', () => {
  assert(M.simulate(tables, st({ t: 10, diff: 28 }), even, opts, M.rng(1)) > 0.99);
  assert(M.simulate(tables, st({ t: 10, diff: -28 }), even, opts, M.rng(1)) < 0.01);
});
test('away view is the mirror image', () => {
  const a = M.simulate(tables, st({ diff: 7 }), even, opts, M.rng(2));
  const b = M.simulate(tables, st({ diff: 7, offHome: false }), even, opts, M.rng(2));
  assert(Math.abs(a - (1 - b)) < 0.04, `${a} vs ${1 - b}`);
});
test('kickoff between equal teams is about 50%', () => {
  const p = M.simulate(tables, st({ half: 1, t: 1800 }), even, opts, M.rng(3));
  assert(Math.abs(p - 0.5) < 0.05, String(p));
});
test('leader with the ball kneels out the clock when the defense has no timeouts', () => {
  assert.strictEqual(M.simulate(tables, st({ t: 80, diff: 1, toDef: 0 }), even, opts, M.rng(4)), 1);
  assert(M.simulate(tables, st({ t: 80, diff: 1, toDef: 3 }), even, opts, M.rng(4)) < 1);
});
test('a better scoring offense raises win chance', () => {
  const base = M.simulate(tables, st({ diff: -4 }), even, opts, M.rng(6));
  const good = M.simulate(tables, st({ diff: -4 }), { home: 0.8, away: 0 }, { ...opts, k: 1 }, M.rng(6));
  assert(good > base + 0.03, `${good} vs ${base}`);
});
test('more uncertainty pulls confident calls toward 50%', () => {
  const sure = M.simulate(tables, st({ diff: 10, t: 1200 }), { home: 0.5, away: -0.5 }, { ...opts, sigma: 0 }, M.rng(7));
  const unsure = M.simulate(tables, st({ diff: 10, t: 1200 }), { home: 0.5, away: -0.5 }, { ...opts, sigma: 1.5 }, M.rng(7));
  assert(unsure < sure, `${unsure} vs ${sure}`);
});
test('team ratings use only earlier games', () => {
  const games = new Map([
    ['g1', { id: 'g1', season: 2020, date: '2020-09-10', home: 'A', away: 'B' }],
    ['g2', { id: 'g2', season: 2020, date: '2020-09-17', home: 'A', away: 'B' }],
  ]);
  const exp = () => 0;
  const d1 = [{ g: 'g1', off: 'A', def: 'B', half: 1, t: 900, yard: 75, diff: 0, ptsFor: 7, ptsAgainst: 0 }];
  const r1 = M.walkRatings(games, d1, exp);
  const r2 = M.walkRatings(games, d1.concat([{ g: 'g2', off: 'A', def: 'B', half: 1, t: 900, yard: 75, diff: 0, ptsFor: 7, ptsAgainst: 0 }]), exp);
  assert.strictEqual(r1.get('g1').home.off, 0);
  assert(r1.get('g2').home.off > 0);
  assert.deepStrictEqual(r1.get('g2'), r2.get('g2'));
});
test('in-game form counts only finished drives', () => {
  const drives = [
    { seq: 0, off: 'A', half: 1, t: 1800, yard: 75, ptsFor: 7, ptsAgainst: 0 },
    { seq: 1, off: 'B', half: 1, t: 1500, yard: 75, ptsFor: 0, ptsAgainst: 0 },
    { seq: 2, off: 'A', half: 1, t: 1200, yard: 75, ptsFor: 7, ptsAgainst: 0 },
  ];
  const f = M.inGameForm(drives, 2, 'A', () => 0, 6);
  assert.strictEqual(f.home, 7 / 7);
  assert.strictEqual(f.away, 0);
});
test('confidence table and stand-in bet return', () => {
  const rows = [{ p: 0.85, y: 1, vhwp: 0.8 }, { p: 0.15, y: 1, vhwp: 0.2 }, { p: 0.55, y: 0.5, vhwp: 0.5 }];
  const h = B.hitTable(rows);
  assert.strictEqual(h.length, 1); assert.strictEqual(h[0].n, 2); assert.strictEqual(h[0].won, 0.5);
  const b = B.betReturn(rows, 0.8);
  assert.strictEqual(b.n, 2);
  assert(Math.abs(b.roi - ((1 / (0.8 * 1.045) - 1) - 1) / 2) < 1e-9);
});
test('csv splitter keeps quoted commas', () => {
  assert.deepStrictEqual(S.splitCsv('a,"b,c",d'), ['a', 'b,c', 'd']);
  assert.strictEqual(S.team('OAK'), 'LV');
});

// Live tool: ESPN summary -> game state (shapes copied from a real Dec 2026 summary).
const L = require('../tools/live-wp-nfl.js');
const espn = {
  header: { competitions: [{ id: '401873122', competitors: [
    { id: '9', homeAway: 'home', score: '20', team: { id: '9', abbreviation: 'GB' } },
    { id: '2', homeAway: 'away', score: '24', team: { id: '2', abbreviation: 'BUF' } }],
    status: { period: 4, displayClock: '5:12', type: { state: 'in', name: 'STATUS_IN_PROGRESS' } } }] },
  pickcenter: [{ spread: 2.5, details: 'BUF -2.5' }],
  drives: { previous: [
    { id: 'd1', team: { abbreviation: 'BUF' }, start: { period: { number: 1 }, clock: { displayValue: '15:00' }, text: 'BUF 25' }, end: {}, result: 'PUNT' },
    { id: 'd2', team: { abbreviation: 'GB' }, start: { period: { number: 1 }, clock: { displayValue: '12:51' }, text: 'GB 42' }, end: {}, result: 'TD' },
    { id: 'd3', team: { abbreviation: 'BUF' }, start: { period: { number: 4 }, clock: { displayValue: '6:00' }, text: 'BUF 30' }, end: {} }],
    current: { id: 'd3' } },
};
const ev = { id: '401873122', competitions: [{ status: espn.header.competitions[0].status, situation: { possession: '2', down: 2, distance: 6, possessionText: 'GB 45', homeTimeouts: 1, awayTimeouts: 3 } }] };
test('ESPN game state is read the right way round', () => {
  const st = L.stateFromEspn(espn, ev);
  assert.strictEqual(st.home, 'GB'); assert.strictEqual(st.away, 'BUF');
  assert.strictEqual(st.offHome, false); assert.strictEqual(st.yard, 45);
  assert.strictEqual(st.diff, 4); assert.strictEqual(st.half, 2); assert.strictEqual(st.t, 312);
  assert.strictEqual(st.toDef, 1); assert.strictEqual(st.spread, -2.5); // BUF (away) favored
  assert.strictEqual(st.drives.length, 2); assert.strictEqual(st.drives[1].ptsFor, 7);
  assert.strictEqual(st.drives[1].yard, 58); assert.strictEqual(st.recv2Home, true);
  assert.strictEqual(L.toEndzone('BUF 35', 'BUF'), 65); assert.strictEqual(L.clockSecs('2:05'), 125);
});
test('live prediction uses the simulator and favors the leader with the ball', () => {
  const st = L.stateFromEspn(espn, ev);
  const ctx = { params: { main: 'spread', picked: { spread: { source: 'spread', k: 1.5, sigma: 1.2, formW: 0.5, home: 0.04 } } }, tables, expected: () => 0 };
  const p = L.predictLive(ctx, st, 2000);
  assert(p < 0.4, String(p)); // home GB trails by 4 late, BUF has the ball
});
console.log(`${passed} tests passed`);
