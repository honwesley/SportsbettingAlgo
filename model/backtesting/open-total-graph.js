#!/usr/bin/env node
// Opening + closing total vs actual total: distribution graphs, ALL seasons.
// Opening diff (actual - opening total): model/nn-aspects/features.csv
// target, opening lines only exist 2023+.
// Closing diff (actual - total_line): data/clean/nba/games.csv, all seasons.
// Writes self-contained model/backtesting/open-total-graph.html:
//  histogram each series, mean +/- SD by season (both series),
//  SD by season (both series), stats tables.
// No dependencies. Run: node model/backtesting/open-total-graph.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'open-total-graph.html');

function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).map(l => {
    const c = l.split(','), o = {};
    head.forEach((h, i) => o[h] = c[i]);
    return o;
  });
}
function series(rows, diffFn) {
  const out = [];
  for (const r of rows) {
    const d = diffFn(r);
    if (isFinite(d) && r.season) out.push({ season: String(r.season), diff: d });
  }
  return out;
}
const opening = series(
  readCsv(path.join(ROOT, 'model', 'nn-aspects', 'features.csv')),
  r => parseFloat(r.target));
const closing = series(
  readCsv(path.join(ROOT, 'data', 'clean', 'nba', 'games.csv'))
    .filter(r => r.completed === 'true'),
  r => parseFloat(r.total_points) - parseFloat(r.total_line));

function stats(a) {
  const n = a.length, mean = a.reduce((x, y) => x + y, 0) / n;
  const sd = n > 1 ? Math.sqrt(a.reduce((x, y) => x + (y - mean) ** 2, 0) / (n - 1)) : 0;
  const sorted = [...a].sort((x, y) => x - y);
  return { n, mean, sd, median: sorted[Math.floor(n / 2)] };
}
function summarize(rows) {
  const seasons = [...new Set(rows.map(r => r.season))].sort();
  return { rows, seasons, overall: stats(rows.map(r => r.diff)),
    bySeason: seasons.map(s => ({ season: s, ...stats(rows.filter(r => r.season === s).map(r => r.diff)) })) };
}
const OPEN = summarize(opening), CLOSE = summarize(closing);
const ALL_SEASONS = [...new Set([...OPEN.seasons, ...CLOSE.seasons])].sort();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const f2 = v => (v >= 0 ? '+' : '') + v.toFixed(2);
const COLORS = { open: '#2563eb', close: '#dc2626' };

function histogram(S, label, color) {
  const W = 820, H = 320, L = 55, R = 15, T = 30, B = 45, all = S.rows.map(r => r.diff);
  const bins = new Map();
  for (const d of all) {
    const b = Math.max(-60, Math.min(55, Math.floor(d / 5) * 5));
    bins.set(b, (bins.get(b) || 0) + 1);
  }
  const maxN = Math.max(...bins.values());
  const x = v => L + (v + 60) / 120 * (W - L - R);
  const y = n => H - B - n / maxN * (H - T - B);
  let s = `<svg width="${W}" height="${H}" role="img">`;
  s += `<text x="${W / 2}" y="18" text-anchor="middle" class="t">${label}: histogram (n=${S.overall.n}, seasons ${S.seasons[0]}-${S.seasons[S.seasons.length - 1]}, mean ${f2(S.overall.mean)}, SD ${S.overall.sd.toFixed(2)})</text>`;
  for (const k of [...bins.keys()].sort((a, b) => a - b)) {
    const n = bins.get(k);
    s += `<rect x="${x(k).toFixed(1)}" y="${y(n).toFixed(1)}" width="${(x(k + 5) - x(k) - 1).toFixed(1)}" height="${(H - B - y(n)).toFixed(1)}" fill="${color}" opacity="0.8"><title>${k} to ${k + 5}: ${n} games</title></rect>`;
  }
  s += `<line x1="${x(0)}" y1="${T}" x2="${x(0)}" y2="${H - B}" stroke="#111" stroke-width="1.5"/>`;
  s += `<line x1="${x(S.overall.mean)}" y1="${T}" x2="${x(S.overall.mean)}" y2="${H - B}" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 3"/>`;
  s += `<text x="${x(S.overall.mean) + 4}" y="${T + 12}" class="s" fill="#16a34a">mean ${f2(S.overall.mean)}</text>`;
  for (let v = -60; v <= 60; v += 10)
    s += `<text x="${x(v)}" y="${H - B + 16}" text-anchor="middle" class="s">${v}</text>`;
  s += `<text x="${W / 2}" y="${H - 6}" text-anchor="middle" class="s">points (actual - ${label.toLowerCase()}), 5-pt bins</text>`;
  return s + '</svg>';
}

