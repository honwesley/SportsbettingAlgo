// Live replay and CLV harness (v7.0 gate). Replays finished games from the recorder's archive against the live odds
// the recorder logged, one row per game update, and scores the site's live model against the market.
//
// Inputs (both written by tools/record-picks.js on the Mac, both kept off GitHub):
//   Logs/archive/<league>/<YYYY-MM-DD>/<id>.json.gz   finished ESPN summaries (tools/game-archive.js)
//   LiveOdds/YYYY-MM-DD.jsonl(.gz)                     timestamped in-game DraftKings quotes (tools/live-odds.js)
// Output (default Logs/replay/, gitignored):
//   replay-rows.jsonl       one row per update: game, time, state, model probability, quote, quote time, outcome
//   replay-scorecard.json   Brier, log loss, calibration and CLV (model vs de-vigged market vs ESPN's own number)
//   replay-scorecard.md     the same, readable
//
// Run:   node tools/replay.js                      every archived game
//        node tools/replay.js --sport nba --from 2026-12-14 --to 2026-12-20
//        node tools/replay.js --game Logs/archive/nba/2026-12-13/401910103.json.gz
// Options: --archive DIR, --odds DIR, --out DIR, --max-age S (900), --delay S (0), --horizon S (300), --thresh P (0.03),
//          --mom N (the lab's Momentum setting, default 40; --mom 0 is the momentum-off baseline)
//
// No-leakage rules (each one is tested in test/replay.test.js):
//  · An update is a moment of ESPN wall-clock time. The model sees only plays (in ESPN's game order) whose wallclock
//    is at or before it, rebuilt into an in-progress summary (no final status, no box score, no ESPN "situation").
//  · A quote is used only if its recorder timestamp is at or before the update time and it is no older than
//    --max-age seconds (the recorder only writes when a score or price moves, so a quiet quote can be minutes old).
//  · Pregame lines come from the first live-odds row's "pre" block, else ESPN pickcenter, else the scoreboard row:
//    all are pregame closing lines, known before the game starts.
//  · The final score is used only to label outcomes (y) and settle signals, never as an input.
// The model is the site's own (SCAN.inputs + model + price from js/core, default settings), the same call the
// recorder makes live, so a replay row is what the live tool would have shown at that moment.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');

// ---------- the site's code, loaded the way the browser loads it ----------
function boot() {
  if (global.__saBooted) return;
  const mem = {};
  if (!global.localStorage) global.localStorage = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v) }, removeItem: k => { delete mem[k] } };
  for (const f of ['js/shared/tz.js', 'js/core/model.js', 'js/data/teamdata.js', 'js/data/teams.js', 'js/core/loader.js', 'js/core/live.js', 'js/core/bets.js', 'js/core/scan.js', 'js/core/paper.js'])
    vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
  global.__saBooted = true;
}
const G = n => vm.runInThisContext(n);

