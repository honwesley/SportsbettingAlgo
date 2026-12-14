// Live replay and CLV harness (tools/replay.js): end-to-end replay of a real finished NBA game (Pelicans at Kings,
// 2026-12-13, ESPN 401910103, with the 21 live-odds lines the recorder logged for it) plus the no-leakage rules.
// Run: node test/replay.test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const RP = require('../tools/replay.js');
const FIX = path.join(__dirname, 'fixtures', 'replay'), GAME = path.join(FIX, 'archive', 'nba', '2026-12-13', '401910103.json.gz'), ODDS = path.join(FIX, 'LiveOdds');
const clone = x => JSON.parse(JSON.stringify(x));
const decision = r => JSON.stringify([r.t, r.per, r.clk, r.as, r.hs, r.final, r.p_model, r.q_t, r.ml_h, r.ml_a, r.p_mkt, r.sig ? [r.sig.side, r.sig.paid, r.sig.ex_t] : null]);

// 1. the real game replays end to end
const rec = RP.loadArchive(GAME), odds = RP.readOdds(ODDS, ['2026-12-13']);
assert.strictEqual(odds.quotes.get('nba:401910103').length, 20);
assert.deepStrictEqual(odds.finals.get('nba:401910103').hs, 110);
const base = RP.replayGame(rec, odds);
const R = base.rows;
assert.ok(!base.info.skipped, 'game replayed');
assert.ok(R.length > 400, 'one row per update: ' + R.length);
assert.strictEqual(R[0].as + R[0].hs, 0, 'starts 0-0');
const last = R[R.length - 1];
assert.strictEqual(last.final, true, 'last update is the end of the game');
assert.deepStrictEqual([last.as, last.hs], [120, 110], 'replay reaches the last play-by-play score');
assert.ok(base.info.warnings.some(w => /final is 122-110/.test(w)), 'play-by-play vs official final mismatch is reported, not hidden');
assert.ok(R.every(r => r.p_model != null && r.p_model >= 0 && r.p_model <= 1), 'probabilities finite and in [0,1]');
assert.strictEqual(last.p_model, 0, 'finished game: the home team (Kings) lost');
assert.ok(R.every(r => r.y === 0), 'outcome label: away won');
for (let i = 1; i < R.length; i++) assert.ok(Date.parse(R[i].t) > Date.parse(R[i - 1].t), 'update times strictly increase');
const quoted = R.filter(r => r.q_t);
assert.ok(quoted.length > 0, 'some updates have a quote');
for (const r of quoted) { assert.ok(Date.parse(r.q_t) <= Date.parse(r.t), 'quote at or before the update'); assert.ok(r.q_age_s <= RP.DEF.maxAge, 'quote within max age') }
assert.ok(R.filter(r => Date.parse(r.t) < Date.parse('2026-12-14T04:06:43Z')).every(r => r.q_t == null), 'no quote before the first logged quote');
assert.ok(R.some(r => r.p_espn != null), 'ESPN win % carried as a benchmark');
assert.strictEqual(R[0].pre, 'liveodds', 'pregame lines from the live-odds pre block');

// 2. quote lookup: at or before, never after; max age enforced
{
  const L = [{ _t: 1000 }, { _t: 2000 }, { _t: 3000 }];
  assert.strictEqual(RP.quoteAt(L, 999, 1e9), null);
  assert.strictEqual(RP.quoteAt(L, 2000, 1e9)._t, 2000);
  assert.strictEqual(RP.quoteAt(L, 2999, 1e9)._t, 2000);
  assert.strictEqual(RP.quoteAt(L, 9000, 5000), null, 'older than max age');
  assert.strictEqual(RP.quoteAt(L, 7000, 5000)._t, 3000);
}

// 3. changing a future quote cannot change an earlier decision
{
  const cut = Date.parse('2026-12-14T04:20:00Z'), o2 = RP.readOdds(ODDS, ['2026-12-13']);
  for (const q of o2.quotes.get('nba:401910103')) if (q._t > cut) { q.ml_h = '-900'; q.ml_a = '+600'; q.hs = 0 }
  const R2 = RP.replayGame(rec, o2).rows;
  const before = (L) => L.filter(r => Date.parse(r.t) < cut).map(decision);
  assert.deepStrictEqual(before(R2), before(R), 'decisions before the cut unchanged');
  assert.notDeepStrictEqual(R2.map(decision), R.map(decision), 'the edit did change later rows (the test bites)');
}

// 4. removing every play after T leaves the updates before T unchanged
{
  const cut = Date.parse('2026-12-14T03:30:00Z'), r2 = clone(rec);
  r2.summary.plays = r2.summary.plays.filter(p => Date.parse(p.wallclock) <= cut);
  const R2 = RP.replayGame(r2, odds).rows.filter(r => Date.parse(r.t) <= cut).map(r => r.p_model);
  assert.ok(R2.length > 100);
  assert.deepStrictEqual(R2, R.filter(r => Date.parse(r.t) <= cut).map(r => r.p_model));
}

// 5. changing the final score changes labels only, never a prediction
{
  const r2 = clone(rec); r2.scoreboard.h.score = '130';
  const R2 = RP.replayGame(r2, odds).rows;
  assert.deepStrictEqual(R2.map(r => r.p_model), R.map(r => r.p_model));
  assert.ok(R2.every(r => r.y === 1), 'labels follow the official final');
}

