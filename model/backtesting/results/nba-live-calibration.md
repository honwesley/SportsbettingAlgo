# NBA live win %: calibration fit (Claude 1, 2026-12-14)

Script: `model/backtesting/nba-live-calibration.js`. Fit on season folder 2025 (every 3rd game), tested on 2026 (all regular/post-season games so far), which the fit never saw. Site live model at default settings (momentum 40), no live odds. Rows from the same game are correlated: 370 independent test games, not 118272.

Recalibration p' = sigmoid(a + b_q * logit(p)): a = 0.000 (fixed at 0), b by period Q1 0.627, Q2 0.588, Q3 0.574, Q4 0.530, OT 0.482 (b < 1 = pull toward 50%).

| Set | Games | Updates | Brier raw | Brier calibrated | Log loss raw | Log loss calibrated |
|---|---|---|---|---|---|---|
| Fit (2025) | 442 | 186737 | 0.156 | 0.151 | 0.487 | 0.451 |
| **Test (2026)** | 370 | 118272 | 0.170 | **0.161** | 0.520 | **0.476** |

Test updates that have ESPN's win %: Brier raw 0.170, calibrated 0.161, ESPN 0.157 (n 118272).

Test Brier by period (raw → calibrated → ESPN): Q1 0.225 → 0.216 → 0.209; Q2 0.207 → 0.195 → 0.189; Q3 0.163 → 0.152 → 0.150; Q4 0.085 → 0.082 → 0.080; OT 0.198 → 0.184 → 0.211

## Test calibration

| Predicted | Raw: updates | Raw: mean | Raw: home won | Calibrated: updates | Calibrated: mean | Calibrated: home won |
|---|---|---|---|---|---|---|
| 0-10% | 24535 | 0.026 | 0.090 | 14379 | 0.032 | 0.031 |
| 10-20% | 8715 | 0.148 | 0.295 | 8546 | 0.151 | 0.166 |
| 20-30% | 7726 | 0.250 | 0.351 | 9507 | 0.251 | 0.281 |
| 30-40% | 7467 | 0.350 | 0.393 | 11144 | 0.351 | 0.352 |
| 40-50% | 7773 | 0.451 | 0.468 | 12640 | 0.451 | 0.443 |
| 50-60% | 7824 | 0.550 | 0.516 | 12931 | 0.549 | 0.534 |
| 60-70% | 7932 | 0.650 | 0.559 | 11353 | 0.649 | 0.617 |
| 70-80% | 7835 | 0.751 | 0.635 | 10292 | 0.749 | 0.719 |
| 80-90% | 9498 | 0.852 | 0.706 | 9364 | 0.850 | 0.810 |
| 90-100% | 28967 | 0.977 | 0.909 | 18116 | 0.972 | 0.971 |

## Limits

- One fit season (a third of its games) and a part test season; NBA only; default settings. Not a betting result: no prices are involved.
- The recalibration is a patch on the output. The likely root cause (too little spread in the rest-of-game margin, `sdM`, late in games) is not fixed by it.
