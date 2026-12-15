#!/usr/bin/env node
// Print entire NBA model in plain text. Run: node tools/describe-model.js
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');
const read=p=>{try{return fs.readFileSync(path.join(R,p),'utf8')}catch(e){return null}};
const json=p=>{const t=read(p);try{return t?JSON.parse(t):null}catch(e){return null}};
const grab=(t,re)=>{const m=t&&t.match(re);return m?m[1]:'unknown'};
const S=(t,b)=>console.log('\n## '+t+'\n'+b);

console.log('# SPORTS ALGO — NBA MODEL (generated '+new Date().toISOString()+')');
console.log('Paper only. Win-first 90/10 (D-028). Quarter-Kelly. Max price 80%.');

S('1. Pregame totals (H-NBA-115 fitted, H-NBA-270 paper)',
`Correction to opening total = weighted sum:
 pace_dev 0.214, eff_total_gap 0.176, b2b_count -0.051, luck3_sum -0.102,
 ou10_sum +0.072, ftr -0.106, altitude 0.160, missing_sum -0.676, tank_sum 0.529
Bet paper when |correction|>=2 (tiers 2-2.5=1u, 2.5-3=1.5u, 3+=2u).
OOS CLV ~1.20pts thr2 vs priors 0.59. Edge at OPEN, gone by close.
Paper settled/win/CLV: see Logs/paper-nba-fitted.jsonl via tools/paper-nba-fitted.js`);

S('2. Pregame spread (H-NBA-1153)',
`spread_corr = -0.286*rest_diff + 0.771*missing_diff + 0.338*missing_sum - 0.165*tank_sum
Paper home/away when |spread_corr|>=1 (1-1.5=1u, 1.5+=1.5u).
OOS: 74 bets, CLV 2.05, cover 60.8% (small sample).`);

const picks=json('nba-picks.json');
S('3. Derived moneyline + current picks',
`No historical ML opens (paid data rejected). ML derived from spread:
 winProb = logistic(-spread/12), American odds from prob. Recorder captures real ML going forward.
nba-picks.json: ${picks?JSON.stringify(Object.keys(picks))+' games='+(picks.games?picks.games.length:'unknown'):'unknown (run tools/nba-picks.js)'}`);

S('4. Upset / record stats',
`Upset = winner pregame record worse. 12,354 games: upset rate 35.7%,
record favorite wins 62.1%, spread favorite wins 67.8%.
By record gap: 0-10% upset 43.1%, 10-20% 38.2%, 20-30% 29.8%, 30%+ 23.9%.
Used for predicted-winner vs record-favorite flag, not yet a bet trigger.`);

let buckets='unknown';
try{const H=require(path.join(R,'js/core/halftime-projection.js'));
 buckets=H.BUCKETS.map(b=>b[2]+': '+(b[1]>0?'+':'')+b[1]).join(', ')}catch(e){}
S('5. Intra-game halftime projection',
`Buckets 2H-1H adj: ${buckets}
pred2H = 0.70*(1Htotal+adj) + 0.30*(pregameTotal/2)
Win%: expected final margin / sigma 11.5, spread edge damped in blowouts.
Walk-forward MAE final total 12.09 vs naive 13.95; with pregame 11.94 vs 13.82.
Starter min 30.8 (close) -> 27.0 (21+ blowout). Calibration: overconfident 60-90% buckets.`);

const lr=read('js/core/live-reeval.js')||'';
S('6. Live re-evaluation + power score',
`Signal stale price -> Wesley inputs live price -> true% vs live, edge, drawbacks, TAKE/PASS.
Score weights in code: ${grab(lr,/score = ([^;]+)/)} (90% win / 10% edge, D-028)
Power HIT_W: ${grab(read('js/core/model.js')||'',/HIT_W\s*=\s*([0-9.]+)/)}
Max price cap 80% (D-027). Paper bets log only when online/confirmed; no offline fills.
Live lines lag 1-2 min; stale edge is not real.`);

const reg=json('model/backtesting/hypotheses/registry.json');
let counts='unknown';
if(reg){const arr=Array.isArray(reg)?reg:(reg.hypotheses||Object.values(reg));
 const c={};arr.forEach(h=>{const s=(h&&(h.status||h.verdict))||'unknown';c[s]=(c[s]||0)+1});
 counts='total '+arr.length+' '+JSON.stringify(c);
 const conf=arr.filter(h=>/confirm/i.test(h.status||h.verdict||''))
   .map(h=>h.id||h.name).filter(Boolean);
 counts+='\nConfirmed: '+(conf.join(', ')||'unknown');}
S('7. Hypotheses registry',counts+
`\nRule D-024: idea->hypothesis->backtest->Total Model, confirmed >=52.5% only.
Watchlist 51.5-52.5% (e.g. H-NBA-021 long road trips). Rejected flips tested: betting NO did not beat vig.`);

const asp=json('model/nn-aspects/aspects.json');
S('8. Neural nets (H-NBA-NN)',
`Per-aspect MLP aspects: ${asp?Object.keys(asp.aspects).join(', '):'unknown'}
Arch: ${asp?JSON.stringify(asp.arch):'unknown'}
Verdict HYP=0: NN beat linear MSE most aspects but directional ~50%;
combined predictions shrank to ~0, zero threshold bets, corr 0.017.
NOT in live model. Linear fitted remains operative.`);

const dec=read('documentation/DECISIONS.md')||'';
const d28=grab(dec,/(## D-028[^\n]*)/);
S('9. Decisions / staking',
`${d28}
Quarter-Kelly always. Staking tiers above. NBA-only recorder bets/alerts;
other leagues recorded/archived only. UI deferred until NBA model finishes.`);

S('10. Data sources',
`ESPN public APIs + DraftKings via ESPN, Kalshi recorder, opening lines 2023-24+
(same-book open/close, Betfair excluded), box scores 14,080 summaries,
quarters.csv 14,072 games, LiveOdds/PregameOdds recorder archive.`);

S('11. NOT in model / gaps',
`No historical ML opens, quarter/team-total/prop lines, timestamped injuries/lineups,
referee data, public betting %, live odds history before recorder.
NN not included. Live blowout edge not CLV-proven. No proven ROI anywhere yet;
paper CLV on fresh bets is final judge (need 50-100).`);
console.log('\nEND');
