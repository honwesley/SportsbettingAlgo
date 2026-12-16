# ML factor weights: walk-forward results

Run 2026-12-16T10:12Z by `model/combined/weights-ml.js`.

Each season is predicted by a model fit only on earlier seasons. "Corr" is the out-of-sample correlation between the predicted and actual (total - line). Breakeven 52.4% (-110) / 52.0% (Robinhood 50c + fees).

## CLOSE line, ridge: 10611 games graded, corr 0.032, MAE model 14.36 vs line 14.36

| Threshold (pts) | Bets | Win % (95% CI) | ROI -110 | ROI RH 50c | CLV pts |
|---|---|---|---|---|---|
| 1 | 4267 | 52.4% (50.9%-53.9%) | 0.1% | 0.8% | - |
| 2 | 1205 | 52.0% (49.1%-54.8%) | -0.8% | -0.1% | - |
| 3 | 273 | 56.4% (50.5%-62.3%) | 7.7% | 8.5% | - |
| 4 | 60 | 60.0% (47.6%-72.4%) | 14.5% | 15.4% | - |

## CLOSE line, mlp: 10611 games graded, corr 0.026, MAE model 14.38 vs line 14.36

| Threshold (pts) | Bets | Win % (95% CI) | ROI -110 | ROI RH 50c | CLV pts |
|---|---|---|---|---|---|
| 1 | 5110 | 51.6% (50.3%-53.0%) | -1.4% | -0.7% | - |
| 2 | 1823 | 51.6% (49.3%-53.9%) | -1.5% | -0.7% | - |
| 3 | 579 | 52.2% (48.1%-56.2%) | -0.4% | 0.3% | - |
| 4 | 177 | 49.2% (41.8%-56.5%) | -6.2% | -5.5% | - |

## OPEN line, ridge: 1675 games graded, corr 0.058, MAE model 14.66 vs line 14.67

| Threshold (pts) | Bets | Win % (95% CI) | ROI -110 | ROI RH 50c | CLV pts |
|---|---|---|---|---|---|
| 1 | 892 | 53.7% (50.4%-57.0%) | 2.5% | 3.3% | +0.75 |
| 2 | 405 | 55.8% (51.0%-60.6%) | 6.5% | 7.3% | +0.92 |
| 3 | 160 | 53.8% (46.0%-61.5%) | 2.6% | 3.4% | +0.79 |
| 4 | 59 | 47.5% (34.7%-60.2%) | -9.4% | -8.7% | +0.34 |

## OPEN line, mlp: 1675 games graded, corr 0.055, MAE model 14.66 vs line 14.67

| Threshold (pts) | Bets | Win % (95% CI) | ROI -110 | ROI RH 50c | CLV pts |
|---|---|---|---|---|---|
| 1 | 1055 | 54.2% (51.2%-57.2%) | 3.5% | 4.3% | +0.68 |
| 2 | 562 | 53.0% (48.9%-57.2%) | 1.2% | 2.0% | +0.71 |
| 3 | 266 | 54.9% (48.9%-60.9%) | 4.8% | 5.6% | +0.64 |
| 4 | 97 | 45.4% (35.5%-55.3%) | -13.4% | -12.8% | +0.70 |

## Final close weights (all 13232 games, lambda 1000)

| Factor | Weight (pts per unit) |
|---|---|
| pace_dev | 0.038 |
| eff_total_gap | -0.075 |
| b2b_count | 0.522 |
| luck3_sum | -0.057 |
| ou10_sum | 0.006 |
| ftr_sum_z | -0.115 |
| alt_game | 1.039 |
| missing_sum | 0.326 |
| tank_sum | 0.134 |
| alt_b2b | -0.383 |
| post | -0.816 |
| rest_sum | 0.294 |
| abs_spread | 0.191 |
| close_total | -0.038 |
| win_streak8 | 0.446 |
| lose_streak8 | -0.662 |
| topH | -0.211 |
| topA | -0.390 |
| botH | 0.471 |
| botA | -0.585 |
| intercept | 6.837 |

## Final open weights (all 3018 games, lambda 1000)

| Factor | Weight (pts per unit) |
|---|---|
| pace_dev | 0.166 |
| eff_total_gap | 0.061 |
| b2b_count | -0.350 |
| luck3_sum | -0.092 |
| ou10_sum | -0.009 |
| ftr_sum_z | 0.235 |
| alt_game | 2.704 |
| tank_sum | 1.522 |
| alt_b2b | -0.358 |
| rest_sum | 0.071 |
| abs_spread | 0.105 |
| open_total | -0.039 |
| intercept | 8.310 |

