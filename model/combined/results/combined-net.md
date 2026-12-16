# Combined Net vs the individual models

Run 2026-12-16T10:59Z by `model/combined/combined-net.js`. 11923 games, seasons 2017-20 to 2026-27, each season predicted by models fit only on earlier seasons. Graded against the closing total; a bet = lean of N+ points. Breakeven 52.0% (50c Robinhood Gold + fees).

| Model | MAE | Corr | Lean 1+: bets, win %, ROI | Lean 2+: bets, win %, ROI | Lean 3+: bets, win %, ROI | Seasons above 52% at 2+ |
|---|---|---|---|---|---|---|
| Combined Net (all hypotheses, neural net) | 14.396 | 0.032 | 6441, 51.3%, -1.4% | 2845, 52.4%, 0.9% | 1164, 52.4%, 0.8% | 7/10 |
| Same inputs, linear (ridge) | 14.405 | 0.035 | 6934, 51.9%, -0.2% | 3434, 52.5%, 1.0% | 1557, 52.3%, 0.7% | 7/10 |
| Strength of Teams (individual) | 14.366 | 0.036 | 5962, 52.0%, -0.1% | 2225, 53.1%, 2.2% | 517, 54.0%, 3.8% | 6/10 |
| Hypotheses ML (individual) | 14.380 | 0.031 | 5536, 52.2%, 0.4% | 2224, 51.6%, -0.8% | 984, 51.8%, -0.3% | 5/10 |

When the Combined Net and Strength of Teams both lean 2+ points the same way: 1276 bets, 53.7% (95% CI 50.9%-56.4%), ROI 3.2%.

## Season by season (lean 2+ points vs the close: bets, win %)

| Season | Combined Net (all hypotheses, neural net) | Same inputs, linear (ridge) | Strength of Teams (individual) | Hypotheses ML (individual) |
|---|---|---|---|---|
| 2017-18 | 654, 48.3% | 583, 48.7% | 385, 47.8% | 349, 49.9% |
| 2018-19 | 553, 50.6% | 763, 52.6% | 196, 48.0% | 875, 52.1% |
| 2019-20 | 281, 57.7% | 324, 56.8% | 167, 60.5% | 225, 54.7% |
| 2020-21 | 184, 53.8% | 202, 55.0% | 201, 53.2% | 63, 46.0% |
| 2021-22 | 263, 58.2% | 337, 56.7% | 268, 57.8% | 107, 57.9% |
| 2022-23 | 200, 53.0% | 269, 52.4% | 231, 51.5% | 121, 57.0% |
| 2023-24 | 219, 56.2% | 340, 53.5% | 263, 55.1% | 171, 52.0% |
| 2024-25 | 248, 52.0% | 307, 51.8% | 243, 55.6% | 159, 44.0% |
| 2025-26 | 202, 49.0% | 257, 47.5% | 224, 51.8% | 138, 50.0% |
| 2026-27 | 41, 61.0% | 52, 53.8% | 47, 55.3% | 16, 37.5% |
