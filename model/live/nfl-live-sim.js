'use strict';
// NFL live win probability by drive simulation.
// From any moment in a game, play out the rest of the game possession by
// possession many times. Each possession's result (TD / FG / nothing / the
// defense scores) and how much clock it burns are drawn from real NFL
// possessions that started in the same spot (half, clock, score, field
// position, down), then tilted by how good THIS offense is at scoring and how
// good THIS defense is at stopping drives. Win % = share of simulated games won.
//
// Team scoring ability = points per drive above league average for the same
// field position and clock, built only from games already played (walk-forward).

// ---------- buckets ----------
const tBucket = t => (t > 900 ? 0 : t > 600 ? 1 : t > 300 ? 2 : t > 120 ? 3 : 4);
const dBucket = d => (d <= -9 ? 0 : d <= -4 ? 1 : d < 0 ? 2 : d === 0 ? 3 : d <= 3 ? 4 : d <= 8 ? 5 : 6);
const dCoarse = d => (d < 0 ? 0 : d === 0 ? 1 : 2);
const yBucket = y => (y <= 20 ? 0 : y <= 40 ? 1 : y <= 60 ? 2 : y <= 80 ? 3 : 4);
const downBucket = (down, togo) => (down === 1 ? 0 : down === 2 ? 1 : down === 3 ? (togo <= 3 ? 2 : 3) : 4);
const cat = r => (r.pf >= 6 ? 0 : r.pf >= 3 ? 1 : r.pa > 0 ? 2 : 3); // TD, FG, defense scores, nothing
const KEYS = [
  (h, t, d, y, dn) => `${h}|${t}|${d}|${y}|${dn}`,
  (h, t, d, y, dn) => `${h}|${t}|c${dCoarse(d)}|${y}|${dn}`,
  (h, t, d, y, dn) => `${h}|${t}|x|${y}|${dn}`,
  (h, t, d, y, dn) => `${h}|${t}|x|${y}|x`,
  (h, t) => `${h}|${t}|x|x|x`,
];
const MIN_N = 60;

// ---------- possession tables ----------
// plays: rows from nfl-pbp-states.js. Returns lookup(state) -> bucket.
function buildTables(plays) {
  const maps = KEYS.map(() => new Map());
  for (const r of plays) {
    if (r.half > 2) continue;
    const h = r.half, t = tBucket(r.t), d = r.diff, y = yBucket(r.yard), dn = downBucket(r.down, r.togo);
    const c = cat(r);
    const rec = { pf: r.pf, pa: r.pa, dur: r.dur, endHalf: r.endHalf, nextSame: r.nextSame, nextYard: r.nextYard };
    for (let i = 0; i < KEYS.length; i++) {
      const k = KEYS[i](h, t, i === 0 ? dBucket(d) : d, y, dn);
      let b = maps[i].get(k);
      if (!b) { b = { n: 0, recs: [[], [], [], []] }; maps[i].set(k, b); }
      b.n++; b.recs[c].push(rec);
    }
  }
  for (const m of maps) for (const b of m.values()) b.p = b.recs.map(a => a.length / b.n);
  const cache = new Map();
  function lookup(half, t, diff, yard, down, togo) {
    const h = half, tb = tBucket(t), y = yBucket(yard), dn = downBucket(down, togo);
    const ck = `${h}|${tb}|${dBucket(diff)}|${y}|${dn}`;
    let b = cache.get(ck);
    if (b) return b;
    for (let i = 0; i < KEYS.length; i++) {
      b = maps[i].get(KEYS[i](h, tb, i === 0 ? dBucket(diff) : diff, y, dn));
      if (b && b.n >= MIN_N) break;
    }
    cache.set(ck, b); return b;
  }
  return { lookup, size: plays.length };
}

// League-average net points per drive by (half, clock, field position):
// the yardstick for team ratings.
function expectedTable(drives) {
  const m = new Map();
  for (const d of drives) { const k = `${d.half}|${tBucket(d.t)}|${yBucket(d.yard)}`; const e = m.get(k) || { s: 0, n: 0 }; e.s += d.ptsFor - d.ptsAgainst; e.n++; m.set(k, e); }
  return (half, t, yard) => { const e = m.get(`${half}|${tBucket(t)}|${yBucket(yard)}`); return e && e.n ? e.s / e.n : 0; };
}

// ---------- team scoring ability (walk-forward) ----------
const RATING = { gameDecay: 0.93, seasonCarry: 0.45, prior: 25 };
// games: Map from nfl-pbp-states; drives: all drives. Returns Map gameId -> {home:{off,def}, away:{off,def}} BEFORE that game.
function walkRatings(games, drives, expected, opt = RATING) {
  const byGame = new Map();
  for (const d of drives) { if (!byGame.has(d.g)) byGame.set(d.g, []); byGame.get(d.g).push(d); }
  const order = [...games.values()].sort((a, b) => a.season - b.season || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || a.id.localeCompare(b.id));
  const acc = new Map(); // team -> {os, ow, ds, dw, season}
  const get = t => { let a = acc.get(t); if (!a) { a = { os: 0, ow: 0, ds: 0, dw: 0, season: null }; acc.set(t, a); } return a; };
  const rate = a => ({ off: a.os / (a.ow + opt.prior), def: a.ds / (a.dw + opt.prior), n: a.ow });
  const snap = new Map();
  for (const g of order) {
    for (const t of [g.home, g.away]) { const a = get(t); if (a.season !== g.season) { if (a.season != null) { a.os *= opt.seasonCarry; a.ow *= opt.seasonCarry; a.ds *= opt.seasonCarry; a.dw *= opt.seasonCarry; } a.season = g.season; } }
    snap.set(g.id, { home: rate(get(g.home)), away: rate(get(g.away)) });
    for (const t of [g.home, g.away]) { const a = get(t); a.os *= opt.gameDecay; a.ow *= opt.gameDecay; a.ds *= opt.gameDecay; a.dw *= opt.gameDecay; }
    for (const d of byGame.get(g.id) || []) {
      if (d.t <= 120) continue;                                  // end-of-half kneels/hail marys
      if (d.half === 2 && Math.abs(d.diff) >= 17 && d.t < 900) continue; // garbage time
      const res = (d.ptsFor - d.ptsAgainst) - expected(d.half, d.t, d.yard);
      const o = get(d.off), df = get(d.def);
      o.os += res; o.ow += 1; df.ds += res; df.dw += 1;
    }
  }
  return snap;
}

