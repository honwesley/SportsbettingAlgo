# NBA v1 backtest: the line plus a learned correction

Run 2026-12-14T20:46Z in 15s. Walk-forward, test seasons 2019-20 to 2025-26; each trains on every earlier season from 2016-17. Lines are ESPN's pickcenter lines near tip-off (about the close). 2026-27 is the live holdout and is not scored.

## Headline tests (pre-registered, Holm-corrected across these 4)

| Model | Market | Slope (95% CI) | p | Holm p | Verdict |
|---|---|---|---|---|---|
| ridge | spread | 0.452 (-0.089 to 0.993) | 0.0509 | 0.2036 | no proven signal |
| mlp | spread | -0.005 (-0.422 to 0.413) | 0.5085 | 1.0000 | no proven signal |
| ridge | total | 0.543 (-0.158 to 1.245) | 0.0644 | 0.2036 | no proven signal |
| mlp | total | -0.081 (-0.498 to 0.336) | 0.6479 | 1.0000 | no proven signal |

Slope: regress what happened beyond the line on the model's correction. 1 = the correction is right on average, 0 = it's noise. Signal needs Holm p < 0.05.

## Spreads (bet when the correction is at least 1.5 points, at -110)

| Model | Games | RMSE vs line | Line alone | Slope (95% CI) | Bets | Win % | ROI (95% CI) |
|---|---|---|---|---|---|---|---|
| market | 8917 | 13.469 | 13.469 | - | 0 | - | - (- to -) |
| priors | 8917 | 13.477 | 13.469 | 0.359 (0.040 to 0.678) | 797 | 52.1 | -0.4% (-6.8% to +6.2%) |
| ridge | 8917 | 13.470 | 13.469 | 0.452 (-0.089 to 0.993) | 139 | 55.4 | +5.8% (-8.6% to +21.6%) |
| ridge_prior | 8917 | 13.469 | 13.469 | 0.510 (0.059 to 0.962) | 180 | 53.6 | +2.5% (-11.9% to +15.8%) |
| mlp | 8917 | 13.486 | 13.469 | -0.005 (-0.422 to 0.413) | 325 | 50.9 | -2.7% (-13.3% to +7.6%) |

By season (bets, ROI):

| Model | 2019-20 | 2020-21 | 2021-22 | 2022-23 | 2023-24 | 2024-25 | 2025-26 |
|---|---|---|---|---|---|---|---|
| priors | 85, +2.4% | 102, -7.3% | 135, +6.1% | 106, +11.7% | 127, +1.6% | 113, +1.4% | 129, -17.1% |
| ridge | 26, +14.0% | 45, -8.7% | 38, +5.5% | 1, -100.0% | 0 | 0 | 29, +25.1% |
| ridge_prior | 12, +3.8% | 84, -7.9% | 38, +5.5% | 19, +15.8% | 14, +23.4% | 8, -4.5% | 5, +52.7% |
| mlp | 207, -12.3% | 60, +14.5% | 22, -8.7% | 18, +16.7% | 12, +75.0% | 5, -61.8% | 1, +90.9% |

## Totals (bet when the correction is at least 2 points, at -110)

| Model | Games | RMSE vs line | Line alone | Slope (95% CI) | Bets | Win % | ROI (95% CI) |
|---|---|---|---|---|---|---|---|
| market | 8917 | 18.101 | 18.101 | - | 0 | - | - (- to -) |
| priors | 8917 | 18.151 | 18.101 | -0.034 (-0.359 to 0.292) | 849 | 50.8 | -3.0% (-9.4% to +3.4%) |
| ridge | 8917 | 18.094 | 18.101 | 0.543 (-0.158 to 1.245) | 85 | 56.5 | +7.8% (-10.2% to +28.0%) |
| ridge_prior | 8917 | 18.096 | 18.101 | 0.466 (-0.046 to 0.978) | 129 | 54.3 | +3.6% (-12.7% to +19.9%) |
| mlp | 8917 | 18.126 | 18.101 | -0.081 (-0.498 to 0.336) | 301 | 45.5 | -13.1% (-23.5% to -2.6%) |

By season (bets, ROI):

