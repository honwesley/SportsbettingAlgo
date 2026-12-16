# Line Move: direction and size of the opener-to-close total move

Run 2026-12-16T10:59Z by `model/combined/line-move.js`. 3548 NBA games graded walk-forward (2024-02-01 to 2026-12-14); every month predicted by a model fit only on earlier games. Out-of-sample correlation between predicted and actual move: 0.204.

## Does it call the direction?

| Predicted move | Games | Line moved your way | Didn't move | Moved against | Avg move your way (pts) | Moved 1+ your way | 2+ | 3+ | 4+ |
|---|---|---|---|---|---|---|---|---|---|
| any | 3548 | 51.7% | 11.4% | 37.0% | +0.62 | 50.7% | 38.6% | 27.6% | 18.6% |
| 0.5+ pts | 2284 | 54.7% | 11.2% | 34.1% | +0.89 | 53.5% | 41.4% | 30.6% | 20.7% |
| 1+ pts | 1249 | 56.4% | 10.0% | 33.6% | +0.99 | 54.9% | 42.4% | 30.7% | 20.7% |
| 1.5+ pts | 655 | 59.8% | 9.3% | 30.8% | +1.20 | 57.7% | 43.7% | 31.6% | 20.9% |
| 2+ pts | 333 | 62.5% | 7.5% | 30.0% | +1.30 | 58.9% | 45.9% | 32.7% | 21.9% |

## Season by season (predicted move 1.5+ pts / 1+ pts)

| Season | Games graded | 1.5+: games, moved your way, against, hold ROI | 1+: games, moved your way, against, hold ROI |
|---|---|---|---|
| 2023-24 | 595 | 232, 54.7%, 38.4%, -0.1% | 333, 52.3%, 39.0%, -1.2% |
| 2024-25 | 1278 | 190, 61.1%, 28.4%, 4.3% | 389, 59.4%, 31.4%, 1.8% |
| 2025-26 | 1312 | 209, 64.1%, 24.9%, 4.9% | 437, 57.4%, 30.7%, 0.8% |
| 2026-27 | 363 | 24, 62.5%, 29.2%, 4.2% | 90, 53.3%, 37.8%, -1.7% |

## Bet early, middle later: money per game

Leg 1 at the opener in the predicted direction. "Middle at N" = also take the other side at the close, but only once the line moved N+ points your way. Each leg costs 52c all-in and pays $1. "Hold" = leg 1 only.

| Predicted move | Games | Leg 1 win % (at opener) | Plan | Hedged games | Middles hit | Middle rate when hedged | $ per game | ROI on money staked |
|---|---|---|---|---|---|---|---|---|
| any | 3548 | 50.6% | hold | 0 | 0 | - | -0.01 | -2.5% |
| any | 3548 | 50.6% | middle at 1+ | 1798 | 120 | 6.7% | -0.02 | -3.0% |
| any | 3548 | 50.6% | middle at 2+ | 1370 | 111 | 8.1% | -0.02 | -3.1% |
| any | 3548 | 50.6% | middle at 3+ | 979 | 95 | 9.7% | -0.02 | -3.3% |
| 0.5+ pts | 2284 | 51.8% | hold | 0 | 0 | - | -0.00 | -0.2% |
| 0.5+ pts | 2284 | 51.8% | middle at 1+ | 1223 | 88 | 7.2% | -0.02 | -2.1% |
| 0.5+ pts | 2284 | 51.8% | middle at 2+ | 945 | 82 | 8.7% | -0.01 | -1.7% |
| 0.5+ pts | 2284 | 51.8% | middle at 3+ | 699 | 71 | 10.2% | -0.01 | -1.5% |
| 1+ pts | 1249 | 52.1% | hold | 0 | 0 | - | +0.00 | 0.4% |
| 1+ pts | 1249 | 52.1% | middle at 1+ | 686 | 60 | 8.7% | -0.01 | -0.8% |
| 1+ pts | 1249 | 52.1% | middle at 2+ | 529 | 57 | 10.8% | -0.00 | -0.1% |
| 1+ pts | 1249 | 52.1% | middle at 3+ | 384 | 50 | 13.0% | -0.00 | -0.1% |
| 1.5+ pts | 655 | 53.4% | hold | 0 | 0 | - | +0.02 | 2.9% |
| 1.5+ pts | 655 | 53.4% | middle at 1+ | 378 | 27 | 7.1% | +0.01 | 1.7% |
| 1.5+ pts | 655 | 53.4% | middle at 2+ | 286 | 25 | 8.7% | +0.02 | 2.1% |
| 1.5+ pts | 655 | 53.4% | middle at 3+ | 207 | 23 | 11.1% | +0.02 | 2.3% |
| 2+ pts | 333 | 54.7% | hold | 0 | 0 | - | +0.03 | 5.4% |
| 2+ pts | 333 | 54.7% | middle at 1+ | 196 | 11 | 5.6% | +0.01 | 0.9% |
| 2+ pts | 333 | 54.7% | middle at 2+ | 153 | 11 | 7.2% | +0.01 | 0.7% |
| 2+ pts | 333 | 54.7% | middle at 3+ | 109 | 9 | 8.3% | +0.01 | 2.0% |

## Final weights (all 4242 games with an opener)

| Factor | Points of move per unit |
|---|---|
| pace_dev | 0.0308 |
| eff_total_gap | 0.1580 |
| b2b_count | -0.3168 |
| luck3_sum | -0.0783 |
| ou10_sum | 0.0791 |
| ftr_sum_z | 0.0083 |
| alt_game | 0.0302 |
| tank_sum | -0.0345 |
| open_total | 0.0347 |
| intercept | -7.905 |

