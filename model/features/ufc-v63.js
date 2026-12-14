#!/usr/bin/env node
// MMA (UFC) v6.3 rows for model/backtesting/league-v6.3.js, from the free dataset at github.com/jansen88/ufc-data
// (data/complete_ufc_data.csv copied to data/raw/ufc/): every UFC fight since 1994 from UFCStats, with betting odds from
// betmma.tips for about Nov 2014 - Dec 2023 (one decimal price per fighter, no opening line).
// The market is oriented favourite = "home": p = favourite's no-vig probability, outcome = favourite won.
// Features use only earlier cards: fighter Elo, UFC experience, layoff, streak, age, reach and height.
// The dataset's career stat columns (strikes per minute etc.) are scraped snapshots AFTER the fight: never used (leakage).
//   node model/features/ufc-v63.js      -> data/features/mma-v63.json
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const E = require('../backtesting/league-v6.3.js');

function finite(v) { return typeof v === 'number' && isFinite(v); }
function num(v) { if (v === '' || v == null || v === 'nan') return NaN; const x = Number(v); return finite(x) ? x : NaN; }
function days(a, b) { return (Date.parse(b) - Date.parse(a)) / 864e5; }

function newState() { return { elo: new Map(), fights: new Map(), last: new Map(), streak: new Map(), info: new Map() }; }
function features(s, fav, dog, date) {
  const info = n => s.info.get(n) || {}, age = n => { const d = info(n).dob; return d ? days(d, date) / 365.25 : NaN; };
  const layoff = n => s.last.has(n) ? Math.min(3, days(s.last.get(n), date) / 365) : 0;
  const diff = (a, b, scale, fallback = 0) => finite(a) && finite(b) ? (a - b) / scale : fallback;
  const fa = s.fights.get(fav) || 0, da = s.fights.get(dog) || 0;
  return {
    elo_diff: ((s.elo.get(fav) ?? 1500) - (s.elo.get(dog) ?? 1500)) / 100,
    exp_diff: Math.log1p(fa) - Math.log1p(da),
    debut_fav: fa === 0 ? 1 : 0, debut_dog: da === 0 ? 1 : 0,
    layoff_fav: layoff(fav), layoff_dog: layoff(dog),
    streak_diff: Math.max(-5, Math.min(5, s.streak.get(fav) || 0)) - Math.max(-5, Math.min(5, s.streak.get(dog) || 0)),
    age_diff: diff(age(fav), age(dog), 5), reach_diff: diff(info(fav).reach, info(dog).reach, 10), height_diff: diff(info(fav).height, info(dog).height, 10)
  };
}
function learn(s, winner, loser, draw, date) {
  const ew = s.elo.get(winner) ?? 1500, el = s.elo.get(loser) ?? 1500, exp = 1 / (1 + Math.pow(10, (el - ew) / 400));
  const k = 40 / Math.sqrt(1 + Math.min(s.fights.get(winner) || 0, s.fights.get(loser) || 0) / 5), d = k * ((draw ? 0.5 : 1) - exp);
  s.elo.set(winner, ew + d); s.elo.set(loser, el - d);
  for (const n of [winner, loser]) { s.fights.set(n, (s.fights.get(n) || 0) + 1); s.last.set(n, date); }
  if (!draw) { const w = s.streak.get(winner) || 0, l = s.streak.get(loser) || 0; s.streak.set(winner, w > 0 ? w + 1 : 1); s.streak.set(loser, l < 0 ? l - 1 : -1); }
}

function build(file = path.join(C.DATA, 'raw', 'ufc', 'complete_ufc_data.csv')) {
  const fights = C.readCsv(file).sort((a, b) => a.event_date.localeCompare(b.event_date)), s = newState(), rows = [];
  for (const r of fights) for (const side of ['fighter1', 'fighter2']) { // static traits only (date of birth, height, reach)
    const n = r[side]; if (!n || s.info.has(n)) continue;
    s.info.set(n, { dob: /^\d{4}-\d\d-\d\d$/.test(r[side + '_dob']) ? r[side + '_dob'] : null, height: num(r[side + '_height']), reach: num(r[side + '_reach']) });
  }
  for (let i = 0; i < fights.length;) {
    let j = i; while (j < fights.length && fights[j].event_date === fights[i].event_date) j++;
    const card = fights.slice(i, j);
    for (const r of card) {
      const fav = r.favourite, dog = r.underdog, fo = num(r.favourite_odds), uo = num(r.underdog_odds);
      if (!fav || !dog || fav === 'nan' || dog === 'nan' || !finite(fo) || !finite(uo) || fo <= 1 || uo <= 1) continue;
      if (![r.fighter1, r.fighter2].includes(fav) || ![r.fighter1, r.fighter2].includes(dog) || fav === dog) continue;
      const sum = 1 / fo + 1 / uo; if (sum < 0.99 || sum > 1.15) continue;
      const pa = E.decimalToAmerican(fo), pb = E.decimalToAmerican(uo), result = r.outcome === 'fighter1' ? r.fighter1 : null;
      const outcome = r.outcome === 'Draw' || r.outcome === 'No contest' ? NaN : result === fav ? 1 : 0;
      rows.push({ id: 'mma:' + r.event_date + ':' + fav + ' vs ' + dog, season: Number(r.event_date.slice(0, 4)), date: r.event_date + 'T00:00:00Z', block: r.event_date, home: fav, away: dog, completed: true,
        markets: { ml: { close_p: (1 / fo) / sum, open_p: NaN, close_price_home: pa, close_price_away: pb, outcome } }, f: features(s, fav, dog, r.event_date) });
    }
    for (const r of card) { if (!r.fighter1 || !r.fighter2) continue; if (r.outcome === 'No contest') continue; learn(s, r.fighter1, r.fighter2, r.outcome === 'Draw', r.event_date); }
    i = j;
  }
  return { rows, state: s };
}

function main() {
  const { rows } = build(), out = E.featureFile('mma'); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ league: 'mma', source: 'jansen88/ufc-data (UFCStats + betmma.tips)', built_at: new Date().toISOString(), rows }));
  console.log('mma: ' + rows.length + ' fights with odds -> ' + out);
}
module.exports = { build, features, learn, newState };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
