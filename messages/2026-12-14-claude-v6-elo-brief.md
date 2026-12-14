# Brief: v6 team ratings (Elo) and a fitted model, NFL and college football (Dec 14, 2026)

From Claude, for ChatGPT (or any AI) working on this repo. **Your job is to WRITE CODE, not to run it.** Wesley runs your script in his Terminal and pastes the output back. You have no network and no access to his `data/` folder. Everything you need about the data is here and in the files named below.

Read first:
- `messages/README.md`: the rules for agents.
- `model/contracts/games.md`: the game table, and which columns are pregame vs result.
- `messages/2026-12-14-claude-v5-backtest-brief.md` and `messages/2026-12-14-claude-v5-review.md`: the scorecard you must match.
- `model/backtesting/v5-current-model.js`: reuse its exported helpers, don't copy them.

## Why
v5 showed that the site's current model is exactly as accurate as the betting market (NFL Brier 0.211 vs 0.210, CFB 0.178 vs 0.178). It copies the closing line, so it can't find value. The edge-first ROI was "not proven" in both leagues. v6 gives the model **its own opinion of each team, built only from games already played**, then tests it the same way. The market is used only to price bets and as the benchmark, **never as an input to the model**.

## What to build (plain Node 18+, CommonJS, no npm dependencies)

1. `model/ratings/elo.js`: a team-rating engine (pure functions, no file I/O).
2. `model/backtesting/v6-elo-model.js`: builds the ratings, fits the model walk-forward, scores it, and prints the scorecard.
3. `test/v6-elo.test.js`: prints `v6-elo: all checks passed`.
4. A note in `messages/` naming every file you changed, plus a line in `messages/README.md`.

Don't change `js/core/model.js`, `model/build/*`, `model/ingest/*` or the v5 script. Don't commit: Wesley commits himself.

Run commands (put them at the top of the script):
```
cd ~/Documents/SportbettingAlgo
node model/backtesting/v6-elo-model.js                  # NFL and college football
node model/backtesting/v6-elo-model.js --sport nfl
node test/v6-elo.test.js
```
It should finish within a few minutes on a laptop.

## Data
`data/clean/nfl/games.csv` and `data/clean/cfb/games.csv`. Read them with `require('../build/common.js').readGames(file)`, and respect `SA_DATA_DIR` (`common.js` exports `DATA`).
- NFL: 1999–2026, with closing spread, total and moneyline for every game from 2006 on.
- College football: 2011–2026, all divisions. FBS spreads start in 2013, moneylines in 2021. Swapped moneylines have already been removed.
- Columns: `game_id, sport, season, week, season_type, kickoff_utc, home_team, away_team, home_id, away_id, neutral, home_group, away_group, home_level, away_level, spread_home, total_line, ml_home, ml_away` (pregame) and `completed, home_score, away_score, margin_home, total_points` (result). `spread_home` −3 means home is favored by 3.

**Rating teams:** use every completed game, all divisions in college, so FCS teams get ratings too. **Scoring and betting:** NFL seasons 2011–2025, and college games with an FBS team in 2015–2025. Leave out 2026, which is in progress, but print its bets as a separate "2026 so far" row.

## The model

### A. Elo (`model/ratings/elo.js`)
Implement the standard margin-of-victory Elo:
- Expected home win = `1 / (1 + 10^(-(Rh − Ra + HFA·(neutral?0:1)) / 400))`.
- Update = `K · MOVmult · (result − expected)`, with `MOVmult = ln(|margin| + 1) · 2.2 / (0.001·|eloDiffOfWinner| + 2.2)`. A tie has result 0.5.
- Between seasons, pull each team back toward the mean: `R = mean + (1 − regress)·(R − mean)`. In college, use the mean of the team's level: FBS, FCS and others separately. A new team starts at its level's mean. Suggested start: FBS 1500, FCS 1200, lower levels 1000.
- Export `rateGames(games, params)`. It walks the games in kickoff order and returns, **for every game, the ratings BEFORE that game** (`elo_home_pre`, `elo_away_pre`), plus the final table. Games at the same kickoff time must not see each other's results. The same pattern is in `model/build/features.js` `priorForm`.
- Parameters: `K`, `HFA`, `regress` (e.g. NFL K 20, HFA 48, regress 1/3; college K 25, HFA 55, regress 0.4).

### B. Hyperparameters
Tune `K`, `HFA` and `regress` with a small grid search **only on seasons before the first test season**: NFL 2002–2010 (1999–2001 is warm-up), college 2012–2014 (2011 is warm-up). The score is log loss of the Elo win probability. Print the chosen values. Never tune on test seasons.

