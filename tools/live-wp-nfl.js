#!/usr/bin/env node
'use strict';
// Live NFL win chances for games in progress (the "who wins" model).
//
//   node tools/live-wp-nfl.js            one look at every game on today's ESPN scoreboard
//   node tools/live-wp-nfl.js --watch    refresh every 30 seconds (Ctrl+C to stop)
//   node tools/live-wp-nfl.js --sims 8000
//
// Uses the settings in model/live/nfl-live-params.json (main model), the
// possession history in data/raw/nflverse/nfl/<season>/pbp.csv.gz (last 7
// seasons), the pregame line (nflverse games.csv, else ESPN), and ESPN's live
// game state: score, clock, ball, field position, down, timeouts, and each
// offense's finished drives so far today.
const fs = require('fs');
const path = require('path');
const S = require('../model/live/nfl-pbp-states.js');
const M = require('../model/live/nfl-live-sim.js');
const MODEL = require('../js/core/model.js'); // site's power score (hitScore with no price)

const ROOT = path.join(__dirname, '..');
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
const ESPN_TEAM = { WSH: 'WAS', LAR: 'LA' };
const abbr = a => S.team(ESPN_TEAM[a] || a);
const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf('--' + name); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };

const clockSecs = s => { const m = String(s || '').match(/^(\d+):(\d+)/); return m ? +m[1] * 60 + +m[2] : 0; };
// "BUF 35" -> yards to the end zone for the offense
function toEndzone(text, offense) {
  const m = String(text || '').trim().match(/^([A-Z]+)\s+(\d+)$/);
  if (!m) { const n = String(text || '').match(/50/); return n ? 50 : null; }
  return abbr(m[1]) === offense ? 100 - +m[2] : +m[2];
}
const drivePoints = d => { const r = String(d.result || d.displayResult || '').toUpperCase(); return /TD|TOUCHDOWN/.test(r) ? 7 : /FG|FIELD GOAL/.test(r) && !/MISS|BLOCK/.test(r) ? 3 : 0; };

// Game state from ESPN summary (+ the scoreboard event for situation/timeouts).
function stateFromEspn(summary, event, spreads = new Map()) {
  const hc = (summary.header && summary.header.competitions && summary.header.competitions[0]) || (event && event.competitions && event.competitions[0]) || {};
  const comp = (event && event.competitions && event.competitions[0]) || hc;
  const side = k => (hc.competitors || []).find(c => c.homeAway === k) || {};
  const H = side('home'), A = side('away');
  const home = abbr(H.team && H.team.abbreviation), away = abbr(A.team && A.team.abbreviation);
  const hid = String(H.id || (H.team && H.team.id)), aid = String(A.id || (A.team && A.team.id));
  const status = comp.status || hc.status || {}, type = status.type || {};
  const period = +status.period || 0, secs = clockSecs(status.displayClock);
  const out = { id: String(hc.id || (event && event.id)), home, away, hs: +H.score || 0, as: +A.score || 0, period, clock: status.displayClock || '', state: type.state || 'pre', detail: type.shortDetail || '' };
  // Pregame line: home favored by S points.
  let S0 = spreads.get(out.id);
  if (S0 == null) { const pc = (summary.pickcenter || [])[0]; if (pc && typeof pc.spread === 'number') S0 = -pc.spread; }
  out.spread = S0 == null ? 0 : S0;
  out.half = period <= 2 ? 1 : 2;
  out.t = period === 1 || period === 3 ? 900 + secs : period >= 5 ? secs : secs;
  if (period >= 5) out.ot = true;
  const sit = comp.situation || hc.situation || summary.situation || {};
  const possId = sit.possession != null ? String(sit.possession) : null;
  out.offHome = possId === hid ? true : possId === aid ? false : null;
  const off = out.offHome == null ? null : out.offHome ? home : away;
  out.yard = sit.yardsToEndzone != null ? +sit.yardsToEndzone : off ? toEndzone(sit.possessionText, off) : null;
  out.down = +sit.down >= 1 ? +sit.down : 1;
  out.togo = +sit.distance > 0 ? +sit.distance : 10;
  const toH = sit.homeTimeouts != null ? +sit.homeTimeouts : null, toA = sit.awayTimeouts != null ? +sit.awayTimeouts : null;
  out.toDef = out.offHome == null ? null : out.offHome ? toA : toH;
  // Finished drives today -> in-game form; first drive tells who gets the 2nd-half kickoff.
  const drives = (summary.drives && summary.drives.previous) || [];
  const curId = summary.drives && summary.drives.current && summary.drives.current.id;
  const done = drives.filter(d => d.id !== curId && d.end);
  out.drives = done.map((d, i) => {
    const team = abbr(d.team && d.team.abbreviation), st = d.start || {}, per = +(st.period && st.period.number) || 1;
    const t = (per === 1 || per === 3 ? 900 : 0) + clockSecs(st.clock && st.clock.displayValue);
    const yard = toEndzone(st.text, team);
    return { seq: i, off: team, half: per <= 2 ? 1 : 2, t, yard: yard == null ? 75 : yard, ptsFor: drivePoints(d), ptsAgainst: 0 };
  });
  const firstTeam = drives.length && drives[0].team ? abbr(drives[0].team.abbreviation) : null;
  out.recv2Home = firstTeam ? firstTeam !== home : null;
  // Between possessions (kickoff, halftime, after a score): give the ball to whoever receives next.
  if (out.offHome == null || out.yard == null) {
    const last = done[done.length - 1];
    if (type.name === 'STATUS_HALFTIME' || (period === 2 && secs === 0)) { out.half = 2; out.t = 1800; out.offHome = out.recv2Home == null ? true : out.recv2Home; }
    else if (last) { const lastHome = abbr(last.team && last.team.abbreviation) === home; out.offHome = !lastHome; }
    else out.offHome = out.recv2Home == null ? false : !out.recv2Home; // opening kickoff: the team that gets the 2nd half kicks off first
    out.yard = 75; out.down = 1; out.togo = 10; out.toDef = 3;
  }
  out.diff = out.offHome ? out.hs - out.as : out.as - out.hs;
  return out;
}

