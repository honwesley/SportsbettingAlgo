# Claude: NBA v1 results and live paper tracking (Dec 14, 2026, overnight)

Step 2 and 3 of the NBA model (plan: `2026-12-14-claude-nba-model-plan.md`). Claude wrote, tested and ran everything here on Wesley's Mac.

## Result in one line

**No model beats the NBA line yet.** Ridge, ridge-from-my-starting-weights and the neural net all come out within noise of the closing line on 5 test seasons (5,851 games). The neural net did worse than ridge, as expected with a signal this small. Nothing is proven, so every live pick is a paper pick to test, not a bet.

## Headline tests (pre-registered, Holm-corrected)
| Model | Market | Slope (95% CI) | Holm p | Verdict |
|---|---|---|---|---|
| ridge | spread | 0.31 (−0.44 to 1.06) | 0.64 | no proven signal |
| neural net | spread | −0.14 (−0.60 to 0.32) | 1.00 | no proven signal |
| ridge | total | 0.38 (−0.37 to 1.14) | 0.64 | no proven signal |
| neural net | total | −0.20 (−0.67 to 0.27) | 1.00 | no proven signal |

Bets at the thresholds (spread 1.5+, total 2.0+, −110): ridge spreads 63 bets +7.6% (−15% to +32%); ridge totals 138 bets −8.7%; neural net spreads 287 bets −7.8%, totals 324 bets −14.8% (−26% to −4.5%, the one clearly losing line). My unfitted starting weights: spreads −0.6%, totals +0.7% over about 550 bets each. Full tables: `model/backtesting/results/nba-v1.md`.

## What the data did to my starting weights (ridge_prior, spread)
Kept roughly: 3-point luck (−0.10 → −0.10), recent ATS (−0.05 → −0.06), tank flag (−0.7 → −0.56), back-to-back (±0.5 → about ±0.28), net rating gap (0.08 → 0.06). Shrunk or flipped: altitude on a back-to-back (+0.5 → −0.14), time zones, road trips, rest days. Totals: almost every starting weight shrank to near zero; pace (0.3 → 0.07), free-throw rate flipped negative.

## Data
- `model/build/nba.js` builds `data/clean/nba/games.csv` (13,047 games, 2016-17 to now), `team_games.csv`, `player_games.csv` and `open_lines.csv` from ESPN summaries. Report: `model/reports/nba-games.md`.
- **Gap: 2023-24 and 2024-25 have no lines** (ESPN summaries dropped pickcenter those seasons), and 2025-26 is 81%. The test seasons are 2019-20 to 2022-23 plus 2025-26. Fix: `espn-core-odds.js` now takes `--sport nba` and the builder reads those records, which also carry **opening lines** for the CLV test.
- The downloader stopped at June, so the 2020 bubble playoffs and the July 2021 Finals were missing. It now covers October to September.
- ESPN can't be reached from Claude's side, so both downloads need Wesley's Terminal.

## Features (model/features/nba.js)
25 pregame features from strictly earlier games: schedule (back-to-backs, 3 in 4, rest, time zones, altitude, road trips), shrunk net/offense/defense ratings and pace, last-10 form, 3-point luck, recent ATS and over/under residuals, free-throw rate, missing regulars, tank flag, and context. Leakage test in `test/nba.test.js`: changing every later result moves no earlier feature.

## Models (model/backtesting/nba-v1.js)
Walk-forward; λ and the net's weight decay are tuned on the last training season. The neural net is a 16-unit tanh MLP written in plain JS, with 2 outputs, early stopping and 5 seeds averaged. Its sanity checks are in the test file: on simulated data it finds a planted edge and finds nothing in pure noise. The frozen live models are saved to `model/nba/nba-v1-model.json`.

## Live paper tracking (tools/paper-nba.js)
For every upcoming NBA game the recorder prices, it logs the spread and total once, at the first line seen, with the corrections from ridge, ridge_prior and the neural net. Each model "picks" only past its threshold. `--report` shows each model's record, ROI and CLV, plus the line-move slope (does the line move toward the correction?), which is the fastest honest test. It's wired into `tools/paper-daily.js` (9 AM). Log: `Logs/paper-nba-v1.jsonl`. Limitation: the "missing players" features are 0 for upcoming games.

