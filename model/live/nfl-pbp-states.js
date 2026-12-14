'use strict';
// Live win-probability data: turns nflverse play-by-play into
//  - plays: one row per scrimmage play (the game state before the snap) plus
//    what happened from that play until the next possession started
//  - drives: one row per possession, for team scoring-ability ratings
//  - games: final score, pregame line, home/away
// Plain Node, no packages. Reads data/raw/nflverse/nfl/<season>/pbp.csv.gz.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..', '..');
const BASE = path.join(ROOT, 'data', 'raw', 'nflverse', 'nfl');
// nflverse pbp uses today's codes; keep one code per franchise.
const TEAM = { OAK: 'LV', SD: 'LAC', STL: 'LA', LAR: 'LA', JAC: 'JAX' };
const team = c => TEAM[c] || c;

function splitCsv(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}
const num = v => (v === '' || v === 'NA' || v == null ? null : Number(v));

const WANT = ['game_id', 'season', 'season_type', 'week', 'home_team', 'away_team', 'posteam', 'defteam',
  'yardline_100', 'half_seconds_remaining', 'game_seconds_remaining', 'game_half', 'qtr', 'down', 'ydstogo',
  'play_type', 'posteam_score', 'defteam_score', 'posteam_timeouts_remaining', 'defteam_timeouts_remaining',
  'fixed_drive', 'home_score', 'away_score', 'spread_line', 'total_line', 'wp', 'vegas_home_wp', 'home_wp',
  'home_opening_kickoff', 'game_date'];

function readSeason(season, base = BASE) {
  const file = path.join(base, String(season), 'pbp.csv.gz');
  if (!fs.existsSync(file)) return [];
  const text = zlib.gunzipSync(fs.readFileSync(file)).toString('utf8');
  let start = 0, end = text.indexOf('\n');
  const head = splitCsv(text.slice(0, end).replace(/\r$/, ''));
  const idx = WANT.map(k => head.indexOf(k));
  const rows = [];
  while (end !== -1 && end < text.length) {
    start = end + 1; end = text.indexOf('\n', start);
    const line = text.slice(start, end === -1 ? text.length : end).replace(/\r$/, '');
    if (!line) continue;
    const f = splitCsv(line), r = {};
    for (let i = 0; i < WANT.length; i++) r[WANT[i]] = idx[i] < 0 ? '' : f[idx[i]];
    rows.push(r);
  }
  return rows;
}

