# Brief: write the v5 backtest script for the current Sports Algo model (Dec 14, 2026)

From Claude, for the next AI working on this repo. **Your job is to WRITE ONE SCRIPT, not to run the backtest.** The owner, Wesley, runs it in his Terminal and pastes the output back. Assume you have no network access and no access to his data folder. Everything you need to know about the data is in this brief.

Read first: `messages/README.md` (rules for agents), `model/contracts/games.md` (the game table), `model/backtesting/MODEL_BACKTESTING_PLAN.md` (the win-first policy section).

## What to build

`model/backtesting/v5-current-model.js`: plain Node (v18+), CommonJS, **no npm dependencies**, like everything in `tools/` and `model/`. Wesley runs it from the repo root:

```
cd ~/Documents/SportbettingAlgo
node model/backtesting/v5-current-model.js            # NFL and college football
node model/backtesting/v5-current-model.js --sport nfl
```

It should finish in a few minutes and print the summary described under **Output** to the terminal. Wesley pastes that summary into chat, so keep it under about 150 lines and make it readable as plain text.

Also add `test/v5-backtest.test.js`, which runs the script's functions on a tiny made-up table (see **Tests**). Tests run with `node test/<name>.test.js` and print `<name>: all checks passed`.

Do not change `js/core/model.js` or anything in `model/build/`. Don't commit: Wesley commits himself. When you're done, write a note in `messages/` that names every file you changed, and add it to `messages/README.md`.

## The data (already on Wesley's Mac)

`data/clean/nfl/games.csv` and `data/clean/cfb/games.csv`, one row per game. Read them with `require('../build/common.js').readGames(file)`, which turns numbers into numbers and `completed` / `neutral` into booleans. Columns used here:

- `game_id`, `season` (the year the season starts), `week`, `season_type` (`regular` / `postseason`), `kickoff_utc`, `home_team`, `away_team`, `neutral`
- `home_level` / `away_level`: `nfl`, `fbs`, `fcs`, ... College: keep games with at least one `fbs` team.
- `spread_home`: the home line as a sportsbook shows it (−3 = home favored by 3). `total_line`.
- `ml_home`, `ml_away`: American odds (−150, +130). Often missing in college before 2021.
- RESULT columns (only for settling and scoring, never as inputs): `completed`, `home_score`, `away_score`, `margin_home` (home − away), `total_points`.

Coverage: the NFL table covers 2011–2025 fully, with a closing spread, total and moneyline for every game. 2026 is in progress. College football (FBS) has spreads from 2013, totals for about 90% of games, and moneylines from 2021 (about 85–93%). 2011–2012 college games have no lines, so skip them. Use only `completed` games that have a `spread_home`.

The CSVs live under `data/`, which is gitignored. Respect the `SA_DATA_DIR` environment variable: `common.js` already exports `DATA`.

## The model being tested

`js/core/model.js` loads in Node: `const M = require('../../js/core/model.js')`. Before kickoff, the site's pregame model takes the market's spread as the mean margin and the total as the mean total, then builds a score distribution around them using sport settings in `M.SPORTS.nfl` and `M.SPORTS.cfb` (`sdM`, `sdT`, key numbers). So its spread and total probabilities sit near 50% by construction. The interesting part is the **moneyline**: the model turns the spread into a win probability, and that probability can disagree with the moneyline price.

Use these calls; this is how `model/backtesting/run-15-game-baseline.js` already does it:

```js
const amP = o => o < 0 ? -o / (-o + 100) : 100 / (o + 100);   // American odds -> implied probability (with vig)
const c = M.SPORTS[sp], j = amP(-110);
const I = { hs:0, as:0, period:0, clock:0, poss:0, ytg:75, down:NaN, dist:NaN, runH:0, runA:0, runMin:0, pp:2, rounds:3,
  preSp: g.spread_home, preTot: g.total_line ?? NaN, preMLh: amP(g.ml_home), preMLa: amP(g.ml_away),
  mlH: amP(g.ml_home), mlA: amP(g.ml_away), spLine: g.spread_home, spH: j, spA: j,
  totLine: g.total_line ?? NaN, ov: j, un: j, dsY: NaN, dsN: NaN,
  mom: .4, thresh: .03, fee: 0, maxP: .70, bank: 1000, kelly: .25, sdM: c.sdM, sdT: c.sdT, blow: true };
const r = M.model(I, c);                                   // distributions r.D.pm (margin) and r.D.pt (total)
const P = M.price(I, r, { h: g.home_team, a: g.away_team }); // P.wH = model P(home wins); P.sides = every bet with mp, cost, edge, ev, power
const rec = M.recommend(P, I);                              // rec.best = the site's own pick, or null
```

Side keys: `mlH`, `mlA`, `spH`, `spA`, `ov`, `un`. Missing values must be `NaN`, not `null`: the model checks `isFinite`, and `isFinite(null)` is true in JS, which is a known trap in this repo. If `amP` gets a missing number it must return `NaN`. `M.pair(I.mlH, I.mlA)` gives the market's de-vigged moneyline probabilities (`.fa` = home, `.both` = true when both prices exist).

