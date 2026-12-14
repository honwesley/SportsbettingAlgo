#!/usr/bin/env node
// v6.4 pre-registration: the locked spec, the forward-row rules (start line at log time, 24 h lead, lock, kickoff),
// the decision rule, the sample-size formula, Holm, and the recorder's week-ahead lines (fetch stubbed, temp folder).
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const V = require('../model/backtesting/v6.4-prereg.js');

(async () => {
  const { spec, sha256 } = V.loadSpec();
  assert.strictEqual(sha256.length, 64);
  assert.deepStrictEqual(Object.keys(spec.markets), ['nfl_total', 'cfb_spread']);
  assert.ok(spec.markets.nfl_total.stage1_void, 'NFL stage 1 is void (lookahead openers)');

  // forward rows: start line = last line at or before the log time, move to the last line before kickoff
  const H = 3600e3, kick = Date.parse('2027-09-12T17:00:00Z'), iso = t => new Date(t).toISOString(), m = spec.markets.nfl_total;
  const lines = new Map([['1', [
    { t: iso(kick - 120 * H), kickoff: iso(kick), tot: '44.5' },   // older line: the model's features must not be judged against it
    { t: iso(kick - 50 * H), kickoff: iso(kick), tot: '45.5' },    // line when the row was logged
    { t: iso(kick - 1 * H), kickoff: iso(kick), tot: '47' }]]]);
  const base = { gid: '1', model: 'v6.3-ridge', market: 'total', c: 2, line: 44.5, prior_sha: m.prior_sha256 };
  const opts = { now: kick + 5 * H, lockedAt: spec.locked_at, minLeadHours: 24 };
  let [r] = V.forwardRows('nfl_total', m, [{ ...base, t: iso(kick - 48 * H) }], lines, opts);
  assert.strictEqual(r.eligible, true); assert.strictEqual(r.line, 45.5); assert.strictEqual(r.move, 1.5);
  [r] = V.forwardRows('nfl_total', m, [{ ...base, t: iso(kick - 10 * H) }], lines, opts); assert.match(r.why, /24 h/);
  [r] = V.forwardRows('nfl_total', m, [{ ...base, t: '2026-12-14T19:00:00Z' }], lines, opts); assert.match(r.why, /before the lock/);
  [r] = V.forwardRows('nfl_total', m, [{ ...base, t: iso(kick - 48 * H) }], lines, { ...opts, now: kick - H }); assert.match(r.why, /not started/);
  [r] = V.forwardRows('nfl_total', m, [{ ...base, t: iso(kick - 48 * H), prior_sha: 'x' }], lines, opts); assert.match(r.why, /SHA/);
  // CFB: spread move = start - close (home side positive)
  const c = spec.markets.cfb_spread, cl = new Map([['9', [{ t: iso(kick - 72 * H), kickoff: iso(kick), sp_h: '-3' }, { t: iso(kick - 2 * H), kickoff: iso(kick), sp_h: '-4.5' }]]]);
  [r] = V.forwardRows('cfb_spread', c, [{ gid: '9', market: 'spread', correction: 1, line: -3, t: iso(kick - 30 * H), kickoff: iso(kick), prior_sha256: c.prior_sha256 }], cl, opts);
  assert.strictEqual(r.eligible, true); assert.strictEqual(r.move, 1.5);

  // decisions: no early pass, futility at N/2, final at N, cap
  assert.strictEqual(V.decide(100, 400, 0.5, 0.001, 0.05, 0, '2028-02-15'), 'COLLECTING');
  assert.strictEqual(V.decide(200, 400, -0.1, 0.6, 0.05, 0, '2028-02-15'), 'FAIL (futility at N/2)');
  assert.strictEqual(V.decide(400, 400, 0.3, 0.01, 0.05, 0, '2028-02-15'), 'PASS');
  assert.strictEqual(V.decide(400, 400, 0.3, 0.2, 0.05, 0, '2028-02-15'), 'FAIL');
  assert.match(V.decide(100, 400, 0.3, 0.01, 0.05, Date.parse('2028-03-01'), '2028-02-15'), /UNDERPOWERED/);

  // sample size: exact data on a line gives sigma 0 -> N 0; noisy data gives a multiple of 25
  const noisy = Array.from({ length: 400 }, (_, i) => ({ c: (i % 7) - 3, move: 0.4 * ((i % 7) - 3) + ((i * 37) % 11 - 5) / 2 }));
  const n = V.sampleSize(noisy); assert.ok(n.N > 0 && n.N % 25 === 0, 'N ' + n.N);
  const h = V.holm([{ key: 'a', p: 0.01 }, { key: 'b', p: 0.04 }], 0.05);
  assert.strictEqual(h.get('a').pass, true); assert.strictEqual(h.get('b').pass, true); assert.strictEqual(h.get('a').adj, 0.02);

  // recorder week-ahead lines: one stubbed NFL scoreboard, saved into a temp folder
  const R = require('../tools/record-picks.js'), Pregame = require('../tools/pregame-lines.js'); R.boot();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v64-ahead-')), pg = Pregame.make(dir); pg.start('2026-12-14');
  const when = new Date(Date.now() + 5 * 864e5).toISOString(), saved = global.fetch;
  const event = { id: '777', date: when, status: { type: { state: 'pre' } }, competitions: [{ date: when, competitors: [
    { homeAway: 'home', team: { id: '1', abbreviation: 'HOM', displayName: 'Home Team', location: 'Home' } },
    { homeAway: 'away', team: { id: '2', abbreviation: 'AWY', displayName: 'Away Team', location: 'Away' } }],
    odds: [{ provider: { name: 'DraftKings' }, spread: -3.5, overUnder: 44.5, overOdds: -110, underOdds: -110, homeTeamOdds: { moneyLine: -170, spreadOdds: -110 }, awayTeamOdds: { moneyLine: 145, spreadOdds: -110 } }] }] };
  global.fetch = async url => ({ ok: true, json: async () => ({ events: /nfl/.test(url) ? [event] : [] }) });
  try { const added = await R.aheadLines(vmGL(), pg, true); assert.strictEqual(added, 1); } finally { global.fetch = saved; }
  const rows = Pregame.readRows(dir); assert.strictEqual(rows.length, 1); assert.strictEqual(rows[0].sp, 'nfl'); assert.strictEqual(rows[0].tot, '44.5');
  console.log('v6.4 pre-registration tests passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
function vmGL() { return require('vm').runInThisContext('GL'); }
