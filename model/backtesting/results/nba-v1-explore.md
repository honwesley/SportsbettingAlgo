# NBA v1 exploration

Run 2026-12-14T20:47Z. Test seasons: 2019, 2020, 2021, 2022, 2023, 2024, 2025 (season = the year it starts). 8917 test games. **Everything here is exploration**: many tests, so a single p < 0.05 means little. Benjamini-Hochberg q < 0.10 marks what is worth a pre-registered follow-up.

## 1. Each feature alone

Ridge on one feature, walk-forward. Slope = what happened beyond the line, per point of the feature's predicted correction.

| Market | Feature | Slope (95% CI) | p (one-sided) | BH q | RMSE change |
|---|---|---|---|---|---|
| spread | luck3_diff | 0.543 (-0.175 to 1.260) | 0.0691 | 0.907 | -0.0007 |
| total | missing_sum | 1.482 (-1.186 to 4.150) | 0.1381 | 0.907 | -0.0071 |
| spread | tank_diff | 1.596 (-1.547 to 4.740) | 0.1598 | 0.907 | -0.0008 |
| total | eff_total_gap | 0.647 (-0.790 to 2.085) | 0.1887 | 0.907 | -0.0067 |
| total | ftr_sum_z | 0.750 (-1.408 to 2.908) | 0.2480 | 0.907 | -0.0066 |
| total | alt_game | 0.694 (-1.690 to 3.078) | 0.2842 | 0.907 | -0.0064 |
| spread | g3in4_diff | 0.709 (-1.784 to 3.202) | 0.2885 | 0.907 | -0.0004 |
| spread | ats10_diff | 0.184 (-2.444 to 2.811) | 0.4455 | 0.952 | 0.0001 |
| total | luck3_sum | -0.172 (-3.425 to 3.080) | 0.5414 | 0.952 | -0.0057 |
| spread | tz_diff | -0.504 (-3.790 to 2.782) | 0.6180 | 0.952 | 0.0003 |
| spread | road_trip_away | -0.483 (-3.168 to 2.201) | 0.6379 | 0.952 | 0.0006 |
| total | b2b_count | -0.555 (-2.850 to 1.741) | 0.6821 | 0.952 | -0.0046 |
| spread | alt_b2b | -1.141 (-4.950 to 2.667) | 0.7215 | 0.952 | 0.0005 |
| spread | missing_diff | -2.238 (-8.348 to 3.872) | 0.7636 | 0.952 | 0.0002 |
| spread | rest_diff | -2.286 (-7.330 to 2.758) | 0.8128 | 0.952 | 0.0004 |
| spread | form_gap | -3.761 (-11.838 to 4.315) | 0.8193 | 0.952 | 0.0002 |
| spread | net_gap | -4.292 (-12.025 to 3.441) | 0.8617 | 0.952 | 0.0003 |
| total | tank_sum | -2.478 (-6.182 to 1.225) | 0.9052 | 0.952 | -0.0045 |
| spread | b2b_away | -4.219 (-10.222 to 1.784) | 0.9158 | 0.952 | 0.0006 |
| spread | b2b_home | -3.391 (-8.066 to 1.283) | 0.9225 | 0.952 | 0.0008 |
| total | pace_dev | -4.269 (-9.425 to 0.886) | 0.9477 | 0.952 | -0.0048 |
| total | ou10_sum | -3.351 (-7.304 to 0.601) | 0.9517 | 0.952 | -0.0042 |

## 2. Drop one feature group

Full ridge model vs the same model without one group. A group that carries signal makes the slope fall and the RMSE rise when it is dropped.

