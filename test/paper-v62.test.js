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
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

console.log('v6.2 paper tests passed');
