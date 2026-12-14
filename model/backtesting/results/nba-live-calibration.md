# NBA live win %: calibration fit (Claude 1, 2026-12-14)

Script: `model/backtesting/nba-live-calibration.js`. Fit on season folder 2025 (every 3rd game), tested on 2026 (all regular/post-season games so far), which the fit never saw. Site live model at default settings (momentum 40), no live odds. Rows from the same game are correlated: 370 independent test games, not 118272.

Recalibration p' = sigmoid(a + b_q * logit(p)): a = 0.161, b by period Q1 0.612, Q2 0.578, Q3 0.569, Q4 0.528, OT 0.473 (b < 1 = pull toward 50%).

| Set | Games | Updates | Brier raw | Brier calibrated | Log loss raw | Log loss calibrated |
|---|---|---|---|---|---|---|
| Fit (2025) | 442 | 186737 | 0.156 | 0.150 | 0.487 | 0.449 |
| **Test (2026)** | 370 | 118272 | 0.170 | **0.162** | 0.520 | **0.479** |

Test updates that have ESPN's win %: Brier raw 0.170, calibrated 0.162, ESPN 0.157 (n 118272).

Test Brier by period (raw → calibrated → ESPN): Q1 0.225 → 0.218 → 0.209; Q2 0.207 → 0.196 → 0.189; Q3 0.163 → 0.152 → 0.150; Q4 0.085 → 0.083 → 0.080; OT 0.198 → 0.181 → 0.211

## Test calibration

| Predicted | Raw: updates | Raw: mean | Raw: home won | Calibrated: updates | Calibrated: mean | Calibrated: home won |
|---|---|---|---|---|---|---|
| 0-10% | 24535 | 0.026 | 0.090 | 13080 | 0.031 | 0.027 |
| 10-20% | 8715 | 0.148 | 0.295 | 7313 | 0.151 | 0.140 |
| 20-30% | 7726 | 0.250 | 0.351 | 8554 | 0.251 | 0.233 |
| 30-40% | 7467 | 0.350 | 0.393 | 9999 | 0.352 | 0.334 |
| 40-50% | 7773 | 0.451 | 0.468 | 11833 | 0.451 | 0.406 |
| 50-60% | 7824 | 0.550 | 0.516 | 13543 | 0.550 | 0.498 |
| 60-70% | 7932 | 0.650 | 0.559 | 12757 | 0.649 | 0.584 |
| 70-80% | 7835 | 0.751 | 0.635 | 11319 | 0.750 | 0.697 |
| 80-90% | 9498 | 0.852 | 0.706 | 10500 | 0.849 | 0.786 |
| 90-100% | 28967 | 0.977 | 0.909 | 19374 | 0.971 | 0.965 |

## Limits

- One fit season (a third of its games) and a part test season; NBA only; default settings. Not a betting result: no prices are involved.
- The recalibration is a patch on the output. The likely root cause (too little spread in the rest-of-game margin, `sdM`, late in games) is not fixed by it.
