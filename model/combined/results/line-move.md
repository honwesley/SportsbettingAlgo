# Line Move: direction and size of the opener-to-close total move

Run 2026-12-16T10:33Z by `model/combined/line-move.js`. 2512 NBA games graded walk-forward (2025-01-01 to 2026-12-14); every month predicted by a model fit only on earlier games. Out-of-sample correlation between predicted and actual move: 0.202.

## Does it call the direction?

| Predicted move | Games | Line moved your way | Didn't move | Moved against | Avg move your way (pts) | Moved 1+ your way | 2+ | 3+ | 4+ |
|---|---|---|---|---|---|---|---|---|---|
| any | 2512 | 50.3% | 12.5% | 37.1% | +0.56 | 50.3% | 37.8% | 26.7% | 17.6% |
| 0.5+ pts | 1689 | 52.7% | 12.7% | 34.6% | +0.76 | 52.7% | 39.9% | 28.3% | 19.1% |
| 1+ pts | 975 | 55.7% | 13.2% | 31.1% | +0.91 | 55.7% | 41.9% | 29.3% | 19.2% |
| 1.5+ pts | 514 | 57.4% | 13.4% | 29.2% | +1.14 | 57.4% | 43.8% | 31.1% | 20.0% |
| 2+ pts | 244 | 57.0% | 14.3% | 28.7% | +1.24 | 57.0% | 45.9% | 30.3% | 21.3% |

## Bet early, middle later: money per game

Leg 1 at the opener in the predicted direction. "Middle at N" = also take the other side at the close, but only once the line moved N+ points your way. Each leg costs 52c all-in and pays $1. "Hold" = leg 1 only.

| Predicted move | Games | Leg 1 win % (at opener) | Plan | Hedged games | Middles hit | Middle rate when hedged | $ per game | ROI on money staked |
|---|---|---|---|---|---|---|---|---|
| any | 2512 | 50.2% | hold | 0 | 0 | - | -0.02 | -3.4% |
| any | 2512 | 50.2% | middle at 1+ | 1264 | 78 | 6.2% | -0.03 | -3.7% |
| any | 2512 | 50.2% | middle at 2+ | 949 | 70 | 7.4% | -0.03 | -4.1% |
| any | 2512 | 50.2% | middle at 3+ | 670 | 57 | 8.5% | -0.03 | -4.2% |
| 0.5+ pts | 1689 | 51.8% | hold | 0 | 0 | - | -0.00 | -0.4% |
| 0.5+ pts | 1689 | 51.8% | middle at 1+ | 890 | 60 | 6.7% | -0.02 | -2.0% |
| 0.5+ pts | 1689 | 51.8% | middle at 2+ | 674 | 54 | 8.0% | -0.02 | -2.2% |
| 0.5+ pts | 1689 | 51.8% | middle at 3+ | 478 | 43 | 9.0% | -0.01 | -1.9% |
| 1+ pts | 975 | 52.3% | hold | 0 | 0 | - | +0.00 | 0.6% |
| 1+ pts | 975 | 52.3% | middle at 1+ | 543 | 36 | 6.6% | -0.02 | -2.1% |
| 1+ pts | 975 | 52.3% | middle at 2+ | 409 | 33 | 8.1% | -0.01 | -1.6% |
| 1+ pts | 975 | 52.3% | middle at 3+ | 286 | 26 | 9.1% | -0.01 | -1.2% |
| 1.5+ pts | 514 | 54.7% | hold | 0 | 0 | - | +0.03 | 5.1% |
| 1.5+ pts | 514 | 54.7% | middle at 1+ | 295 | 23 | 7.8% | +0.00 | 0.6% |
| 1.5+ pts | 514 | 54.7% | middle at 2+ | 225 | 21 | 9.3% | +0.00 | 0.2% |
| 1.5+ pts | 514 | 54.7% | middle at 3+ | 160 | 19 | 11.9% | +0.01 | 1.6% |
| 2+ pts | 244 | 59.4% | hold | 0 | 0 | - | +0.07 | 14.3% |
| 2+ pts | 244 | 59.4% | middle at 1+ | 139 | 7 | 5.0% | +0.02 | 2.9% |
| 2+ pts | 244 | 59.4% | middle at 2+ | 112 | 7 | 6.3% | +0.03 | 4.3% |
| 2+ pts | 244 | 59.4% | middle at 3+ | 74 | 6 | 8.1% | +0.05 | 7.6% |

## Final weights (all 3018 games with an opener)

| Factor | Points of move per unit |
|---|---|
| pace_dev | 0.0508 |
| eff_total_gap | 0.1724 |
| b2b_count | -0.3556 |
| luck3_sum | -0.0902 |
| ou10_sum | 0.0588 |
| ftr_sum_z | -0.1130 |
| alt_game | 0.0539 |
| tank_sum | 0.3600 |
| open_total | 0.0365 |
| intercept | -8.302 |

