// Pregame line recorder used by tools/record-picks.js.
// Run the recorder from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   caffeinate -i node tools/record-picks.js
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Leagues whose pregame lines are recorded (paper tracking: v6.2/v6.3 NFL + CFB, league v6.3 NHL, NBA/CBB for later models).
const SPORTS = ['nfl', 'cfb', 'nhl', 'nba', 'cbb', 'mlb'];

function make(dir) {
  const state = { dir, day: '', last: new Map(), n: 0 };
  const file = day => path.join(dir, day + '.jsonl');
  const value = v => v == null || v === '' ? null : String(v);

  function pack(today) {
    let packed = 0, names = [];
    try { names = fs.readdirSync(dir); } catch (_) { return 0; }
    for (const name of names) {
      const match = /^(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(name);
      if (!match || match[1] >= today) continue;
      const source = path.join(dir, name), target = source + '.gz';
      try {
        let bytes = fs.readFileSync(source);
        if (fs.existsSync(target)) bytes = Buffer.concat([zlib.gunzipSync(fs.readFileSync(target)), bytes]);
        const compressed = zlib.gzipSync(bytes, { level: 9 }), temporary = target + '.tmp';
        fs.writeFileSync(temporary, compressed);
        if (!zlib.gunzipSync(fs.readFileSync(temporary)).equals(bytes)) throw new Error('check failed');
        fs.renameSync(temporary, target);
        fs.unlinkSync(source);
        packed++;
      } catch (error) { console.log('pregame lines: could not compress ' + name + ': ' + error.message); }
    }
    return packed;
  }

  function start(day) {
    if (state.day === day) return 0;
    state.day = day; state.n = 0; state.last.clear();
    fs.mkdirSync(dir, { recursive: true });
    try {
      for (const line of fs.readFileSync(file(day), 'utf8').split('\n')) {
        if (!line) continue;
        try {
          const row = JSON.parse(line), key = row.sp + ':' + row.gid;
          state.last.set(key, signature(row)); state.n++;
        } catch (_) {}
      }
    } catch (_) {}
    return pack(day);
  }

  function signature(row) {
    return JSON.stringify([row.sp_h, row.sp_ho, row.sp_ao, row.tot, row.ov, row.un, row.ml_h, row.ml_a]);
  }

  function game(sp, game, names) {
    if (!SPORTS.includes(sp) || !game || game.st !== 'pre' || !game.o) return false;
    if (!Number.isFinite(Date.parse(game.t)) || Date.parse(game.t) <= Date.now()) return false;
    const odds = game.o, row = {
      t: new Date().toISOString(), sp, gid: String(game.id), kickoff: game.t || null,
      away: names && names.a || game.a && (game.a.loc || game.a.name) || null,
      home: names && names.h || game.h && (game.h.loc || game.h.name) || null,
      sp_h: value(odds.spH), sp_ho: value(odds.spHo), sp_ao: value(odds.spAo),
      tot: value(odds.tot), ov: value(odds.ov), un: value(odds.un), ml_h: value(odds.mlH), ml_a: value(odds.mlA), src: odds.prov || null
    };
    if (row.sp_h == null && row.tot == null && row.ml_h == null) return false;
    const key = sp + ':' + row.gid, sig = signature(row);
    if (state.last.get(key) === sig) return false;
    try { fs.appendFileSync(file(state.day), JSON.stringify(row) + '\n'); }
    catch (error) { console.log('pregame lines not saved: ' + error.message); return false; }
    state.last.set(key, sig); state.n++;
    return true;
  }

  return { start, game, pack, file, get n() { return state.n; } };
}

function readRows(dir) {
  let names = [];
  try { names = fs.readdirSync(dir).filter(name => /\.jsonl(?:\.gz)?$/.test(name)).sort(); } catch (_) { return []; }
  const rows = [];
  for (const name of names) {
    try {
      const bytes = fs.readFileSync(path.join(dir, name));
      const text = name.endsWith('.gz') ? zlib.gunzipSync(bytes).toString() : bytes.toString();
      for (const line of text.split('\n')) if (line) { try { rows.push(JSON.parse(line)); } catch (_) {} }
    } catch (_) {}
  }
  return rows.sort((a, b) => String(a.t).localeCompare(String(b.t)));
}

function firstLast(dir, sp, gid) {
  const rows = readRows(dir).filter(row => row.sp === sp && String(row.gid) === String(gid));
  return { first: rows[0] || null, last: rows[rows.length - 1] || null };
}

function latestLines(dir) {
  const latest = new Map();
  for (const row of readRows(dir)) latest.set(row.sp + ':' + row.gid, row);
  return latest;
}

module.exports = { SPORTS, make, readRows, firstLast, latestLines };
