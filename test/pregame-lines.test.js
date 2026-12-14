#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Pregame = require('../tools/pregame-lines.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pregame-lines-'));
try {
  const logger = Pregame.make(dir);
  logger.start('2026-09-01');
  const game = { id: '401', st: 'pre', t: new Date(Date.now() + 3600000).toISOString(), a: {}, h: {}, o: { spH: -3, spHo: -110, spAo: -110, tot: 45, ov: -110, un: -110, prov: 'Test Book' } };
  assert.strictEqual(logger.game('nfl', game, { a: 'Away', h: 'Home' }), true);
  assert.strictEqual(logger.game('nfl', game, { a: 'Away', h: 'Home' }), false, 'unchanged line must not be repeated');
  game.o.tot = 46;
  assert.strictEqual(logger.game('nfl', game, { a: 'Away', h: 'Home' }), true);
  const found = Pregame.firstLast(dir, 'nfl', '401');
  assert.strictEqual(found.first.tot, '45');
  assert.strictEqual(found.last.tot, '46');
  assert.strictEqual(logger.start('2026-09-02'), 1);
  assert.strictEqual(fs.existsSync(path.join(dir, '2026-09-01.jsonl')), false);
  assert.strictEqual(fs.existsSync(path.join(dir, '2026-09-01.jsonl.gz')), true);
  assert.strictEqual(Pregame.firstLast(dir, 'nfl', '401').first.tot, '45');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

console.log('pregame line tests passed');
