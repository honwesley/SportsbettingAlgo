# Claude: the NBA model, what it is and its starting weights (Dec 14, 2026)

Step 1 of the NBA model. This is the design and the weights I'd start from. Nothing here is measured yet: every number below is a prior that the backtest (step 2) will keep, shrink or throw out.

## What the model is, in one paragraph

The model starts from the sportsbook's line and only predicts **how wrong the line is**. For a spread, the line says "home wins by 4.5"; the model predicts a correction such as "+1.2, so home by 5.7". For a total, the line says 228.5; the model predicts something like "−1.5, so 227". The correction comes from pregame facts the market may under-react to (tired legs, travel, shooting luck that will regress, pace). If the correction is too small to beat the −110 price, there is no bet. This is the "market-plus" setup, the only one that has shown anything so far (v6.1, v6.2). A model that ignores the line (v6 Elo) was worse than the market, so the line is always the base.

Two versions are fit on the same features and compared honestly:
1. **Ridge regression** (a straight-line model with shrinkage): correction = sum of weight × feature. Easy to read, hard to overfit.
2. **Neural network** (a small multi-layer perceptron, written in plain JS): the same features plus the line itself, one hidden layer of 16 units, two outputs (spread correction, total correction). It can learn interactions such as "back-to-back matters more on the road after a long flight". It is trained with weight decay and early stopping, and averaged over 5 random starts. In sports betting a small NN usually does **not** beat ridge, because the signal is tiny and noisy. If it doesn't, we keep ridge and say so.

## How a correction turns into a bet

- NBA final margins vary around the line with a spread of about 12 points (totals about 18). One point of spread correction moves the cover chance by about 3.3%; one point of total correction moves the over chance by about 2.2%.
- At −110 you need 52.4% to break even, so the correction must be at least **0.8 pts on spreads** and **1.1 pts on totals** just to break even. The plan is to bet only at **≥ 1.5 pts (spread)** and **≥ 2.0 pts (total)**, edge-only, flat 1 unit. Thresholds are fixed before the test, not tuned on it.
- Corrections are capped at ±4 points: anything bigger is more likely a data bug than real edge.

## Features and starting weights

All features are known before tip-off, computed only from earlier games. "Diff" means home minus away. Weights are in points of correction per unit of the feature. Positive spread weight = good for the home side.

### Spread correction (home margin vs the line)
| Feature | What it measures | Starting weight | Why |
|---|---|---|---|
| Back-to-back, home team | home played yesterday | −0.5 | B2B is worth about 2 pts; the market prices most of it, maybe not all |
| Back-to-back, away team | away played yesterday | +0.5 | same, mirrored |
| 3 games in 4 nights (diff) | schedule pile-up | −0.3 per game | fatigue beyond the B2B flag |
| Rest days diff (capped at 3) | e.g. 3 days vs 1 | +0.1 per day | small; mostly priced |
| Away team's time-zone shift | zones crossed since last game | +0.15 per zone | body clock; east-to-west early games |
| Altitude: visitor at DEN/UTA on a B2B | thin air on tired legs | +0.5 | known effect, small sample, needs checking |
| Road trip length, away team | games in a row on the road | +0.1 per game after the 3rd | fatigue, capped at 6 |
| Net rating gap vs line-implied gap | season net rating (pts per 100 possessions, shrunk early in the season) minus what the line implies | +0.08 per point | the market can be slow to move on true quality |
| Recent ATS residual (diff, last 10) | how much each team beat or missed its lines lately | −0.05 per point | the market tends to over-react to hot and cold streaks; fade it slightly |
| 3-point luck (diff, last 10) | 3P% above the team's season rate, in % points | −0.10 per % point | hot shooting regresses; the line often chases it |
| Missing rotation value (diff) | minutes-weighted value of regulars ruled out before the game | +0.2 per "starter-equivalent" | mostly priced by the close; bigger at the open |
| Late-season tank/rest flag | team out of playoff contention after Mar 1, or clinched and resting | −0.7 (if home) / +0.7 (if away) | motivation; the market under-adjusts sometimes |
| Home court (post-2020) | home edge shrank after 2020 | 0 (learned) | the line already has home court; the model may correct it by season |

### Total correction (points vs the line)
| Feature | What it measures | Starting weight | Why |
|---|---|---|---|
| Pace gap | both teams' expected possessions (season, last 10 blended) minus line-implied pace | +0.3 per possession | totals that lag pace changes |
| Back-to-back, either team | count of teams on a B2B | −0.4 each | tired legs shoot worse |
| 3-point luck (sum, last 10) | combined hot or cold 3P% | −0.15 per % point | regression; totals chase shooting |
| Recent over/under residual (sum, last 10) | how far both teams' games beat their totals lately | −0.05 per point | fade streaks |
| Free-throw rate (sum) | free throws per shot | +0.2 per standard deviation | fouls stop the clock and add points |
| Altitude game (at DEN/UTA) | | +0.3 | slightly more scoring at altitude, to be checked |
| Missing rotation value (sum) | out players on either team | −0.3 per starter-equivalent | fewer good players = less efficient offense |
| Late-season tank/rest (either team) | | +0.5 | worse defense from deep benches |

Honest expectation: at the closing line most of these will shrink to near zero. The ones most likely to survive are 3-point luck, pace on totals, and schedule fatigue, and they are more likely to show up against **opening** lines than closing ones.

## How it will be tested (step 2)

- **Data:** one row per NBA game from ESPN game summaries: the lines (`pickcenter`), team box scores (for possessions, 3P%, free throws) and injuries. ESPN's odds records (`sports.core.api.espn.com`) add opening lines for about 2023 on. hoopR's parquet files aren't needed for this; Node has no parquet reader.
- **Seasons:** lines exist from about 2016-17. Fit on 2016–2018, then **walk forward**: for each season from 2019-20 to 2025-26, train on every earlier season and test on that one. 2026-27 (this season) stays untouched as a holdout until the rules are frozen. The 2019-20 bubble and the 2020-21 low-crowd season are flagged and reported separately.
- **Scoring:** against the closing line. (1) Does the correction predict anything? Regress what actually happened beyond the line on the model's correction: a slope above zero with a confidence interval that excludes zero means real information. (2) Error versus the line alone. (3) Bets at the thresholds above: record, ROI with a bootstrap interval. (4) Where opening lines exist: **CLV**, whether the line moved toward our pick between open and close. That is the primary test, as in v6.2.
- **Multiple testing:** ridge and NN, spreads and totals, is 4 headline tests. Intervals use a Holm correction across them, and the feature-group ablations are labeled as exploration, never as findings.
- **Leakage tests:** shuffle-the-dates and "feature uses only earlier games" checks, like `test/leakage.test.js`.

## Live testing (step 3)

Same as v6.2: the recorder already logs NBA pregame and live odds (`PregameOdds/`, `LiveOdds/`). A daily paper pass logs each NBA pick at the price it was found, then grades it against the close (CLV) and the result. Retune once a full season of live picks exists, never on a handful of games.

## What I need from Wesley

The NBA lines download isn't in the folder yet: there is no `data/raw/espn/` and no `data/manifests/espn.jsonl`. It may have run from a different folder or stopped. Run it from the repo root (it resumes if stopped; about 1,300 games a season, roughly 15 minutes each, so 2 to 3 hours for 2016 to now):

```
cd ~/Documents/SportbettingAlgo && node model/ingest/espn-odds.js --sport nba
```