| Model | 2019-20 | 2020-21 | 2021-22 | 2022-23 | 2023-24 | 2024-25 | 2025-26 |
|---|---|---|---|---|---|---|---|
| priors | 135, -8.1% | 117, -6.1% | 96, +3.4% | 165, +4.1% | 109, -10.7% | 91, -3.5% | 136, -1.7% |
| ridge | 0 | 0 | 0 | 31, +35.5% | 54, -8.1% | 0 | 0 |
| ridge_prior | 10, -42.7% | 0 | 5, +90.9% | 31, +35.5% | 54, -8.1% | 19, +0.5% | 10, -23.6% |
| mlp | 180, -8.8% | 42, -20.3% | 38, -22.0% | 9, +27.3% | 29, -27.6% | 1, +90.9% | 2, -100.0% |

## At the opening line (CLV test)

Games with an opening line in the test seasons: 2590 (ESPN core odds, 2023-24 on; ESPN BET and DraftKings, open and close from the same book; Betfair and moves over 6 / 10 points left out as bad records). Bet at the open when the correction clears the threshold; CLV is how many points the line moved toward the pick by the close. Mean CLV above 0 with an interval that excludes 0 is the evidence that found the NFL totals lead.

| Market | Model | Bets | Mean CLV pts (95% CI) | CLV > 0 | ROI at open |
|---|---|---|---|---|---|
| spread | priors | 219 | 0.18 (-0.10 to 0.45) | 42% | -7.6% |
| spread | ridge | 33 | 0.70 (0.08 to 1.31) | 58% | +21.5% |
| spread | ridge_prior | 12 | 0.92 (-0.25 to 2.08) | 67% | -4.5% |
| spread | mlp | 6 | 0.33 (-0.55 to 1.22) | 50% | -4.5% |
| total | priors | 225 | 0.74 (0.31 to 1.17) | 49% | +2.7% |
| total | ridge | 27 | -0.07 (-1.03 to 0.88) | 33% | -22.2% |
| total | ridge_prior | 48 | -0.27 (-1.03 to 0.48) | 35% | -8.5% |
| total | mlp | 22 | -0.77 (-2.12 to 0.57) | 27% | -13.2% |

## Learned weights vs the starting weights

Points of correction per unit of the feature, averaged over the walk-forward fits. ridge = shrunk toward zero; ridge_prior = shrunk toward Claude's starting weights.

### Spread

| Feature | Start | ridge | ridge_prior |
|---|---|---|---|
| b2b_home | -0.500 | -0.011 | -0.235 |
| b2b_away | 0.500 | 0.080 | 0.286 |
| g3in4_diff | -0.300 | -0.155 | -0.219 |
| rest_diff | 0.100 | -0.025 | -0.005 |
| tz_diff | 0.150 | -0.042 | 0.043 |
| alt_b2b | 0.500 | -0.558 | -0.172 |
| road_trip_away | 0.100 | -0.110 | -0.056 |
| net_gap | 0.080 | 0.034 | 0.057 |
| form_gap | 0.000 | 0.072 | 0.055 |
| ats10_diff | -0.050 | -0.039 | -0.043 |
| luck3_diff | -0.100 | -0.070 | -0.096 |
| missing_diff | -0.200 | -0.031 | -0.122 |
| tank_diff | -0.700 | -0.260 | -0.540 |
| postseason | 0.000 | 0.349 | 0.333 |
| neutral | 0.000 | 1.698 | 1.528 |
| early_season | 0.000 | -0.361 | -0.291 |

### Total

| Feature | Start | ridge | ridge_prior |
|---|---|---|---|
| pace_dev | 0.300 | 0.000 | 0.064 |
| eff_total_gap | 0.050 | -0.021 | -0.041 |
| b2b_count | -0.400 | 0.092 | 0.073 |
| luck3_sum | -0.150 | -0.022 | -0.060 |
| ou10_sum | -0.050 | 0.001 | -0.010 |
| ftr_sum_z | 0.200 | -0.150 | -0.175 |
| alt_game | 0.300 | 0.136 | 0.057 |
| missing_sum | -0.300 | 0.179 | 0.219 |
| tank_sum | 0.500 | -0.016 | -0.004 |
| postseason | 0.000 | -0.681 | -1.168 |
| neutral | 0.000 | -1.468 | -3.523 |
| early_season | 0.000 | -0.540 | -0.725 |

## Read this before trusting any number

- These are near-closing lines. Beating the close in a backtest is the hardest test; the real test is live paper picks graded on closing-line value.
- ROI intervals that include zero are **not proven**. Per-season cells are small samples.
- `missing_diff` / `missing_sum` use who was listed as not playing in the box score. Inactives are announced before tip-off, but a late scratch may slip in, so those two are near-pregame.
- The neural net gets a fair shot (same games, its own tuning season, 5 seeds). If it does not beat ridge, keep ridge.