function predictLive(ctx, st, sims) {
  if (st.state === 'post') return st.hs > st.as ? 1 : st.hs < st.as ? 0 : 0.5;
  const P = ctx.params.picked[ctx.params.main];
  let edge = M.edgeFromSpread(st.spread) || { home: 0, away: 0 };
  let home = 0;
  if (P.source === 'ratings' || P.source === 'blend') home = P.source === 'blend' ? P.home / 2 : P.home;
  if (P.formW && st.drives.length) {
    const f = M.inGameForm(st.drives, Infinity, st.home, ctx.expected);
    edge = { home: edge.home + P.formW * f.home, away: edge.away + P.formW * f.away };
  }
  if (st.ot) { const d = (edge.home - edge.away) * P.k; return 1 / (1 + Math.exp(-(M.SIM.ot * d + 0.05 + 0.25 * Math.sign(st.hs - st.as)))); }
  return M.simulate(ctx.tables, { half: st.half, t: st.t, diff: st.diff, yard: st.yard, down: st.down, togo: st.togo, offHome: st.offHome, toDef: st.toDef, recv2Home: st.recv2Home },
    edge, { ...M.SIM, k: P.k, sigma: P.sigma, home, n: sims }, Math.random);
}

function label(c) { return c >= 0.9 ? 'STRONG' : c >= 0.8 ? 'confident' : c >= 0.7 ? 'lean' : 'toss-up'; }
function line(st, pHome) {
  const fav = pHome >= 0.5 ? st.home : st.away, c = Math.max(pHome, 1 - pHome);
  const where = st.state === 'pre' ? 'pregame' : st.state === 'post' ? 'final' : `Q${st.period > 4 ? 'OT' : st.period} ${st.clock}`;
  const ball = st.state === 'in' && st.offHome != null ? `, ${st.offHome ? st.home : st.away} ball ${st.down}&${st.togo} ${st.yard} yds to go` : '';
  const pw = MODEL.hitScore(c); // no live price here, so the hit part of the power score (0-10)
  return `${st.away} ${st.as} @ ${st.home} ${st.hs}  (${where}${ball})  ->  ${fav} ${(100 * c).toFixed(0)}%  ${label(c)}  power ${pw.toFixed(1)}`;
}

function loadContext() {
  const params = JSON.parse(fs.readFileSync(path.join(ROOT, 'model', 'live', 'nfl-live-params.json'), 'utf8'));
  const y = new Date().getMonth() < 2 ? new Date().getFullYear() - 1 : new Date().getFullYear();
  const years = []; for (let s = y - 7; s <= y; s++) years.push(s);
  const early = [2011, 2012, 2013, 2014];
  const D = S.load([...early.filter(e => !years.includes(e)), ...years]);
  const tables = M.buildTables(D.plays.filter(p => p.season >= y - 7));
  const expected = M.expectedTable(D.drives.filter(d => d.season <= 2014));
  const spreads = new Map();
  const gfile = path.join(S.BASE, 'all', 'games.csv');
  if (fs.existsSync(gfile)) {
    const rows = fs.readFileSync(gfile, 'utf8').split('\n'); const h = S.splitCsv(rows[0]);
    const ie = h.indexOf('espn'), is = h.indexOf('spread_line');
    for (const r of rows.slice(1)) { const f = S.splitCsv(r); if (f[ie] && f[is] !== '' && f[is] !== 'NA') spreads.set(f[ie], +f[is]); }
  }
  return { params, tables, expected, spreads };
}

async function getJson(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' -> ' + r.status); return r.json(); }

async function once(ctx, sims) {
  const sb = await getJson(ESPN + 'scoreboard');
  const lines = [];
  for (const ev of sb.events || []) {
    const state = ev.status && ev.status.type && ev.status.type.state;
    if (state === 'post' && !opt('all', false)) continue;
    const summary = state === 'pre' ? { header: { competitions: ev.competitions } } : await getJson(ESPN + 'summary?event=' + ev.id);
    const st = stateFromEspn(summary, ev, ctx.spreads);
    lines.push(line(st, predictLive(ctx, st, sims)));
  }
  console.log(`\n${new Date().toLocaleTimeString()}  NFL win chances (${ctx.params.main} model)`);
  console.log(lines.length ? lines.join('\n') : 'No NFL games on the scoreboard right now.');
}

async function main() {
  const sims = +opt('sims', 4000);
  const ctx = loadContext();
  if (!opt('watch', false)) return once(ctx, sims);
  for (;;) { try { await once(ctx, sims); } catch (e) { console.error(e.message); } await new Promise(r => setTimeout(r, 30000)); }
}

if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { stateFromEspn, predictLive, toEndzone, clockSecs, loadContext };