| Market | Without | Slope (95% CI) | RMSE vs line |
|---|---|---|---|
| spread | (nothing: full model) | 0.452 (-0.089 to 0.993) | 0.0009 |
| spread | schedule | 0.574 (0.004 to 1.144) | -0.0013 |
| spread | strength | 0.400 (-0.480 to 1.281) | 0.0006 |
| spread | streaks | 0.520 (-0.280 to 1.320) | -0.0003 |
| spread | shooting | -0.411 (-1.614 to 0.793) | 0.0035 |
| spread | availability | 0.450 (-0.091 to 0.991) | 0.0010 |
| spread | motivation | 0.413 (-0.134 to 0.960) | 0.0017 |
| spread | context | 0.552 (-0.028 to 1.132) | -0.0010 |
| total | (nothing: full model) | 0.543 (-0.158 to 1.245) | -0.0068 |
| total | schedule | 1.019 (0.326 to 1.713) | -0.0145 |
| total | strength | 0.666 (-0.128 to 1.459) | -0.0082 |
| total | streaks | 0.568 (-0.134 to 1.270) | -0.0072 |
| total | shooting | 0.432 (-0.351 to 1.215) | -0.0052 |
| total | availability | 0.560 (-0.272 to 1.392) | -0.0068 |
| total | motivation | 0.557 (-0.146 to 1.260) | -0.0070 |
| total | context | 0.512 (-0.505 to 1.528) | -0.0061 |

## 3. Threshold sweep (ridge and ridge from the starting weights)

| Market | Model | Min correction | Bets | ROI (95% CI) |
|---|---|---|---|---|
| spread | ridge | 0.5 | 2250 | -2.7% (-6.5% to +1.2%) |
| spread | ridge | 1 | 637 | +0.5% (-7.0% to +7.4%) |
| spread | ridge | 1.5 | 139 | +5.8% (-9.2% to +22.3%) |
| spread | ridge | 2 | 29 | +2.2% (-33.9% to +38.2%) |
| spread | ridge | 3 | 3 | -3.0% (-100.0% to +90.9%) |
| spread | ridge_prior | 0.5 | 3522 | -2.4% (-5.9% to +0.5%) |
| spread | ridge_prior | 1 | 878 | -5.5% (-12.0% to +1.1%) |
| spread | ridge_prior | 1.5 | 180 | +2.5% (-11.9% to +15.8%) |
| spread | ridge_prior | 2 | 40 | -11.6% (-40.2% to +17.0%) |
| spread | ridge_prior | 3 | 4 | -27.3% (-100.0% to +45.5%) |
| total | ridge | 0.5 | 4145 | -3.4% (-6.2% to -0.4%) |
| total | ridge | 1 | 886 | -3.4% (-9.7% to +2.7%) |
| total | ridge | 1.5 | 260 | +1.0% (-10.8% to +12.0%) |
| total | ridge | 2 | 85 | +7.8% (-10.2% to +28.0%) |
| total | ridge | 3 | 4 | -4.5% (-100.0% to +90.9%) |
| total | ridge_prior | 0.5 | 5654 | -2.8% (-5.5% to -0.3%) |
| total | ridge_prior | 1 | 2113 | -2.8% (-7.0% to +1.1%) |
| total | ridge_prior | 1.5 | 493 | +0.1% (-8.6% to +8.3%) |
| total | ridge_prior | 2 | 129 | +3.6% (-12.7% to +19.9%) |
| total | ridge_prior | 3 | 10 | +14.5% (-42.7% to +71.8%) |

## 4. Subsets (ridge from the starting weights)

| Market | Subset | Games | Slope (95% CI) | Bets | ROI |
|---|---|---|---|---|---|
| spread | regular season | 8290 | 0.458 (-0.015 to 0.931) | 147 | +3.4% |
| spread | playoffs and play-in | 627 | 0.704 (-0.943 to 2.351) | 33 | -1.7% |
| spread | first 10 games | 1088 | 0.377 (-0.927 to 1.681) | 31 | +17.0% |
| spread | after game 10 | 7829 | 0.546 (0.059 to 1.034) | 149 | -0.5% |
| spread | spread 7+ either way | 3412 | 0.925 (0.207 to 1.644) | 63 | +13.9% |
| spread | spread under 7 | 5505 | 0.252 (-0.328 to 0.832) | 117 | -3.7% |
| spread | a team on a back-to-back | 2449 | 0.429 (-0.391 to 1.249) | 58 | +3.8% |
| spread | after Feb 15 (tanking season) | 3373 | 0.483 (-0.189 to 1.155) | 116 | -5.3% |
| total | regular season | 8290 | 0.445 (-0.193 to 1.083) | 46 | +24.5% |
| total | playoffs and play-in | 627 | -1.143 (-2.917 to 0.632) | 83 | -8.0% |
| total | first 10 games | 1088 | -0.932 (-2.337 to 0.472) | 5 | +14.5% |
| total | after game 10 | 7829 | 0.612 (0.041 to 1.184) | 124 | +3.2% |
| total | spread 7+ either way | 3412 | 0.111 (-0.772 to 0.995) | 25 | +14.5% |
| total | spread under 7 | 5505 | 0.565 (-0.065 to 1.194) | 104 | +1.0% |
| total | a team on a back-to-back | 2449 | 0.767 (-0.510 to 2.045) | 10 | +52.7% |
| total | after Feb 15 (tanking season) | 3373 | 0.644 (-0.098 to 1.386) | 92 | -0.4% |

