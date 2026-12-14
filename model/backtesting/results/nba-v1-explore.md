# NBA v1 exploration

Run 2026-12-14T17:42Z. Test seasons: 2019, 2020, 2021, 2022, 2025 (season = the year it starts). 5851 test games. **Everything here is exploration**: many tests, so a single p < 0.05 means little. Benjamini-Hochberg q < 0.10 marks what is worth a pre-registered follow-up.

## 1. Each feature alone

Ridge on one feature, walk-forward. Slope = what happened beyond the line, per point of the feature's predicted correction.

| Market | Feature | Slope (95% CI) | p (one-sided) | BH q | RMSE change |
|---|---|---|---|---|---|
| spread | luck3_diff | 0.415 (-0.515 to 1.345) | 0.1907 | 0.952 | 0.0002 |
| total | b2b_count | 1.207 (-1.915 to 4.330) | 0.2243 | 0.952 | -0.0043 |
| total | eff_total_gap | 0.593 (-1.074 to 2.260) | 0.2428 | 0.952 | -0.0039 |
| total | missing_sum | 0.833 (-2.805 to 4.472) | 0.3267 | 0.952 | -0.0038 |
| spread | ats10_diff | 0.035 (-2.247 to 2.317) | 0.4880 | 0.952 | 0.0001 |
| total | ftr_sum_z | 0.031 (-2.391 to 2.453) | 0.4899 | 0.952 | -0.0024 |
| spread | g3in4_diff | -0.478 (-4.472 to 3.515) | 0.5928 | 0.952 | -0.0002 |
| spread | road_trip_away | -0.431 (-3.259 to 2.398) | 0.6173 | 0.952 | 0.0002 |
| spread | missing_diff | -1.189 (-8.124 to 5.746) | 0.6316 | 0.952 | -0.0004 |
| spread | tank_diff | -1.334 (-6.538 to 3.870) | 0.6924 | 0.952 | -0.0002 |
| spread | alt_b2b | -1.028 (-4.810 to 2.754) | 0.7029 | 0.952 | 0.0002 |
| total | luck3_sum | -2.292 (-8.756 to 4.171) | 0.7565 | 0.952 | -0.0026 |
| total | tank_sum | -1.738 (-5.339 to 1.862) | 0.8280 | 0.952 | -0.0014 |
| spread | form_gap | -4.267 (-12.342 to 3.808) | 0.8498 | 0.952 | -0.0001 |
| total | alt_game | -1.326 (-3.690 to 1.037) | 0.8643 | 0.952 | 0.0005 |
| spread | b2b_away | -4.503 (-12.490 to 3.484) | 0.8654 | 0.952 | -0.0001 |
| total | ou10_sum | -2.506 (-6.754 to 1.743) | 0.8762 | 0.952 | -0.0014 |
| spread | tz_diff | -2.266 (-5.919 to 1.387) | 0.8879 | 0.952 | 0.0011 |
| spread | b2b_home | -5.238 (-13.268 to 2.792) | 0.8995 | 0.952 | 0.0000 |
| spread | net_gap | -5.208 (-13.145 to 2.729) | 0.9008 | 0.952 | 0.0001 |
| spread | rest_diff | -5.254 (-11.574 to 1.066) | 0.9484 | 0.952 | 0.0005 |
| total | pace_dev | -5.442 (-11.860 to 0.977) | 0.9517 | 0.952 | -0.0017 |

## 2. Drop one feature group

Full ridge model vs the same model without one group. A group that carries signal makes the slope fall and the RMSE rise when it is dropped.