// ---------- simulator ----------
// Small fast seeded RNG so results repeat.
function gauss(rand) { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const SIM = { k: 1.0, home: 0.04, fgShare: 0.5, ot: 0.35, sigma: 0.5, n: 400 };
// state: {half, t, diff (offense view), yard, down, togo, offHome, toDef, recv2Home (bool|null)}
// edge: {home, away} = expected extra points per drive for each OFFENSE in this matchup.
function simulate(tables, state, edge, opt = SIM, rand = Math.random) {
  const n = opt.n;
  let homeWins = 0;
  const dH = opt.k * edge.home + opt.home, dA = opt.k * edge.away - opt.home;
  const eTD = [0, 0], eFG = [0, 0], eOpp = [0, 0];
  const sig = opt.sigma || 0;
  for (let s = 0; s < n; s++) {
    // Today's form: nobody knows exactly how good each team is in THIS game,
    // so every simulated game draws its own shock around the rating.
    const zH = sig ? sig * gauss(rand) : 0, zA = sig ? sig * gauss(rand) : 0;
    const gH = dH + zH, gA = dA + zA;
    eTD[0] = Math.exp(gH); eTD[1] = Math.exp(gA); eFG[0] = Math.exp(gH * opt.fgShare); eFG[1] = Math.exp(gA * opt.fgShare); eOpp[0] = Math.exp(-gH); eOpp[1] = Math.exp(-gA);
    let half = state.half, t = state.t, offHome = state.offHome, yard = state.yard, down = state.down, togo = state.togo;
    let margin = offHome ? state.diff : -state.diff; // home view
    let first = true, guard = 0;
    while (guard++ < 60) {
      const offLead = offHome ? margin > 0 : margin < 0;
      // Kneel out the clock: offense leads in the 2nd half and the defense can't stop the clock enough.
      if (first && half === 2 && offLead && t <= 41 * Math.max(0, 4 - down - (state.toDef == null ? 3 : state.toDef))) break;
      const b = tables.lookup(half, t, offHome ? margin : -margin, yard, down, togo);
      const i = offHome ? 0 : 1;
      const w0 = b.p[0] * eTD[i], w1 = b.p[1] * eFG[i], w2 = b.p[2] * eOpp[i], w3 = b.p[3];
      let u = rand() * (w0 + w1 + w2 + w3), c;
      if ((u -= w0) < 0) c = 0; else if ((u -= w1) < 0) c = 1; else if ((u -= w2) < 0) c = 2; else c = 3;
      const list = b.recs[c].length ? b.recs[c] : b.recs[3];
      const r = list[(rand() * list.length) | 0];
      const sign = offHome ? 1 : -1;
      margin += sign * (r.pf - r.pa);
      if (r.endHalf || r.dur >= t) {
        if (half === 1) {
          half = 2; t = 1800; yard = 75; down = 1; togo = 10;
          offHome = state.recv2Home == null ? rand() < 0.5 : state.recv2Home;
        } else break;
      } else {
        t -= r.dur; yard = r.nextYard == null ? 75 : r.nextYard; down = 1; togo = 10;
        if (!r.nextSame) offHome = !offHome;
      }
      first = false;
    }
    if (margin > 0) homeWins++;
    else if (margin === 0) homeWins += 1 / (1 + Math.exp(-(opt.ot * (gH - gA) + 0.05)));
  }
  return homeWins / n;
}

// Edge per drive from team ratings: offense rating + opposing defense rating.
function edgeFromRatings(r) { return { home: r.home.off + r.away.def, away: r.away.off + r.home.def }; }
// Edge per drive from the pregame spread (home favored by S): split over ~11 drives a side.
function edgeFromSpread(S) { return S == null ? null : { home: S / 22, away: -S / 22 }; }

module.exports = { buildTables, expectedTable, walkRatings, simulate, edgeFromRatings, edgeFromSpread, rng, RATING, SIM, tBucket, yBucket, dBucket };

// In-game form: how each offense has done on THIS game's finished drives so far
// (points per drive above league average), shrunk toward 0 by `m` drives.
function inGameForm(gameDrives, beforeSeq, homeTeam, expected, m = 6) {
  let hs = 0, hn = 0, as = 0, an = 0;
  for (const d of gameDrives) {
    if (d.seq >= beforeSeq) continue;
    const res = (d.ptsFor - d.ptsAgainst) - expected(d.half, d.t, d.yard);
    if (d.off === homeTeam) { hs += res; hn++; } else { as += res; an++; }
  }
  return { home: hs / (hn + m), away: as / (an + m) };
}
module.exports.inGameForm = inGameForm;