// 6. gzipped and plain live-odds files give identical rows
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-replay-'));
  fs.writeFileSync(path.join(dir, '2026-12-13.jsonl'), zlib.gunzipSync(fs.readFileSync(path.join(ODDS, '2026-12-13.jsonl.gz'))));
  fs.appendFileSync(path.join(dir, '2026-12-13.jsonl'), '{"t":"2026-12-14T04:1\n');  // a partly written last line is skipped
  const o3 = RP.readOdds(dir, ['2026-12-13']);
  assert.strictEqual(o3.bad, 1, 'broken line counted');
  assert.deepStrictEqual(RP.replayGame(rec, o3).rows, R);
  fs.rmSync(dir, { recursive: true, force: true });
}

// 7. out-of-order wallclock: a state is never published before all of its plays existed
{
  const P = (seq, wc, a, h) => ({ id: 'p' + seq, sequenceNumber: String(seq), period: { number: 1 }, clock: { displayValue: '10:00' }, awayScore: a, homeScore: h, wallclock: wc, type: { text: 'Shot' } });
  const s = RP.states({ plays: [P(1, '2026-12-14T02:00:00Z', 0, 0), P(2, '2026-12-14T02:00:30Z', 2, 0), P(3, '2026-12-14T02:00:10Z', 2, 2), P(4, '2026-12-14T02:01:00Z', 4, 2), { id: 'x', period: { number: 1 } }] });
  assert.strictEqual(s.noClock, 1);
  assert.strictEqual(s.outOfOrder, 1);
  assert.deepStrictEqual(s.list.map(x => [new Date(x.t).toISOString().slice(14, 19), x.as, x.hs]), [['00:00', 0, 0], ['00:30', 2, 2], ['01:00', 4, 2]]);
}

// 8. CLV: the market moves toward the model's side
{
  const o4 = { quotes: new Map(), finals: new Map() }, t0 = Date.parse(R[60].t) - 1000, t1 = Date.parse(R[200].t);
  const q = (t, h, a, as, hs) => ({ t: new Date(t).toISOString(), _t: t, _seq: t, sp: 'nba', gid: '401910103', as, hs, ml_h: h, ml_a: a });
  o4.quotes.set('nba:401910103', [q(t0, '-500', '+400', R[60].as, R[60].hs), q(t1, '+400', '-500', R[200].as, R[200].hs)]);
  const R4 = RP.replayGame(rec, o4, { horizon: 60 }).rows, s = R4[60].sig;
  assert.ok(s, 'model far below a -500 home price: a signal');
  assert.strictEqual(s.side, 'a');
  assert.ok(Math.abs(s.paid - 0.2) < 1e-9, 'paid +400 = 20% with the vig');
  assert.ok(Math.abs(s.clv_close - (0.8333333 / (0.8333333 + 0.2) - 0.2)) < 1e-4, 'CLV vs last quote = fair later minus paid');
  assert.ok(Math.abs(s.clv_h - (0.2 / (0.8333333 + 0.2) - 0.2)) < 1e-4, 'CLV at the horizon (market unchanged yet): minus the vig only');
  assert.strictEqual(s.won, true, 'the away team won');
  const sc = RP.scorecard(R4, [RP.replayGame(rec, o4).info], { horizon: 60 });
  assert.ok(sc.clv.signals > 0 && sc.clv.first_per_game_side.n >= 1);
  // with a 30 s execution delay and no quote in that window, the paid price is the same quote (still live)
  const R5 = RP.replayGame(rec, o4, { delay: 30 }).rows;
  assert.strictEqual(R5[60].sig.ex_t, R4[60].sig.ex_t);
}

// 9. scorecard maths
{
  const s = RP.scores([{ sp: 'x', gid: '1', p: .8, y: 1 }, { sp: 'x', gid: '1', p: .4, y: 0 }, { sp: 'x', gid: '2', p: .5, y: 1 }], 'p');
  assert.strictEqual(s.n, 3); assert.strictEqual(s.games, 2);
  assert.ok(Math.abs(s.brier - (0.04 + 0.16 + 0.25) / 3) < 1e-5);
  assert.ok(Math.abs(s.brier_game_weighted - (0.1 + 0.25) / 2) < 1e-5);
  const c = RP.calibration([{ p: .05, y: 0 }, { p: .07, y: 1 }, { p: .95, y: 1 }], 'p');
  assert.deepStrictEqual(c.map(b => [b.bin, b.n, b.hit]), [['0-10%', 2, .5], ['90-100%', 1, 1]]);
}

// 10. a game without wallclock times is skipped with a reason; the whole run writes a scorecard
{
  const r2 = clone(rec); for (const p of r2.summary.plays) delete p.wallclock;
  assert.strictEqual(RP.replayGame(r2, odds).info.skipped, 'no plays with a wallclock');
  const out = RP.run({ archive: path.join(FIX, 'archive'), odds: ODDS });
  assert.strictEqual(out.scorecard.data.games_replayed, 1);
  assert.strictEqual(out.scorecard.data.rows_with_quote, quoted.filter(r => !r.final).length);
  assert.ok(out.scorecard.win_prob.model_same_rows.n > 0);
  assert.ok(/# Live replay scorecard/.test(RP.markdown(out.scorecard)));
  assert.deepStrictEqual(RP.run({ archive: path.join(FIX, 'archive'), odds: ODDS }).rows, out.rows, 'same inputs, same rows');
}

process.stdout.write('replay: all checks passed\n');