| Market | Without | Slope (95% CI) | RMSE vs line |
|---|---|---|---|
| spread | (nothing: full model) | 0.313 (-0.435 to 1.061) | 0.0025 |
| spread | schedule | 0.674 (0.002 to 1.347) | -0.0035 |
| spread | strength | 0.835 (-0.847 to 2.516) | -0.0017 |
| spread | streaks | 0.378 (-0.872 to 1.628) | 0.0001 |
| spread | shooting | -0.339 (-1.494 to 0.817) | 0.0050 |
| spread | availability | 0.301 (-0.448 to 1.050) | 0.0027 |
| spread | motivation | 0.338 (-0.424 to 1.099) | 0.0021 |
| spread | context | 0.241 (-0.584 to 1.065) | 0.0027 |
| total | (nothing: full model) | 0.382 (-0.373 to 1.137) | -0.0009 |
| total | schedule | 0.799 (0.102 to 1.496) | -0.0108 |
| total | strength | 0.454 (-0.397 to 1.304) | -0.0026 |
| total | streaks | 0.406 (-0.358 to 1.170) | -0.0015 |
| total | shooting | 0.377 (-0.437 to 1.191) | -0.0013 |
| total | availability | 0.315 (-0.517 to 1.147) | -0.0001 |
| total | motivation | 0.489 (-0.265 to 1.244) | -0.0032 |
| total | context | 0.392 (-0.756 to 1.541) | -0.0025 |

## 3. Threshold sweep (ridge and ridge from the starting weights)

| Market | Model | Min correction | Bets | ROI (95% CI) |
|---|---|---|---|---|
| spread | ridge | 0.5 | 1119 | -1.1% (-6.7% to +4.6%) |
| spread | ridge | 1 | 299 | +0.8% (-9.5% to +11.3%) |
| spread | ridge | 1.5 | 63 | +7.6% (-15.2% to +33.3%) |
| spread | ridge | 2 | 17 | -15.5% (-55.1% to +29.4%) |
| spread | ridge | 3 | 3 | -3.0% (-100.0% to +90.9%) |
| spread | ridge_prior | 0.5 | 2657 | -2.4% (-6.3% to +1.4%) |
| spread | ridge_prior | 1 | 882 | -3.9% (-10.0% to +2.3%) |
| spread | ridge_prior | 1.5 | 225 | -6.2% (-18.9% to +5.7%) |
| spread | ridge_prior | 2 | 50 | -25.5% (-52.0% to -2.5%) |
| spread | ridge_prior | 3 | 4 | -27.3% (-100.0% to +45.5%) |
| total | ridge | 0.5 | 2651 | -4.2% (-7.7% to -0.7%) |
| total | ridge | 1 | 757 | -6.9% (-13.5% to -0.3%) |
| total | ridge | 1.5 | 274 | -6.6% (-17.8% to +5.2%) |
| total | ridge | 2 | 138 | -8.7% (-25.3% to +6.5%) |
| total | ridge | 3 | 20 | -14.1% (-52.3% to +24.1%) |
| total | ridge_prior | 0.5 | 3727 | -3.4% (-6.4% to -0.3%) |
| total | ridge_prior | 1 | 1402 | -4.7% (-9.8% to +0.2%) |
| total | ridge_prior | 1.5 | 372 | -7.1% (-16.9% to +2.6%) |
| total | ridge_prior | 2 | 146 | -5.9% (-20.2% to +8.5%) |
| total | ridge_prior | 3 | 23 | -17.0% (-50.2% to +24.5%) |

## 4. Subsets (ridge from the starting weights)

| Market | Subset | Games | Slope (95% CI) | Bets | ROI |
|---|---|---|---|---|---|
| spread | regular season | 5489 | 0.238 (-0.269 to 0.745) | 188 | -5.0% |
| spread | playoffs and play-in | 362 | -0.344 (-2.001 to 1.313) | 37 | -12.3% |
| spread | first 10 games | 623 | 0.908 (-0.653 to 2.468) | 29 | +11.9% |
| spread | after game 10 | 5228 | 0.076 (-0.437 to 0.590) | 196 | -8.9% |
| spread | spread 7+ either way | 2170 | 0.525 (-0.266 to 1.316) | 76 | +5.6% |
| spread | spread under 7 | 3681 | -0.013 (-0.623 to 0.596) | 149 | -12.2% |
| spread | a team on a back-to-back | 1620 | 0.011 (-0.864 to 0.886) | 73 | -13.7% |
| spread | after Feb 15 (tanking season) | 2353 | -0.044 (-0.741 to 0.654) | 146 | -13.6% |
| total | regular season | 5489 | 0.041 (-0.791 to 0.873) | 33 | -19.0% |
| total | playoffs and play-in | 362 | -1.131 (-2.919 to 0.658) | 113 | -2.0% |
| total | first 10 games | 623 | -0.680 (-2.683 to 1.323) | 1 | +90.9% |
| total | after game 10 | 5228 | 0.320 (-0.328 to 0.969) | 145 | -6.5% |
| total | spread 7+ either way | 2170 | -0.151 (-1.156 to 0.855) | 54 | -11.6% |
| total | spread under 7 | 3681 | 0.543 (-0.230 to 1.316) | 92 | -2.5% |
| total | a team on a back-to-back | 1620 | 0.280 (-1.336 to 1.895) | 10 | -23.6% |
| total | after Feb 15 (tanking season) | 2353 | 0.558 (-0.243 to 1.359) | 124 | -3.0% |