## 5. Simple market biases, no model (every season with lines)

Cover rate of one fixed side; 52.4% is break-even at -110. Pushes left out. p is two-sided against 50%.

| Bet | Games | Cover % | p | BH q |
|---|---|---|---|---|
| home, every game | 12695 | 49.8 | 0.6508 | 0.963 |
| favorite, spread 0 to 3 | 2716 | 50.6 | 0.5141 | 0.921 |
| favorite, spread 3 to 7 | 5158 | 50.3 | 0.6162 | 0.950 |
| favorite, spread 7 to 11 | 3148 | 49.4 | 0.4982 | 0.921 |
| favorite, spread 11 to 99 | 1653 | 50.2 | 0.8633 | 0.985 |
| home underdog | 4662 | 49.6 | 0.5580 | 0.934 |
| road underdog | 8013 | 50.0 | 0.9911 | 0.991 |
| over, every game | 12760 | 50.3 | 0.5011 | 0.921 |
| over, total 0 to 210 | 1680 | 51.2 | 0.3055 | 0.921 |
| over, total 210 to 220 | 3508 | 49.7 | 0.7612 | 0.985 |
| over, total 220 to 230 | 4420 | 51.5 | 0.0438 | 0.921 |
| over, total 230 to 240 | 2599 | 48.7 | 0.1759 | 0.921 |
| over, total 240 to 999 | 553 | 48.8 | 0.5804 | 0.934 |
| over, a team on a back-to-back | 3441 | 51.4 | 0.0915 | 0.921 |
| over, playoffs | 865 | 48.9 | 0.5183 | 0.921 |
| home, a visitor on a back-to-back | 1757 | 50.1 | 0.9050 | 0.985 |
| home, home team on a back-to-back | 1161 | 48.7 | 0.3629 | 0.921 |
| home, 2016-17 | 1291 | 50.3 | 0.8022 | 0.985 |
| over, 2016-17 | 1299 | 51.2 | 0.3897 | 0.921 |
| home, 2017-18 | 1279 | 48.5 | 0.2755 | 0.921 |
| over, 2017-18 | 1295 | 48.3 | 0.2321 | 0.921 |
| home, 2018-19 | 1295 | 50.9 | 0.5227 | 0.921 |
| over, 2018-19 | 1300 | 49.8 | 0.8678 | 0.985 |
| home, 2019-20 | 1118 | 48.7 | 0.4024 | 0.921 |
| over, 2019-20 | 1136 | 51.6 | 0.2855 | 0.921 |
| home, 2020-21 | 1155 | 48.7 | 0.3935 | 0.921 |
| over, 2020-21 | 1159 | 50.2 | 0.8832 | 0.985 |
| home, 2021-22 | 1309 | 48.7 | 0.3617 | 0.921 |
| over, 2021-22 | 1313 | 50.0 | 0.9780 | 0.991 |
| home, 2022-23 | 1303 | 51.3 | 0.3606 | 0.921 |
| over, 2022-23 | 1311 | 50.3 | 0.8037 | 0.985 |
| home, 2023-24 | 1304 | 48.9 | 0.4381 | 0.921 |
| over, 2023-24 | 1306 | 49.5 | 0.7398 | 0.985 |
| home, 2024-25 | 1320 | 50.1 | 0.9561 | 0.991 |
| over, 2024-25 | 1320 | 52.5 | 0.0693 | 0.921 |
| home, 2025-26 | 1321 | 51.5 | 0.2833 | 0.921 |
| over, 2025-26 | 1321 | 49.6 | 0.7622 | 0.985 |

A fixed side needs more than 52.4% to make money, and a "bias" that appears in one season and not the next is noise.

_Took 15s._
