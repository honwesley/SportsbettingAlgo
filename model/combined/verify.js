#!/usr/bin/env node
// Re-runs the Line Move, hypotheses and combined-model backtests on THIS Mac's data and prints one compact summary to paste back.
//   cd ~/Documents/SportbettingAlgo && node model/combined/verify.js
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), R = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'results', f), 'utf8'));
const run = f => execFileSync(process.execPath, [path.join(__dirname, f)], { cwd: ROOT, stdio: 'pipe', maxBuffer: 64e6 });
const p = v => v == null || !isFinite(v) ? '-' : (100 * v).toFixed(1) + '%', s = v => v == null || !isFinite(v) ? '-' : (v >= 0 ? '+' : '') + v.toFixed(2);
console.log('VERIFY ' + new Date().toISOString().slice(0, 16) + 'Z  node ' + process.version);
for (const f of ['data/clean/nba/games.csv', 'data/clean/nba/open_lines.csv', 'data/features/nba.csv', 'model/intra-game/quarters.csv']) {
  const b = fs.readFileSync(path.join(ROOT, f));
  console.log('data ' + f + ' rows=' + (b.toString().split('\n').filter(Boolean).length - 1) + ' md5=' + crypto.createHash('md5').update(b).digest('hex').slice(0, 8));
}
for (const f of ['line-move.js', 'hypotheses-13.js', 'combine.js', 'combined-net.js', 'line-move-structures.js']) { process.stdout.write('running ' + f + ' ...\n'); run(f); }
const lm = R('line-move.json');
console.log('\nLINE MOVE graded=' + lm.graded + ' ' + lm.from + '..' + lm.to + ' corr=' + lm.corr.toFixed(3));
console.log('thr   n     toward  none   against avgMv  2+your  hold    mid1+   mid2+   mid3+   midRate2');
for (const t of lm.tiers) console.log([String(t.threshold).padEnd(4), String(t.n).padEnd(5), p(t.toward).padEnd(7), p(t.none).padEnd(6), p(t.against).padEnd(7), s(t.avgMove).padEnd(6), p(t.ge[1]).padEnd(7),
  ...[0, 1, 2, 3].map(N => p(t.plans[N].roi).padEnd(7)), p(t.plans[2].middleRateWhenHedged)].join(' '));
console.log('LINE MOVE by season (1.5+: n toward against hold | 1+: n toward against hold)');
for (const [S, x] of Object.entries(lm.seasons)) console.log('  ' + S + ' graded=' + x.n + ' | ' + [x.t15, x.t1].map(t => t.n + ' ' + p(t.toward) + ' ' + p(t.against) + ' ' + p(t.hold)).join(' | '));
console.log('  (no opening lines exist in the data before 2023-24, so Line Move cannot be tested earlier)');
const st = R('line-move-structures.json');
console.log('\nSTRUCTURES graded=' + st.graded + ' (all legs bought at the opener, fair price + Gold fees)');
for (const r of st.rows.filter(r => r.t >= 1.5)) console.log('  ' + (r.t + '+').padEnd(5) + (r.name + (r.X ? ' ' + r.X : '')).padEnd(34) + String(r.n).padStart(5) + ' any ' + p(r.anyWin).padStart(6) + ' both ' + p(r.bothWin).padStart(6) + ' ROI ' + p(r.roi));
console.log('\nHYPOTHESES  id  closeN closeWin  openN openWin  CLV');
for (const h of R('hypotheses-13.json')) console.log(h.id.padEnd(11) + String(h.close.n).padStart(6) + ' ' + p(h.close.win).padStart(6) + String(h.open.n).padStart(7) + ' ' + p(h.open.win).padStart(6) + ' ' + s(h.open.clv));
const c = R('combine.json');
console.log('\nCOMBINE pregame (lean2+: n win | MAE)');
for (const [k, v] of Object.entries(c.stages.pre)) console.log('  ' + k.padEnd(26) + String(v.lean2.n).padStart(5) + ' ' + p(v.lean2.win).padStart(6) + ' | ' + v.mae.toFixed(3));
for (const st of ['q1', 'half', 'q3']) console.log('  MAE ' + st + ': ' + Object.entries(c.stages[st]).map(([k, v]) => k.split(' ')[0] + '=' + v.mae.toFixed(2)).join(' '));
const cn = R('combined-net.json'), names = Object.keys(cn).filter(k => k !== 'agree');
console.log('\nCOMBINED NET vs individual, every season, lean 2+ vs close (n win)');
console.log('  ' + names.map((k, i) => (i + 1) + '=' + k).join('  '));
for (const k of names) console.log('  ' + (names.indexOf(k) + 1) + ' all: ' + cn[k].lean2.n + ' ' + p(cn[k].lean2.win) + '  3+: ' + cn[k].lean3.n + ' ' + p(cn[k].lean3.win) + '  MAE ' + cn[k].mae.toFixed(3));
for (const S of Object.keys(cn[names[0]].lean2.bySeason)) console.log('  ' + S + ': ' + names.map((k, i) => (i + 1) + ') ' + (cn[k].lean2.bySeason[S] ? cn[k].lean2.bySeason[S][0] + ' ' + p(cn[k].lean2.bySeason[S][1]) : '-')).join('  '));
console.log('  net+SOT agree 2+: ' + cn.agree.n + ' ' + p(cn.agree.win));
console.log('  forward clean breaks=' + c.forward.clean + ' lean wins=' + c.forward.leanWins + '/' + c.forward.leanN);
