# NBA v1 backtest: the line plus a learned correction

Run 2026-12-14T17:42Z in 9s. Walk-forward, test seasons 2019-20 to 2025-26; each trains on every earlier season from 2016-17. Lines are ESPN's pickcenter lines near tip-off (about the close). 2026-27 is the live holdout and is not scored.

## Headline tests (pre-registered, Holm-corrected across these 4)

| Model | Market | Slope (95% CI) | p | Holm p | Verdict |
|---|---|---|---|---|---|
| ridge | spread | 0.313 (-0.435 to 1.061) | 0.2061 | 0.6432 | no proven signal |
| mlp | spread | -0.142 (-0.604 to 0.320) | 0.7271 | 1.0000 | no proven signal |
| ridge | total | 0.382 (-0.373 to 1.137) | 0.1608 | 0.6432 | no proven signal |
| mlp | total | -0.202 (-0.673 to 0.269) | 0.8000 | 1.0000 | no proven signal |

Slope: regress what happened beyond the line on the model's correction. 1 = the correction is right on average, 0 = it's noise. Signal needs Holm p < 0.05.

## Spreads (bet when the correction is at least 1.5 points, at -110)

| Model | Games | RMSE vs line | Line alone | Slope (95% CI) | Bets | Win % | ROI (95% CI) |
|---|---|---|---|---|---|---|---|
| market | 5851 | 13.395 | 13.395 | - | 0 | - | - (- to -) |
| priors | 5851 | 13.406 | 13.395 | 0.301 (-0.087 to 0.690) | 542 | 52.0 | -0.6% (-8.6% to +7.6%) |
| ridge | 5851 | 13.398 | 13.395 | 0.313 (-0.435 to 1.061) | 63 | 56.3 | +7.6% (-15.2% to +31.9%) |
| ridge_prior | 5851 | 13.407 | 13.395 | 0.188 (-0.295 to 0.671) | 225 | 49.1 | -6.2% (-18.9% to +5.3%) |
| mlp | 5851 | 13.422 | 13.395 | -0.142 (-0.604 to 0.320) | 287 | 48.3 | -7.8% (-19.4% to +3.5%) |

By season (bets, ROI):

| Model | 2019-20 | 2020-21 | 2021-22 | 2022-23 | 2025-26 |
|---|---|---|---|---|---|
| priors | 77, +0.6% | 106, -9.0% | 135, +6.1% | 106, +11.7% | 118, -12.6% |
| ridge | 24, +7.6% | 0 | 39, +7.7% | 0 | 0 |
| ridge_prior | 12, +3.8% | 83, -9.1% | 39, +7.7% | 19, +15.8% | 72, -17.8% |
| mlp | 171, -13.3% | 60, +11.4% | 16, -40.3% | 25, +6.9% | 15, -10.9% |

## Totals (bet when the correction is at least 2 points, at -110)

| Model | Games | RMSE vs line | Line alone | Slope (95% CI) | Bets | Win % | ROI (95% CI) |
|---|---|---|---|---|---|---|---|
| market | 5851 | 18.253 | 18.253 | - | 0 | - | - (- to -) |
| priors | 5851 | 18.295 | 18.253 | 0.050 (-0.358 to 0.458) | 562 | 52.8 | +0.7% (-6.7% to +8.7%) |
| ridge | 5851 | 18.252 | 18.253 | 0.382 (-0.373 to 1.137) | 138 | 47.8 | -8.7% (-23.9% to +6.5%) |
| ridge_prior | 5851 | 18.256 | 18.253 | 0.312 (-0.302 to 0.925) | 146 | 49.3 | -5.9% (-21.5% to +8.5%) |
| mlp | 5851 | 18.291 | 18.253 | -0.202 (-0.673 to 0.269) | 324 | 44.6 | -14.8% (-25.8% to -4.5%) |

By season (bets, ROI):

| Model | 2019-20 | 2020-21 | 2021-22 | 2022-23 | 2025-26 |
|---|---|---|---|---|---|
| priors | 98, +1.3% | 116, -8.6% | 97, +2.3% | 165, +4.1% | 86, +4.3% |
| ridge | 0 | 0 | 0 | 48, +7.4% | 90, -17.3% |
| ridge_prior | 3, -36.4% | 0 | 5, +90.9% | 48, +7.4% | 90, -17.3% |
| mlp | 154, -8.3% | 42, -38.5% | 39, -16.8% | 17, +12.3% | 72, -20.5% |

## At the opening line (CLV test)

No opening lines yet: run `node model/ingest/espn-core-odds.js --sport nba --from 2023`, then `node model/build/nba.js`.

## Learned weights vs the starting weights

Points of correction per unit of the feature, averaged over the walk-forward fits. ridge = shrunk toward zero; ridge_prior = shrunk toward Claude's starting weights.

### Spread

| Feature | Start | ridge | ridge_prior |
|---|---|---|---|
| b2b_home | -0.500 | 0.033 | -0.258 |
| b2b_away | 0.500 | 0.007 | 0.299 |
| g3in4_diff | -0.300 | -0.106 | -0.219 |
| rest_diff | 0.100 | -0.022 | 0.003 |
| tz_diff | 0.150 | -0.068 | 0.027 |
| alt_b2b | 0.500 | -0.476 | -0.140 |
| road_trip_away | 0.100 | -0.140 | -0.076 |
| net_gap | 0.080 | 0.020 | 0.061 |
| form_gap | 0.000 | 0.056 | 0.056 |
| ats10_diff | -0.050 | -0.036 | -0.056 |
| luck3_diff | -0.100 | -0.055 | -0.097 |
| missing_diff | -0.200 | -0.030 | -0.129 |
| tank_diff | -0.700 | -0.199 | -0.561 |
| postseason | 0.000 | 0.280 | 0.269 |
| neutral | 0.000 | 2.242 | 1.820 |
| early_season | 0.000 | -0.353 | -0.293 |

### Total

| Feature | Start | ridge | ridge_prior |
|---|---|---|---|
| pace_dev | 0.300 | 0.007 | 0.067 |
| eff_total_gap | 0.050 | -0.027 | -0.052 |
| b2b_count | -0.400 | 0.086 | 0.068 |
| luck3_sum | -0.150 | -0.016 | -0.036 |
| ou10_sum | -0.050 | -0.004 | -0.023 |
| ftr_sum_z | 0.200 | -0.150 | -0.125 |
| alt_game | 0.300 | 0.068 | -0.261 |
| missing_sum | -0.300 | 0.208 | 0.225 |
| tank_sum | 0.500 | -0.002 | 0.034 |
| postseason | 0.000 | -0.823 | -1.246 |
| neutral | 0.000 | -1.578 | -3.705 |
| early_season | 0.000 | -0.620 | -0.676 |

## Read this before trusting any number

- These are near-closing lines. Beating the close in a backtest is the hardest test; the real test is live paper picks graded on closing-line value.
- ROI intervals that include zero are **not proven**. Per-season cells are small samples.
- `missing_diff` / `missing_sum` use who was listed as not playing in the box score. Inactives are announced before tip-off, but a late scratch may slip in, so those two are near-pregame.
- The neural net gets a fair shot (same games, its own tuning season, 5 seeds). If it does not beat ridge, keep ridge.