## Assumptions (print them at the top of the output)

- Spread and total prices aren't in the free data, so assume −110 on both sides. Moneylines use the real recorded prices.
- Fee 0. Sportsbook prices already include the vig.
- Flat 1-unit stakes. A push returns the stake. ROI = units ÷ number of bets (pushes included). A win at American odds `o` pays `o<0 ? 100/-o : o/100` units.
- An NFL tie (margin 0) is a push on the moneyline and is left out of calibration.
- All bets are at the closing price.

## What to measure

1. **Calibration of the model's win probability** (`P.wH`) on decided games. Print the Brier score and log loss, and a 10-bin table (predicted 0–10%, ..., 90–100%: count, average predicted, actual home win rate). On games with both moneylines, also print the same scores for the market's de-vigged probability (`M.pair(...).fa`), side by side with the model's. This answers whether the model's win probability beats the moneyline market's.
2. **Edge-first policy** = the site's own pick, `rec.best` (edge ≥ 3 points, EV > 0, price ≤ 70%). Settle every pick and report the results for all picks, then split by market (moneyline / spread / total).
3. **Win-first policy** (moneyline only), per `MODEL_BACKTESTING_PLAN.md`:
   - Walk-forward calibration. For each test season, fit a logistic recalibration `p' = sigmoid(a + b·logit(p))` on decided games from **earlier seasons only** (Newton's method is about 15 lines). Skip a season with fewer than 200 earlier games.
   - `floor = p' − 0.02` for the side (home uses `p'` of `wH`, away uses `p'` of `1 − wH`). `cost` = that side's implied price `amP(odds)`.
   - Eligible when `floor ≥ minP`, `floor − cost ≥ −0.05`, and `cost ≤ 0.80`. Take at most one bet per game: the highest floor, ties broken by `floor − cost`.
   - Run with `minP` = 0.60, 0.65 and 0.70. Split each run by edge bucket: positive, 0 to −2 points, −2 to −5 points.
   - **Label negative-edge buckets "high hit rate / negative expected value"** whenever ROI is below 0. This is required by the plan and by Wesley's own rule: report the cost honestly.
4. **For every bet group** print: count, wins / losses / pushes, win rate, average model probability, average price paid (= break-even win rate), units won, ROI, a 95% bootstrap range for ROI (1,000 resamples, fixed seed so reruns match), and worst drawdown in units.
5. **By season:** games, model Brier, edge-first bet count and ROI. A short table per sport.
6. **CLV:** don't fake it. Print one line saying it isn't measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (`tools/live-odds.js`) going forward.

## Output

Print to the terminal, in this order, per sport:

```
=== NFL 2011-2026: 4,0xx games with a spread ===
Assumptions: ...
Win probability: model Brier 0.xxx, log loss 0.xxx (n=...)
Same games with moneylines: model Brier 0.xxx vs market 0.xxx | log loss 0.xxx vs 0.xxx
Calibration: (10 rows)
Edge-first: (All / Moneyline / Spread / Total rows)
Win-first 60% / 65% / 70%: (rows + bucket rows, negative-EV labels)
By season: (rows)
```

End with one line per sport: `SUMMARY nfl: model Brier X vs market Y; edge-first N bets ROI Z% (range A% to B%); win-first-65 N bets win W% at avg price P%, ROI R%`.

Also write the full result as `model/backtesting/results/v5-current-model.md` (the same tables in markdown) and `.json`. Write every bet to `data/backtests/v5-current-model-bets.csv` with columns `game_id,season,policy,side,model_p,price,edge,odds,result`. If a game table is missing, print `No data/clean/<sport>/games.csv yet: run node model/build/<sport>.js` and carry on with the other sport.

## Tests (test/v5-backtest.test.js)

Export the pure functions from the script (`require.main === module` guards the run). Use a hand-made table of about 6 games: no files, no network. Check at least the following:

- `amP(-150)=0.6`, `amP(+150)=0.4`, missing gives NaN. Payout at −150 is 0.6667 units and at +130 is 1.3.
- Settlement: home −3 winning by 3 on the spread is a push. A tie is a push on the moneyline. Over and under work, including a total that lands exactly on the line.
- Walk-forward: changing a later season's results doesn't change an earlier season's calibration or bets. Same idea as `test/leakage.test.js`.
- The win-first filters reject `floor < minP`, `floor − cost < −0.05` and `cost > 0.80`, and pick the highest floor.
- A fixed bootstrap seed gives the same ROI range twice.
- Stats on a known bet list: 2 wins at −110, 1 loss and 1 push gives units +0.818 and ROI +20.5%.

## What not to claim

This tests the CURRENT market-anchored model, so expect spread and total picks to be rare and moneyline picks to come from the spread vs moneyline disagreement. Closing prices aren't the prices Wesley would actually get. A small bet count means a wide ROI range: say so. No result here counts as "measured performance" of a future fitted model (v6).