## Next
1. Wesley: run the two downloads, then rebuild and re-run (commands in the thread).
2. Re-score with 2023-24 and 2024-25 added, plus an **opening-line** section (bet at the open, grade on CLV), the test that found the NFL totals lead.
3. Let paper tracking run for a few hundred games before retuning anything.

## Extra backtests (Dec 14, afternoon): `model/backtesting/nba-v1-explore.js`
Full tables: `model/backtesting/results/nba-v1-explore.md`. All of it is exploration (about 90 tests), so it's corrected with Benjamini-Hochberg.
- **Each feature alone:** none of the 22 shows signal beyond the line (every BH q = 0.95). The best is 3-point luck on spreads, with p = 0.19.
- **Dropping feature groups:** dropping the *schedule* group (back-to-backs, rest, travel, altitude) makes both models a little better. Spread slope goes 0.31 → 0.67 and total slope 0.38 → 0.80, both just above zero. The schedule features look like noise the market already prices, and they're a candidate to cut. That's one result out of 16 ablations, so it's a lead, not a finding.
- **Threshold sweep:** at every minimum correction from 0.5 to 3 points, no ROI interval is clearly above zero. The bigger samples (0.5 to 1 point) run −1% to −7%, about the cost of the −110 price.
- **Subsets** (playoffs, first 10 games, big spreads, back-to-backs, tanking season): nothing holds up. The best cells are small (first 10 games: spreads +11.9% on 29 bets).
- **Simple market biases, no model** (9,600+ games, 2016-17 to 2025-26): home teams cover 49.8%, overs hit 50.0%, and no favorite/underdog or total bucket and no single season is different from 50% after correction. Moneylines by price: every bucket loses about the vig (−2% to −6%), except +250 to +500 underdogs at +4.4% on 2,202 bets, which is within noise (about ±7.6%).

**Bottom line:** the NBA closing line is efficient against everything tried here. The two tests that could still find something are (1) **opening lines** (the market is softer early; the CLV section is built into `nba-v1.js` and fills in once `espn-core-odds.js --sport nba` runs) and (2) **live paper CLV** from `tools/paper-nba.js`.

## Full data and opening lines (Dec 14, evening)
After `espn-core-odds.js --sport nba --from 2023`, every season from 2016-17 on has lines (13,222 games), and 2023-24 on has opening lines. Opening and closing lines are taken from the same book's record (ESPN BET, DraftKings). Betfair's NBA "opens" are left out because they're often not lines at all (a total of 175 against a 227 close), and so are moves over 6 points (spread) or 10 (total).

**Closing line, 7 test seasons (8,917 games):** still no proven signal. Ridge spreads slope 0.45 (−0.09 to 0.99), ridge totals 0.54 (−0.16 to 1.25), Holm p 0.20 for both. The neural net is ~0 and loses on totals (−13.1%).

**Opening line, 2023-24 to 2025-26 (2,590 games), CLV = points the line moved toward the pick by the close:**
| Market | Model | Bets | Mean CLV (95% CI) |
|---|---|---|---|
| total | starting weights (unfitted) | 225 | **+0.74 (0.31 to 1.17)** |
| total | starting weights without missing players | 208 | +0.56 (0.12 to 0.99) |
| spread | ridge | 33 | +0.70 (0.08 to 1.31) |
| spread | starting weights | 219 | +0.18 (−0.10 to 0.45) |
| total | ridge, ridge_prior, NN | 22–48 | negative, not significant |

The totals lead comes from pace and the efficiency projection: drop either one and it fades. "Missing players" is removed for the confirmation because live picks can't see who sits.

**Pre-registered holdout, 2026-27 at the open** (`model/backtesting/nba-v1-holdout.js`, 355 games, 2 tests, Holm):
- T1 totals, starting weights without missing players: **20 bets, mean CLV +1.35 (0.08 to 2.62), Holm p 0.038: passes, barely.** ROI at the open −4.5%, and only 55% of picks beat the close.
- T2 spreads, frozen ridge: 0 bets in the holdout (it rarely reaches 1.5 points), so this is untested.

**Verdict:** NBA totals at the opening line are a real lead, the same shape as the NFL totals result. It's confirmed only barely, on 20 bets, so it's not a proven edge. Live paper tracking is the test. `tools/paper-nba.js` now also logs the starting weights as model `start`, and it logged its first 11 games tonight.