function grouped(title, valueFn, isSd) {
  const W = 960, H = isSd ? 320 : 380, L = 55, R = 15, T = 42, B = 45;
  const all = [...OPEN.bySeason, ...CLOSE.bySeason];
  const lo = isSd ? 0 : Math.min(...all.map(d => d.mean - d.sd), -5);
  const hi = isSd ? Math.max(...all.map(d => d.sd)) * 1.15 : Math.max(...all.map(d => d.mean + d.sd), 5);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const bw = (W - L - R) / ALL_SEASONS.length;
  let s = `<svg width="${W}" height="${H}" role="img">`;
  s += `<text x="${W / 2}" y="18" text-anchor="middle" class="t">${title}</text>`;
  s += `<rect x="${L}" y="24" width="12" height="12" fill="${COLORS.open}"/><text x="${L + 16}" y="34" class="s">Opening total diff (2023+ only)</text>`;
  s += `<rect x="${L + 220}" y="24" width="12" height="12" fill="${COLORS.close}"/><text x="${L + 236}" y="34" class="s">Closing total diff (all seasons)</text>`;
  if (!isSd) s += `<line x1="${L}" y1="${y(0)}" x2="${W - R}" y2="${y(0)}" stroke="#111" stroke-width="1.5"/>`;
  const draw = (S, color, off, label) => {
    const map = new Map(S.bySeason.map(d => [d.season, d]));
    ALL_SEASONS.forEach((season, i) => {
      const d = map.get(season); if (!d) return;
      const cx = L + bw * (i + 0.5) + off, v = valueFn(d);
      const top = y(Math.max(v, 0)), bot = y(Math.min(v, 0));
      s += `<rect x="${cx - bw * 0.18}" y="${top}" width="${bw * 0.36}" height="${Math.max(1, bot - top)}" fill="${color}" opacity="0.85"><title>${label} ${esc(season)} mean ${f2(d.mean)} SD ${d.sd.toFixed(2)} n=${d.n}</title></rect>`;
      if (!isSd) {
        s += `<line x1="${cx}" y1="${y(d.mean - d.sd)}" x2="${cx}" y2="${y(d.mean + d.sd)}" stroke="${color}" stroke-width="2"/>`;
        s += `<line x1="${cx - 7}" y1="${y(d.mean + d.sd)}" x2="${cx + 7}" y2="${y(d.mean + d.sd)}" stroke="${color}" stroke-width="2"/>`;
        s += `<line x1="${cx - 7}" y1="${y(d.mean - d.sd)}" x2="${cx + 7}" y2="${y(d.mean - d.sd)}" stroke="${color}" stroke-width="2"/>`;
      } else {
        s += `<text x="${cx}" y="${y(d.sd) - 4}" text-anchor="middle" class="s">${d.sd.toFixed(1)}</text>`;
      }
    });
  };
  draw(CLOSE, COLORS.close, -bw * 0.2, 'Closing');
  draw(OPEN, COLORS.open, bw * 0.2, 'Opening');
  ALL_SEASONS.forEach((season, i) => {
    s += `<text x="${L + bw * (i + 0.5)}" y="${H - B + 16}" text-anchor="middle" class="s">${esc(season)}</text>`;
  });
  for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10)
    s += `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="s">${v}</text>`;
  s += `<text x="${W / 2}" y="${H - 6}" text-anchor="middle" class="s">season${isSd ? '' : ' — bar = mean, whiskers = ±1 SD'}; no opening bars before 2023</text>`;
  return s + '</svg>';
}

function table(S, label) {
  const rows = S.bySeason.map(d =>
    `<tr><td>${esc(d.season)}</td><td>${d.n}</td><td>${f2(d.mean)}</td><td>${d.sd.toFixed(2)}</td><td>${f2(d.median)}</td></tr>`).join('');
  return `<h3>${label}</h3><table><tr><th>Season</th><th>n</th><th>Mean</th><th>SD</th><th>Median</th></tr>${rows}` +
    `<tr><td><b>Overall</b></td><td>${S.overall.n}</td><td>${f2(S.overall.mean)}</td><td>${S.overall.sd.toFixed(2)}</td><td>${f2(S.overall.median)}</td></tr></table>`;
}

const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Opening/closing total vs actual total — all seasons</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;color:#111}svg{display:block;margin:18px 0;background:#fafafa;border:1px solid #ddd}
.t{font-size:15px;font-weight:600}.s{font-size:11px;fill:#444}table{border-collapse:collapse;margin:8px 0 20px}td,th{border:1px solid #ccc;padding:4px 10px;text-align:right}</style>
</head><body>
<h2>NBA total vs actual total — all seasons</h2>
<p><b>Opening diff</b> = actual − opening total (2023+ only, opening lines don't exist earlier):
n=${OPEN.overall.n}, mean ${f2(OPEN.overall.mean)} pts, SD ${OPEN.overall.sd.toFixed(2)} pts.</p>
<p><b>Closing diff</b> = actual − closing total_line (all seasons ${CLOSE.seasons[0]}-${CLOSE.seasons[CLOSE.seasons.length - 1]}):
n=${CLOSE.overall.n}, mean ${f2(CLOSE.overall.mean)} pts, SD ${CLOSE.overall.sd.toFixed(2)} pts.</p>
${histogram(OPEN, 'Opening total', COLORS.open)}
${histogram(CLOSE, 'Closing total', COLORS.close)}
${grouped('Mean difference ± SD by season — opening vs closing', d => d.mean, false)}
${grouped('Standard deviation of difference by season — opening vs closing', d => d.sd, true)}
${table(OPEN, 'Opening total diff (2023+)')}
${table(CLOSE, 'Closing total diff (all seasons)')}
<p>Sources: model/nn-aspects/features.csv target; data/clean/nba/games.csv total_points − total_line. Generated ${new Date().toISOString()}.</p>
</body></html>`;
fs.writeFileSync(OUT, html);
console.log(`wrote ${OUT}`);
console.log(`OPENING 2023+ n=${OPEN.overall.n} mean=${f2(OPEN.overall.mean)} SD=${OPEN.overall.sd.toFixed(2)}`);
for (const d of OPEN.bySeason) console.log(`  open ${d.season}: n=${d.n} mean=${f2(d.mean)} SD=${d.sd.toFixed(2)}`);
console.log(`CLOSING all n=${CLOSE.overall.n} mean=${f2(CLOSE.overall.mean)} SD=${CLOSE.overall.sd.toFixed(2)}`);
for (const d of CLOSE.bySeason) console.log(`  close ${d.season}: n=${d.n} mean=${f2(d.mean)} SD=${d.sd.toFixed(2)}`);