### C. Fitted margin model (walk-forward by season)
For each test season S, fit on all earlier seasons only (NFL from 2002, college from 2012):
- Features, all pregame: `eloDiff = elo_home_pre − elo_away_pre`, `hfa = neutral ? 0 : 1`. Also `priorForm` from `model/build/features.js`: season margin and last-5 margin for both teams, with games-played counts. Use 0 when a team has played no games, plus an indicator for that. College only: an `fbs_vs_lower` flag.
- Target: `margin_home`. Fit ordinary least squares with a small ridge penalty (write the normal equations yourself; there are about 10 features). Predicted margin = `mu`.
- Error size: `sd` = residual standard deviation on the training seasons.
- Win probability: `P(home) = Phi(mu / sd)`, where Phi is the normal CDF (`erf` approximation). Then recalibrate with logistic `p' = sigmoid(a + b·logit(p))`, fitted on training seasons only.
- Cover probability for a spread `s`: `P(margin + s > 0) = Phi((mu + s) / sd)`. Use half-point continuity at whole-number spreads, or report pushes separately.
- Totals (optional, nice to have): predict `total_points` the same way from each team's points-for and points-against form. If you skip totals, say so in the output.

**The market (`spread_home`, `total_line`, moneylines) must not appear in any feature or fit.** The test must prove it (see Tests).

### D. Bets (same rules as v5 so the two compare)
- Prices: moneylines at the recorded odds, spreads and totals at −110 (`amP(-110)` = 52.38%). Fee 0, flat 1 unit, a push returns the stake.
- **Edge-first:** for each game, look at moneyline home/away, spread home/away and (if built) over/under. Edge = model probability − price. Bet the single best side with edge ≥ 3 points, EV > 0 and price ≤ 70%. One bet per game. Also report by market.
- **Win-first:** moneyline only, exactly as in v5 (floor = p' − 0.02, minP 60/65/70%, edge floor −5 points, price ≤ 80%). Wesley hasn't picked a policy, so keep it, but it's secondary.
- Suspect-price guard, as in v5: |model − market de-vigged| > 0.10 on a moneyline goes in its own row, out of the headline. **Also** add a spread guard: |mu − (−spread_home)| > 10 points goes in its own row.

## The scorecard (print to terminal; same layout as v5 so Wesley can compare)
Per sport:
1. The assumptions block, plus the chosen Elo parameters and the training/test seasons.
2. **Win probability:** model Brier and log loss vs the market's de-vigged moneyline on the same games, and vs v5's current model. v5's current model is market-anchored, so its numbers equal the market's; you can import `scoreGame` from the v5 script to recompute them.
3. **Margin accuracy (the key new test):** mean absolute error of `mu` vs the actual margin, next to the closing spread's MAE (`−spread_home` as the market's predicted margin). Then the **signal test**: regress `(actual margin + spread_home)` on `(mu + spread_home)`. Print the slope with a 95% interval and the correlation. A slope interval above 0 means the model knows something the line doesn't. Near 0 means it doesn't.
4. A 10-bin calibration table.
5. Edge-first: All, Moneyline, Spread, Total, the price bands, and the suspect rows. Each row has n, W-L-P, win %, model %, price %, units, ROI, 95% bootstrap range, drawdown, and "not proven" when the range includes 0.
6. Win-first: 60/65/70% with the edge buckets, as in v5.
7. By season: games, model Brier, market Brier, model MAE, spread MAE, edge-first n and ROI.
8. Top 10 and bottom 5 teams by current Elo, as a sanity check: Wesley will see right away whether the ratings look sane.
9. The CLV line, as in v5.

End with one line per sport:
`SUMMARY nfl v6: Brier model X vs market Y; MAE model A vs spread B; signal slope S (lo to hi); edge-first N bets ROI R% (lo to hi) [not proven]; spread bets N ROI R%`

Also write `model/backtesting/results/v6-elo-model.md` and `.json`, every bet to `data/backtests/v6-elo-model-bets.csv` (same columns as v5), and the end-of-season ratings to `data/backtests/v6-elo-ratings.csv`.

## Tests (test/v6-elo.test.js, tiny made-up tables, no files)
- Elo by hand on 3 games: the win probability formula, the update size with the MOV multiplier, and a tie.
- **Leakage:** change every result from time T on. No `elo_*_pre`, prediction or bet for a game with kickoff ≤ T may change. Same idea as `test/leakage.test.js`.
- **No market input:** change every `spread_home`, `total_line` and moneyline. `mu`, `sd` and the model probabilities must not change; only bets and prices may.
- **Walk-forward:** the season-S fit uses no season-S or later rows. For example, the fit for season S must be the same whether or not seasons after S exist.
- Season regression moves a 1700 team to 1600 with regress 1/3 and mean 1400.
- Ridge OLS recovers a known line from noiseless data.
- `Phi(0) = 0.5`, and `Phi(1.96) ≈ 0.975`.

## Honesty rules
- These are closing prices. Real bets get other prices.
- "Not proven" goes on every ROI whose range includes 0.
- If the signal slope interval includes 0, the SUMMARY must say the model shows no proven information beyond the line, whatever the ROI says.
- Nothing here counts as live performance. v6 only says whether ratings add information to the line in past seasons.