// ---------- reading ----------
const readMaybeGz = f => { const b = fs.readFileSync(f); return f.endsWith('.gz') ? zlib.gunzipSync(b) : b };
function loadArchive(file) {
  const rec = JSON.parse(readMaybeGz(file).toString('utf8'));
  if (!rec || rec.format !== 'sports-algo-game-archive' || !rec.summary) throw new Error('not a game archive: ' + file);
  return rec;
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;
function listArchive(root, o = {}) {
  const out = [];
  let sports = [];
  try { sports = fs.readdirSync(root).filter(s => !o.sport || s === o.sport).sort() } catch (e) { return out }
  for (const sp of sports) {
    let days = [];
    try { days = fs.readdirSync(path.join(root, sp)).filter(d => DAY.test(d)).sort() } catch (e) { continue }
    for (const d of days) {
      if (o.from && d < o.from || o.to && d > o.to) continue;
      for (const f of fs.readdirSync(path.join(root, sp, d)).filter(f => f.endsWith('.json.gz')).sort()) out.push(path.join(root, sp, d, f));
    }
  }
  return out;
}
const addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// Every live-odds line for the given Pacific days (the recorder names files by Pacific day). A day can have a .gz and a
// plain file after a restart mid-pack: read the .gz first, like tools/live-odds.js does. Broken lines are counted, not used.
function readOdds(dir, days) {
  const quotes = new Map(), finals = new Map(), files = [];
  let seq = 0, bad = 0;
  for (const d of [...new Set(days)].sort()) {
    for (const name of [d + '.jsonl.gz', d + '.jsonl']) {
      const f = path.join(dir, name);
      if (!fs.existsSync(f)) continue;
      let txt;
      try { txt = readMaybeGz(f).toString('utf8') } catch (e) { bad++; continue }
      files.push(f);
      for (const l of txt.split('\n')) {
        if (!l.trim()) continue;
        let x; try { x = JSON.parse(l) } catch (e) { bad++; continue }
        const t = Date.parse(x && x.t);
        if (!x || !x.sp || x.gid == null || !Number.isFinite(t)) { bad++; continue }
        const k = x.sp + ':' + x.gid;
        if (x.type === 'final') { finals.set(k, { t, as: +x.as, hs: +x.hs }); continue }
        if (!quotes.has(k)) quotes.set(k, []);
        quotes.get(k).push(Object.assign({}, x, { _t: t, _seq: seq++ }));
      }
    }
  }
  for (const L of quotes.values()) L.sort((a, b) => a._t - b._t || a._seq - b._seq);
  return { quotes, finals, bad, files };
}

// ---------- odds helpers ----------
const amP = v => { const x = String(v == null ? '' : v).trim().toUpperCase(); if (x === 'EVEN' || x === 'EV') return .5; const n = Number(x.replace('−', '-')); if (!isFinite(n) || Math.abs(n) < 100) return NaN; return n < 0 ? -n / (100 - n) : 100 / (n + 100) };
// home win chance from a quote's moneylines: de-vigged when both sides are listed, else the one side's own price
function mktHome(q) {
  if (!q) return { p: null, novig: false };
  const h = amP(q.ml_h), a = amP(q.ml_a);
  if (isFinite(h) && isFinite(a)) return { p: h / (h + a), novig: true };
  if (isFinite(h)) return { p: h, novig: false };
  if (isFinite(a)) return { p: 1 - a, novig: false };
  return { p: null, novig: false };
}
// last quote with time <= t (binary search); null when none or older than maxAge ms
function quoteAt(list, t, maxAge) {
  if (!list || !list.length) return null;
  let lo = 0, hi = list.length - 1, k = -1;
  while (lo <= hi) { const md = (lo + hi) >> 1; if (list[md]._t <= t) { k = md; lo = md + 1 } else hi = md - 1 }
  if (k < 0) return null;
  const q = list[k];
  return t - q._t <= maxAge ? q : null;
}

// ---------- game states from the archived play-by-play ----------
function playsOf(summary) {
  const plays = Array.isArray(summary.plays) ? summary.plays.slice() : [];
  if (summary.drives) {
    const ds = [...(summary.drives.previous || []), ...(summary.drives.current ? [summary.drives.current] : [])], seen = new Set(plays.map(p => p.id));
    for (const d of ds) for (const p of (d.plays || [])) if (!seen.has(p.id)) { seen.add(p.id); plays.push(p) }
  }
  return plays;
}
const END_GAME = /^end (of )?(the )?game|^final/i;
const END_PER = /^end (of )?(the )?(\d|1st|2nd|3rd|4th|first|second|third|fourth|period|quarter|half|regulation|ot|overtime)|^end period|^end quarter|^halftime/i;
const playText = p => String((p.type && p.type.text) || p.text || '');
// Plays are taken in ESPN's own array order, which is game order (on the Dec 13 NBA fixture, sorting by wallclock
// or by sequenceNumber both put corrected plays in the wrong place). ESPN's wallclock is sometimes out of order
// (a play logged late or corrected), so a state's time is the latest wallclock of every play up to it: a state is
// never published before all of its plays existed. Plays logged in the same second are one update. Plays without a
// wallclock can't be placed in time, so they are skipped (counted in noClock); a game with none can't be replayed.
function states(summary) {
  const all = playsOf(summary).map((p, i) => ({ p, i, t: Date.parse(p && p.wallclock) }));
  const timed = all.filter(x => x.p && x.p.period && Number.isFinite(x.t));
  const out = [];
  let hs = 0, as = 0, tMax = -Infinity, late = 0, drops = 0;
  for (let j = 0; j < timed.length; j++) {
    const { p, t } = timed[j];
    if (t < tMax) late++; else tMax = t;
    const h = parseFloat(p.homeScore), a = parseFloat(p.awayScore);
    if (isFinite(h) && h < hs || isFinite(a) && a < as) drops++;
    if (isFinite(h)) hs = h; if (isFinite(a)) as = a;
    const st = { t: tMax, upto: j + 1, period: +p.period.number || 0, clock: (p.clock && p.clock.displayValue) || '', hs, as, text: playText(p), playId: p.id != null ? String(p.id) : null };
    if (out.length && out[out.length - 1].t === tMax) out[out.length - 1] = st; else out.push(st);
  }
  return { list: out, plays: timed.map(x => x.p), noClock: all.length - timed.length, outOfOrder: late, scoreDrops: drops };
}
// the summary as it looked at one state: plays so far, in-progress status, live score. No box score, no situation,
// no drives (football possession comes from the newest play, as LV.parse does without a live situation).
function snapshot(summary, plays, st, per) {
  const hc0 = (summary.header && summary.header.competitions && summary.header.competitions[0]) || {};
  const comps = (hc0.competitors || []).map(c => Object.assign({}, c, { score: String(c.homeAway === 'home' ? st.hs : st.as) }));
  let name = 'STATUS_IN_PROGRESS', state = 'in';
  if (END_GAME.test(st.text)) { name = 'STATUS_FINAL'; state = 'post' }
  else if (END_PER.test(st.text)) name = per % 2 === 0 && st.period === per / 2 ? 'STATUS_HALFTIME' : 'STATUS_END_PERIOD';
  const status = { period: st.period, displayClock: st.clock, type: { state, name, completed: state === 'post', shortDetail: st.clock + ' - ' + st.period } };
  return { header: { competitions: [Object.assign({}, hc0, { competitors: comps, status, situation: undefined })] }, plays: plays.slice(0, st.upto) };
}
// pregame lines in the shape SCAN.inputs reads (American odds text)
function preLines(rec, quotes) {
  const q = (quotes || []).find(x => x.pre);
  if (q) return { src: 'liveodds', lines: { mlH: q.pre.ml_h, mlA: q.pre.ml_a, spH: q.pre.sp_h, tot: q.pre.tot } };
  const pc = Array.isArray(rec.summary.pickcenter) ? rec.summary.pickcenter[0] : null;
  if (pc) {
    const s = v => v == null ? null : String(v);
    return { src: 'pickcenter', lines: { mlH: s(pc.homeTeamOdds && pc.homeTeamOdds.moneyLine), mlA: s(pc.awayTeamOdds && pc.awayTeamOdds.moneyLine), spH: s(pc.spread), tot: s(pc.overUnder), ov: s(pc.overOdds), un: s(pc.underOdds) } };
  }
  const o = rec.scoreboard && rec.scoreboard.o;
  if (o) return { src: 'scoreboard', lines: o };
  return { src: 'none', lines: {} };
}
const liveLines = q => q ? { mlH: q.ml_h, mlA: q.ml_a, spH: q.sp_h, spHo: q.sp_ho, spAo: q.sp_ao, tot: q.tot, ov: q.ov, un: q.un } : {};
// official final: the scoreboard row the recorder archived, else the header
function finalOf(rec) {
  const b = rec.scoreboard || {};
  let hs = parseFloat(b.h && b.h.score), as = parseFloat(b.a && b.a.score);
  if (!isFinite(hs) || !isFinite(as)) {
    const c = ((rec.summary.header || {}).competitions || [])[0] || {}, side = k => (c.competitors || []).find(x => x.homeAway === k) || {};
    hs = parseFloat(side('home').score); as = parseFloat(side('away').score);
  }
  return isFinite(hs) && isFinite(as) ? { hs, as, y: hs > as ? 1 : hs < as ? 0 : null } : null;
}

// ---------- replay one game ----------
const DEF = { maxAge: 900, delay: 0, horizon: 300, thresh: 0.03 };
function replayGame(rec, odds, cfg = {}) {
  boot();
  cfg = Object.assign({}, DEF, cfg);
  const sp = rec.sport, LV = G('LV'), SCAN = G('SCAN'), SPORTS = G('SPORTS'), model = G('model'), price = G('price');
  const info = { sport: sp, gid: String(rec.game_id), date: rec.game_date, rows: 0, warnings: [] };
  const fmt = LV.FMT[sp];
  if (!fmt || !SPORTS[sp]) { info.skipped = 'sport not replayable: ' + sp; return { info, rows: [] } }
  const key = sp + ':' + rec.game_id, quotes = (odds.quotes && odds.quotes.get(key)) || [];
  const S = SCAN.settings(null), names = { h: 'Home', a: 'Away' };
  if (cfg.mom != null && isFinite(+cfg.mom)) S.mom = +cfg.mom / 100;  // --mom: the lab's Momentum box (default 40)
  info.mom = Math.round(S.mom * 100);
  const { list, plays, noClock, outOfOrder, scoreDrops } = states(rec.summary);
  info.noClock = noClock; info.outOfOrder = outOfOrder; info.quotes = quotes.length;
  if (scoreDrops) info.warnings.push(`score went down ${scoreDrops} time(s) in the play-by-play (ESPN correction or misordered play)`);
  if (!list.length) { info.skipped = 'no plays with a wallclock'; return { info, rows: [] } }
  const fin = finalOf(rec), lo = odds.finals && odds.finals.get(key);
  if (!fin) info.warnings.push('no final score');
  if (fin && lo && (lo.hs !== fin.hs || lo.as !== fin.as)) info.warnings.push(`live-odds final ${lo.as}-${lo.hs} differs from archive ${fin.as}-${fin.hs}`);
  const last = list[list.length - 1];
  if (fin && (last.hs !== fin.hs || last.as !== fin.as)) info.warnings.push(`play-by-play ends ${last.as}-${last.hs}, final is ${fin.as}-${fin.hs}`);
  const pre = preLines(rec, quotes); info.pre = pre.src;
  const wp = new Map(); for (const w of (Array.isArray(rec.summary.winprobability) ? rec.summary.winprobability : [])) if (w && w.playId != null && isFinite(+w.homeWinPercentage)) wp.set(String(w.playId), +w.homeWinPercentage);
  const maxAge = cfg.maxAge * 1000, lastQ = quotes.length ? quotes[quotes.length - 1] : null;
  const rows = [];
  for (let i = 0; i < list.length; i++) {
    const st = list[i];
    const r = LV.parse(snapshot(rec.summary, plays, st, fmt.per), sp);
    if (!r) continue;
    const q = quoteAt(quotes, st.t, maxAge);
    const I = SCAN.inputs(sp, r, pre.lines, liveLines(q), S), m = model(I, SPORTS[sp]), P = price(I, m, names, { fee: I.fee });
    const mk = mktHome(q);
    const row = {
      sp, gid: info.gid, i, t: new Date(st.t).toISOString(), per: st.period, clk: st.clock, as: st.as, hs: st.hs, final: !!r.final,
      p_model: Number.isFinite(P.wH) ? +P.wH.toFixed(5) : null, p_espn: wp.has(st.playId) ? wp.get(st.playId) : null,
      q_t: q ? q.t : null, q_age_s: q ? Math.round((st.t - q._t) / 1000) : null, ml_h: q ? q.ml_h : null, ml_a: q ? q.ml_a : null,
      sp_h: q ? q.sp_h : null, tot: q ? q.tot : null, q_as: q ? q.as : null, q_hs: q ? q.hs : null, q_score_ok: q ? (+q.hs === st.hs && +q.as === st.as) : null,
      p_mkt: mk.p == null ? null : +mk.p.toFixed(5), mkt_novig: mk.novig, src: m.src, pre: pre.src,
      y: fin ? fin.y : null
    };
    // a signal: the model differs from the market by at least thresh. CLV = the market's fair price for that side
    // later (after --horizon, and at the game's last quote) minus the price paid (with the vig) after --delay.
    if (q && row.p_model != null && row.p_mkt != null && Math.abs(row.p_model - row.p_mkt) >= cfg.thresh && !row.final) {
      const side = row.p_model > row.p_mkt ? 'h' : 'a', ex = quoteAt(quotes, st.t + cfg.delay * 1000, maxAge);
      const paid = ex ? amP(side === 'h' ? ex.ml_h : ex.ml_a) : NaN;
      const fair = x => { const v = mktHome(x).p; return v == null ? NaN : side === 'h' ? v : 1 - v };
      const later = quoteAt(quotes, st.t + cfg.horizon * 1000, Infinity);
      row.sig = { side, paid: isFinite(paid) ? +paid.toFixed(5) : null, ex_t: ex ? ex.t : null };
      if (isFinite(paid)) {
        const fh = fair(later), fc = fair(lastQ);
        row.sig.clv_h = isFinite(fh) ? +(fh - paid).toFixed(5) : null;
        row.sig.clv_close = isFinite(fc) ? +(fc - paid).toFixed(5) : null;
        if (fin && fin.y != null) row.sig.won = side === 'h' ? fin.y === 1 : fin.y === 0;
      }
    }
    rows.push(row);
  }
  info.rows = rows.length;
  return { info, rows };
}

// ---------- scorecard ----------
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const qtile = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] };
const clip = p => Math.min(1 - 1e-6, Math.max(1e-6, p));
function scores(rows, key) {
  const R = rows.filter(r => r[key] != null && r.y != null);
  if (!R.length) return { n: 0, games: 0 };
  const br = r => (r[key] - r.y) ** 2, ll = r => -(r.y * Math.log(clip(r[key])) + (1 - r.y) * Math.log(1 - clip(r[key])));
  const byG = new Map(); for (const r of R) { const k = r.sp + ':' + r.gid; if (!byG.has(k)) byG.set(k, []); byG.get(k).push(br(r)) }
  const rd = x => +x.toFixed(5);
  return { n: R.length, games: byG.size, brier: rd(mean(R.map(br))), logloss: rd(mean(R.map(ll))), brier_game_weighted: rd(mean([...byG.values()].map(mean))) };
}
function calibration(rows, key, bins = 10) {
  const B = Array.from({ length: bins }, (_, i) => ({ lo: i / bins, hi: (i + 1) / bins, n: 0, sp: 0, sy: 0 }));
  for (const r of rows) { if (r[key] == null || r.y == null) continue; const b = B[Math.min(bins - 1, Math.floor(r[key] * bins))]; b.n++; b.sp += r[key]; b.sy += r.y }
  return B.filter(b => b.n).map(b => ({ bin: `${(b.lo * 100).toFixed(0)}-${(b.hi * 100).toFixed(0)}%`, n: b.n, mean_p: +(b.sp / b.n).toFixed(4), hit: +(b.sy / b.n).toFixed(4) }));
}
function scorecard(rows, infos, cfg = {}) {
  cfg = Object.assign({}, DEF, cfg);
  const live = rows.filter(r => !r.final), withQ = live.filter(r => r.q_t != null), both = withQ.filter(r => r.p_mkt != null && r.p_model != null);
  const sig = live.filter(r => r.sig && r.sig.paid != null), firsts = new Map();
  for (const r of sig) { const k = r.sp + ':' + r.gid + ':' + r.sig.side; if (!firsts.has(k)) firsts.set(k, r) }
  const clvH = sig.map(r => r.sig.clv_h).filter(x => x != null), clvC = sig.map(r => r.sig.clv_close).filter(x => x != null);
  const settled = sig.filter(r => r.sig.won != null), rd = x => x == null ? null : +x.toFixed(5);
  const roi = L => L.length ? rd(mean(L.map(r => r.sig.won ? 1 / r.sig.paid - 1 : -1))) : null;
  const F = [...firsts.values()].filter(r => r.sig.won != null);
  const sports = [...new Set(rows.map(r => r.sp))].sort(), per = {};
  for (const s of sports) { const L = live.filter(r => r.sp === s), B = L.filter(r => r.p_mkt != null && r.p_model != null); per[s] = { rows: L.length, model: scores(L, 'p_model'), model_same_rows: scores(B, 'p_model'), market_same_rows: scores(B, 'p_mkt') } }
  return {
    format: 'sports-algo-replay-scorecard', version: 1, config: cfg,
    data: {
      games: infos.length, games_replayed: infos.filter(x => !x.skipped && x.rows).length, games_skipped: infos.filter(x => x.skipped).map(x => ({ game: x.sport + ':' + x.gid, why: x.skipped })),
      rows: rows.length, rows_live: live.length, rows_with_quote: withQ.length, rows_no_quote: live.length - withQ.length,
      quote_age_s: { median: qtile(withQ.map(r => r.q_age_s), .5), p90: qtile(withQ.map(r => r.q_age_s), .9) },
      quote_score_mismatch: withQ.filter(r => r.q_score_ok === false).length, rows_market_one_sided: withQ.filter(r => r.p_mkt != null && !r.mkt_novig).length,
      warnings: infos.filter(x => x.warnings && x.warnings.length).map(x => ({ game: x.sport + ':' + x.gid, warnings: x.warnings }))
    },
    win_prob: {
      model_all_rows: scores(live, 'p_model'), model_same_rows: scores(both, 'p_model'), market_same_rows: scores(both, 'p_mkt'),
      espn_same_rows: scores(both.filter(r => r.p_espn != null), 'p_espn'), model_vs_espn_rows: scores(both.filter(r => r.p_espn != null), 'p_model')
    },
    calibration: { model: calibration(live, 'p_model'), market: calibration(both, 'p_mkt') },
    clv: {
      thresh: cfg.thresh, delay_s: cfg.delay, horizon_s: cfg.horizon, signals: sig.length, games: new Set(sig.map(r => r.sp + ':' + r.gid)).size,
      mean_clv_horizon: rd(mean(clvH)), pos_share_horizon: clvH.length ? rd(clvH.filter(x => x > 0).length / clvH.length) : null,
      mean_clv_close: rd(mean(clvC)), pos_share_close: clvC.length ? rd(clvC.filter(x => x > 0).length / clvC.length) : null,
      settled: settled.length, win_rate: settled.length ? rd(settled.filter(r => r.sig.won).length / settled.length) : null,
      mean_paid: rd(mean(settled.map(r => r.sig.paid))), roi_per_unit: roi(settled),
      first_per_game_side: { n: F.length, mean_clv_close: rd(mean(F.map(r => r.sig.clv_close).filter(x => x != null))), win_rate: F.length ? rd(F.filter(r => r.sig.won).length / F.length) : null, roi_per_unit: roi(F) }
    },
    per_sport: per,
    games: infos
  };
}
const f3 = x => x == null ? '—' : (+x).toFixed(3);
function markdown(sc) {
  const d = sc.data, w = sc.win_prob, c = sc.clv, L = [];
  L.push('# Live replay scorecard', '', `Generated ${sc.generated_at || ''}${sc.commit ? ' at commit `' + sc.commit + '`' : ''}. Settings: quote max age ${sc.config.maxAge}s, execution delay ${sc.config.delay}s, CLV horizon ${sc.config.horizon}s, signal threshold ${(sc.config.thresh * 100).toFixed(1)} pts.`, '');
  L.push('Rows from the same game are strongly correlated: treat every number here as descriptive until there are many games.', '');
  L.push('## Data', '', `| Games | Replayed | Rows (live) | With a quote | No quote | Quote age median / p90 (s) | Quote score ≠ state | One-sided market |`, '|---|---|---|---|---|---|---|---|',
    `| ${d.games} | ${d.games_replayed} | ${d.rows_live} | ${d.rows_with_quote} | ${d.rows_no_quote} | ${d.quote_age_s.median ?? '—'} / ${d.quote_age_s.p90 ?? '—'} | ${d.quote_score_mismatch} | ${d.rows_market_one_sided} |`, '');
  if (d.games_skipped.length) L.push('Skipped: ' + d.games_skipped.map(x => `${x.game} (${x.why})`).join('; '), '');
  if (d.warnings.length) L.push(`Data warnings in ${d.warnings.length} game(s)${d.warnings.length > 10 ? ' (first 10; all in replay-scorecard.json)' : ''}: ` + d.warnings.slice(0, 10).map(x => `${x.game}: ${x.warnings.join(', ')}`).join('; '), '');
  L.push('## Who wins (home win probability)', '', '| Forecast | Rows | Games | Brier | Log loss | Brier, each game weighted equally |', '|---|---|---|---|---|---|');
  const line = (n, s) => L.push(`| ${n} | ${s.n} | ${s.games || 0} | ${f3(s.brier)} | ${f3(s.logloss)} | ${f3(s.brier_game_weighted)} |`);
  line('Model, every live update', w.model_all_rows); line('Model, updates with a market quote', w.model_same_rows); line('Market (de-vigged live moneyline), same updates', w.market_same_rows);
  if (w.espn_same_rows.n) { line('ESPN win %, updates with quote and ESPN number', w.espn_same_rows); line('Model, those same updates', w.model_vs_espn_rows) }
  L.push('', 'Lower is better. The model beats the market only if its Brier is lower on the same updates.', '', '## Calibration (model, every live update)', '', '| Predicted | Updates | Mean predicted | Home won |', '|---|---|---|---|');
  for (const b of sc.calibration.model) L.push(`| ${b.bin} | ${b.n} | ${f3(b.mean_p)} | ${f3(b.hit)} |`);
  L.push('', '## Closing line value (moneyline signals)', '', `A signal is an update where the model and the market differ by at least ${(c.thresh * 100).toFixed(1)} points; the model's side is bought at the quote ${c.delay_s}s later (with the vig). CLV = the market's fair (de-vigged) price for that side later minus the price paid. Positive means the market moved toward the model.`, '',
    '| Signals | Games | Mean CLV at horizon | Share > 0 | Mean CLV vs last quote | Share > 0 | Settled | Win rate | Mean price paid | ROI per unit |', '|---|---|---|---|---|---|---|---|---|---|',
    `| ${c.signals} | ${c.games} | ${f3(c.mean_clv_horizon)} | ${f3(c.pos_share_horizon)} | ${f3(c.mean_clv_close)} | ${f3(c.pos_share_close)} | ${c.settled} | ${f3(c.win_rate)} | ${f3(c.mean_paid)} | ${f3(c.roi_per_unit)} |`, '',
    `First signal per game and side only (less correlated): ${c.first_per_game_side.n} bets, mean CLV vs last quote ${f3(c.first_per_game_side.mean_clv_close)}, win rate ${f3(c.first_per_game_side.win_rate)}, ROI ${f3(c.first_per_game_side.roi_per_unit)}.`, '');
  L.push('## By league', '', '| League | Live updates | Model Brier (all) | Model Brier (quoted) | Market Brier (quoted) |', '|---|---|---|---|---|');
  for (const [s, v] of Object.entries(sc.per_sport)) L.push(`| ${s} | ${v.rows} | ${f3(v.model.brier)} | ${f3(v.model_same_rows.brier)} | ${f3(v.market_same_rows.brier)} |`);
  return L.join('\n') + '\n';
}