## 5. Simple market biases, no model (every season with lines)

Cover rate of one fixed side; 52.4% is break-even at -110. Pushes left out. p is two-sided against 50%.

| Bet | Games | Cover % | p | BH q |
|---|---|---|---|---|
| home, every game | 9646 | 49.8 | 0.6395 | 0.907 |
| favorite, spread 0 to 3 | 2105 | 51.6 | 0.1442 | 0.806 |
| favorite, spread 3 to 7 | 3956 | 50.7 | 0.3906 | 0.806 |
| favorite, spread 7 to 11 | 2408 | 48.4 | 0.1214 | 0.806 |
| favorite, spread 11 to 99 | 1159 | 49.4 | 0.6595 | 0.907 |
| home underdog | 3494 | 49.5 | 0.5652 | 0.907 |
| road underdog | 6134 | 50.0 | 0.9593 | 1.000 |
| over, every game | 9711 | 50.0 | 0.9919 | 1.000 |
| over, total 0 to 210 | 1537 | 50.6 | 0.6279 | 0.907 |
| over, total 210 to 220 | 2943 | 49.3 | 0.4280 | 0.831 |
| over, total 220 to 230 | 3243 | 51.3 | 0.1266 | 0.806 |
| over, total 230 to 240 | 1709 | 48.8 | 0.3213 | 0.806 |
| over, total 240 to 999 | 279 | 46.2 | 0.2087 | 0.806 |
| over, a team on a back-to-back | 2620 | 51.6 | 0.0929 | 0.806 |
| over, playoffs | 603 | 48.9 | 0.5965 | 0.907 |
| home, a visitor on a back-to-back | 1398 | 50.0 | 1.0000 | 1.000 |
| home, home team on a back-to-back | 828 | 50.5 | 0.7810 | 0.982 |
| home, 2016-17 | 1291 | 50.3 | 0.8022 | 0.982 |
| over, 2016-17 | 1299 | 51.2 | 0.3897 | 0.806 |
| home, 2017-18 | 1279 | 48.5 | 0.2755 | 0.806 |
| over, 2017-18 | 1295 | 48.3 | 0.2321 | 0.806 |
| home, 2018-19 | 1295 | 50.9 | 0.5227 | 0.907 |
| over, 2018-19 | 1300 | 49.8 | 0.8678 | 1.000 |
| home, 2019-20 | 953 | 48.5 | 0.3475 | 0.806 |
| over, 2019-20 | 972 | 51.9 | 0.2482 | 0.806 |
| home, 2020-21 | 1147 | 48.6 | 0.3299 | 0.806 |
| over, 2020-21 | 1152 | 50.1 | 0.9530 | 1.000 |
| home, 2021-22 | 1309 | 48.7 | 0.3617 | 0.806 |
| over, 2021-22 | 1313 | 50.0 | 0.9780 | 1.000 |
| home, 2022-23 | 1303 | 51.3 | 0.3606 | 0.806 |
| over, 2022-23 | 1311 | 50.3 | 0.8037 | 0.982 |
| home, 2025-26 | 1069 | 51.1 | 0.4818 | 0.883 |
| over, 2025-26 | 1069 | 48.6 | 0.3751 | 0.806 |

A fixed side needs more than 52.4% to make money, and a "bias" that appears in one season and not the next is noise.

_Took 9s._
