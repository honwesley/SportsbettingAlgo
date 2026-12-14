#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Paper = require('../tools/paper-v62.js');
const Confirm = require('../model/backtesting/v6.2-confirm.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-v62-')), file = path.join(dir, 'paper.jsonl');
try {
  const base = { t: '2026-09-01T00:00:00Z', sp: 'nfl', gid: '401', market: 'total', side: 'ov', line: 45, price: -110, model_p: 0.56, c: 2, prereg_sha: Confirm.preregHash() };
  assert.strictEqual(Paper.appendUnique(file, [base, Object.assign({}, base, { line: 46 })]).length, 1);
  assert.strictEqual(Paper.appendUnique(file, [Object.assign({}, base, { side: 'un' })]).length, 0);
  assert.strictEqual(Paper.readLog(file).length, 1, 'log is append-only and unique by game/market');

  const game = { completed: true, kickoff_utc: '2026-09-02T00:00:00Z', total_points: 48, margin_home: 7 };
  assert.strictEqual(Paper.settlePaperBet(base, game), 'win');
  const report = Paper.reportMarket('nfl-totals', [base], new Map([['401', game]]), [
    { t: '2026-09-01T12:00:00Z', sp: 'nfl', gid: '401', tot: '46' },
    { t: '2026-09-02T01:00:00Z', sp: 'nfl', gid: '401', tot: '44' }
  ]);
  assert.strictEqual(report.bets, 1);
  assert.strictEqual(report.wins, 1);
  assert.strictEqual(report.losses, 0);
  assert.strictEqual(report.pushes, 0);
  assert.strictEqual(report.clv.mean, 1, 'CLV uses the last line before kickoff');
  assert.strictEqual(report.verdict, 'confirmed');

  assert.strictEqual(Confirm.clvPoints('total', 'un', 45, 43), 2);
  assert.strictEqual(Confirm.clvPoints('spread', 'spH', -3, -4), 1);
  assert.strictEqual(Confirm.clvPoints('spread', 'spA', -3, -2), 1);

  // the site's copy (model/reports/paper-v62.json): per-pick line history, closing line and CLV, and the market record
  const lines = [
    { t: '2026-09-01T12:00:00Z', sp: 'nfl', gid: '401', tot: '45', away: 'Bears', home: 'Packers', kickoff: '2026-09-02T00:00:00Z' },
    { t: '2026-09-01T18:00:00Z', sp: 'nfl', gid: '401', tot: '46.5', away: 'Bears', home: 'Packers', kickoff: '2026-09-02T00:00:00Z' },
    { t: '2026-09-02T01:00:00Z', sp: 'nfl', gid: '401', tot: '40', away: 'Bears', home: 'Packers', kickoff: '2026-09-02T00:00:00Z' }
  ];
  const finished = Object.assign({ away_score: 20, home_score: 28 }, game);
  const pick = Paper.pickDetail(base, finished, lines, Date.parse('2026-09-03T00:00:00Z'));
  assert.deepStrictEqual(pick.history.map(row => row[1]), [45, 46.5], 'history stops at kickoff and keeps only changes');
  assert.strictEqual(pick.latest, 46.5);
  assert.strictEqual(pick.clv, 1.5, 'an Over logged at 45 that closes at 46.5 is +1.5');
  assert.strictEqual(pick.result, 'win');
  assert.deepStrictEqual(pick.final, { away: 20, home: 28 });
  assert.strictEqual(pick.home, 'Packers');
  const upcoming = Paper.pickDetail(Object.assign({}, base, { gid: '402' }), undefined,
    [{ t: '2026-09-01T12:00:00Z', sp: 'nfl', gid: '402', tot: '44', kickoff: '2026-09-10T00:00:00Z' }], Date.parse('2026-09-03T00:00:00Z'));
  assert.strictEqual(upcoming.result, null);
  assert.strictEqual(upcoming.started, false);
  assert.strictEqual(upcoming.clv, -1, 'before kickoff CLV is the move so far');
  const summary = Paper.buildSummary([base, Object.assign({}, base, { gid: '402' })], lines.concat(
    [{ t: '2026-09-01T12:00:00Z', sp: 'nfl', gid: '402', tot: '44', kickoff: '2026-09-10T00:00:00Z' }]),
    { nfl: new Map([['401', finished]]), cfb: new Map() }, Date.parse('2026-09-03T00:00:00Z'));
  assert.strictEqual(summary.format, 'sports-algo-paper');
  const nfl = summary.markets.find(row => row.id === 'nfl-totals');
  assert.strictEqual(nfl.logged, 2);
  assert.strictEqual(nfl.settled, 1);
  assert.strictEqual(nfl.wins, 1);
  assert.strictEqual(nfl.clv.mean, 1.5);
  assert.strictEqual(nfl.open_move, -1);
  assert.strictEqual(summary.picks[0].gid, '402', 'latest kickoff first');
  JSON.parse(JSON.stringify(summary));
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

console.log('v6.2 paper tests passed');