// ---------- run ----------
function run(o = {}) {
  const cfg = { maxAge: +o.maxAge || DEF.maxAge, delay: o.delay != null ? +o.delay : DEF.delay, horizon: +o.horizon || DEF.horizon, thresh: o.thresh != null ? +o.thresh : DEF.thresh };
  if (o.mom != null) cfg.mom = +o.mom;
  const files = o.files || listArchive(o.archive, o);
  const recs = files.map(f => { try { return { f, rec: loadArchive(f) } } catch (e) { return { f, err: e.message } } });
  const days = []; for (const x of recs) if (x.rec && DAY.test(x.rec.game_date)) days.push(addDays(x.rec.game_date, -1), x.rec.game_date, addDays(x.rec.game_date, 1));
  const odds = readOdds(o.odds, days);
  const infos = [], rows = [];
  for (const x of recs) {
    if (x.err) { infos.push({ sport: '?', gid: path.basename(x.f), skipped: x.err, rows: 0 }); continue }
    const r = replayGame(x.rec, odds, cfg); infos.push(r.info); rows.push(...r.rows);
  }
  const sc = scorecard(rows, infos, cfg);
  sc.inputs = { archive_files: files.length, odds_files: odds.files.map(f => path.basename(f)), odds_bad_lines: odds.bad, sha256: crypto.createHash('sha256').update(files.map(f => path.basename(f)).join('|') + odds.files.map(f => fs.statSync(f).size).join('|')).digest('hex').slice(0, 16) };
  return { rows, scorecard: sc };
}
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d };
  const o = { archive: path.resolve(arg('archive', path.join(ROOT, 'Logs', 'archive'))), odds: path.resolve(arg('odds', path.join(ROOT, 'LiveOdds'))), sport: arg('sport'), from: arg('from'), to: arg('to'), maxAge: arg('max-age'), delay: arg('delay'), horizon: arg('horizon'), thresh: arg('thresh'), mom: arg('mom') };
  if (arg('game')) o.files = [path.resolve(arg('game'))];
  const out = path.resolve(arg('out', path.join(ROOT, 'Logs', 'replay')));
  const { rows, scorecard: sc } = run(o);
  sc.generated_at = new Date().toISOString();
  try { sc.commit = require('child_process').execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch (e) { sc.commit = null }
  if (!sc.data.games) { console.log('No archived games found in ' + o.archive + '. The recorder (tools/record-picks.js) fills it as games finish.'); return }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'replay-rows.jsonl'), rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(out, 'replay-scorecard.json'), JSON.stringify(sc, null, 1) + '\n');
  fs.writeFileSync(path.join(out, 'replay-scorecard.md'), markdown(sc));
  const w = sc.win_prob;
  console.log(`Replayed ${sc.data.games_replayed}/${sc.data.games} games, ${sc.data.rows_live} live updates (${sc.data.rows_with_quote} with a quote).`);
  console.log(`Brier on quoted updates: model ${f3(w.model_same_rows.brier)} vs market ${f3(w.market_same_rows.brier)} (n=${w.model_same_rows.n}). CLV signals: ${sc.clv.signals}, mean CLV vs last quote ${f3(sc.clv.mean_clv_close)}.`);
  console.log('Wrote ' + path.relative(process.cwd(), out) + '/replay-rows.jsonl, replay-scorecard.json, replay-scorecard.md');
}
if (require.main === module) main();
module.exports = { boot, loadArchive, listArchive, readOdds, quoteAt, mktHome, amP, states, snapshot, preLines, finalOf, replayGame, scorecard, calibration, scores, markdown, run, DEF };