// Builds plays/drives/games for one season's rows.
function buildSeason(rows) {
  const games = new Map(), plays = [], drives = [];
  const byGame = new Map();
  for (const r of rows) { if (!byGame.has(r.game_id)) byGame.set(r.game_id, []); byGame.get(r.game_id).push(r); }
  for (const [gid, list] of byGame) {
    const r0 = list[0];
    const home = team(r0.home_team), away = team(r0.away_team);
    const hs = num(r0.home_score), as = num(r0.away_score);
    if (hs == null || as == null) continue;
    // Who receives the 2nd-half kickoff: whoever did not get the opening kickoff.
    const hok = num(r0.home_opening_kickoff);
    const g = { id: gid, season: num(r0.season), week: num(r0.week), type: r0.season_type, date: r0.game_date,
      home, away, hs, as, spread: num(r0.spread_line), total: num(r0.total_line),
      recv2: hok == null ? null : (hok === 1 ? away : home), playIdx: [], driveIdx: [] };
    games.set(gid, g);
    // Possession segments in order (fixed_drive numbers).
    const segs = [];
    for (const r of list) {
      const fd = num(r.fixed_drive); if (fd == null || !r.posteam) continue;
      const half = r.game_half === 'Half1' ? 1 : r.game_half === 'Half2' ? 2 : 3;
      let s = segs[segs.length - 1];
      if (!s || s.fd !== fd) { s = { fd, off: team(r.posteam), half, rows: [] }; segs.push(s); }
      s.rows.push(r);
    }
    // Score at start of each segment, in the offense's view, from the first row with scores.
    const startScore = s => { for (const r of s.rows) { const a = num(r.posteam_score), b = num(r.defteam_score); if (a != null && b != null && team(r.posteam) === s.off) return { home: s.off === home ? a : b, away: s.off === home ? b : a }; } return null; };
    const scores = segs.map(startScore);
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i]; if (s.half === 3) continue; // overtime handled as a coin flip with a lean
      const sc = scores[i]; if (!sc) continue;
      // Next possession start (or final score if none follows in regulation).
      let j = i + 1; while (j < segs.length && !scores[j]) j++;
      const next = j < segs.length ? segs[j] : null;
      const nsc = next ? scores[j] : { home: hs, away: as };
      const nextInHalf = next && next.half === s.half;
      const scrim = s.rows.filter(r => r.down !== '' && r.down !== 'NA' && num(r.yardline_100) != null && num(r.half_seconds_remaining) != null && ['run', 'pass', 'punt', 'field_goal', 'qb_kneel', 'qb_spike', 'no_play'].includes(r.play_type));
      if (!scrim.length) continue;
      const nextFirst = nextInHalf ? next.rows.find(r => r.down !== '' && r.down !== 'NA' && num(r.yardline_100) != null) : null;
      const nextT = nextInHalf ? num((next.rows.find(r => num(r.half_seconds_remaining) != null) || {}).half_seconds_remaining) : 0;
      const offHome = s.off === home;
      const gainFor = offHome ? (nsc.home - sc.home) : (nsc.away - sc.away);
      const gainAgainst = offHome ? (nsc.away - sc.away) : (nsc.home - sc.home);
      const nextSame = next ? next.off === s.off : null;
      const nextYard = nextFirst ? num(nextFirst.yardline_100) : null;
      const first = scrim[0];
      const t0 = num(first.half_seconds_remaining);
      drives.push({ g: gid, seq: i, season: g.season, week: g.week, off: s.off, def: offHome ? away : home, home: offHome,
        half: s.half, t: t0, yard: num(first.yardline_100), diff: offHome ? sc.home - sc.away : sc.away - sc.home,
        ptsFor: gainFor, ptsAgainst: gainAgainst });
      for (const r of scrim) {
        const t = num(r.half_seconds_remaining), a = num(r.posteam_score), b = num(r.defteam_score);
        if (a == null || b == null) continue;
        // Points from this snap until the next possession starts (offense view).
        const pf = offHome ? (nsc.home - (offHome ? a : b)) : (nsc.away - a);
        const pa = offHome ? (nsc.away - b) : (nsc.home - b);
        plays.push({ g: gid, seq: i, season: g.season, week: g.week, off: s.off, def: offHome ? away : home, home: offHome,
          half: s.half, t, gt: num(r.game_seconds_remaining), qtr: num(r.qtr), yard: num(r.yardline_100), down: num(r.down), togo: num(r.ydstogo),
          diff: a - b, toOff: num(r.posteam_timeouts_remaining), toDef: num(r.defteam_timeouts_remaining),
          pf: Math.max(0, pf), pa: Math.max(0, pa),
          dur: nextInHalf ? Math.max(0, t - nextT) : t, endHalf: !nextInHalf,
          nextSame: nextInHalf ? nextSame : null, nextYard: nextInHalf ? (nextYard == null ? 75 : nextYard) : null,
          wp: num(r.wp), vhwp: num(r.vegas_home_wp), hwp: num(r.home_wp), first: r === first });
      }
    }
  }
  return { games, plays, drives };
}

function load(seasons, base = BASE) {
  const all = { games: new Map(), plays: [], drives: [] };
  for (const y of seasons) {
    const s = buildSeason(readSeason(y, base));
    for (const [k, v] of s.games) all.games.set(k, v);
    for (const p of s.plays) all.plays.push(p);
    for (const d of s.drives) all.drives.push(d);
  }
  return all;
}

module.exports = { load, buildSeason, readSeason, splitCsv, team, BASE };
