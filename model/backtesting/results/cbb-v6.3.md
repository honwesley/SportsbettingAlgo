# CBB v6.3

```text
=== CBB v6.3 MARKET-PLUS RESEARCH ===
PRIOR SHA-256: 3c945f7dc3aeddc8e69bb084d6418e6a1be48d2d3724fd73c002b4caac347413
Data: hoopR men's college basketball play-by-play: ESPN pregame spreads for the 2013-2022 seasons (season = year it ends), no totals, no opening lines; 2023 not yet extracted.
Research and paper only. Holdout seasons (2022) never affect choices or headline tests.

Walk-forward isolation: true
Data check (slope of result on the closing line, should be near 1): spread 0.995 over 40558 ok

Coverage by season (close / open lines):
  2013: 2761 games, spread 2761/0
  2014: 3487 games, spread 3487/0
  2015: 3670 games, spread 3670/0
  2016: 3770 games, spread 3770/0
  2017: 3769 games, spread 3769/0
  2018: 3931 games, spread 3931/0
  2019: 5093 games, spread 5093/0
  2020: 5002 games, spread 5002/0
  2021: 3723 games, spread 3723/0
  2022: 5362 games, spread 5362/0

Tuning on 2015, 2016 (spread MSE):
  lambda 10: n=7437 MSE 114.92865
  lambda 100: n=7437 MSE 114.85753
  lambda 1000: n=7437 MSE 114.12641
  lambda 3000: n=7437 MSE 113.62948
  lambda 10000: n=7437 MSE 113.40772
  lambda 30000: n=7437 MSE 113.39726
  lambda 100000: n=7437 MSE 113.43613
  MLP decay 0.0001: n=7437 MSE 113.66561
  MLP decay 0.001: n=7437 MSE 113.67261
  MLP decay 0.01: n=7437 MSE 113.70840
Chosen: lambda 30000, MLP decay 0.0001

Headline tests 2017-2021 (one-sided, week-block bootstrap 2000, Holm across all 2):
  H1 spread ridge closing slope: 1.316 (0.641 to 2.055) slope, n=21514, raw p=0.000, Holm p=0.001 PASS
  H2 spread mlp closing slope: 0.557 (0.276 to 0.865) slope, n=21514, raw p=0.000, Holm p=0.001 PASS

MLP vs ridge (squared-error gain, positive favors MLP):
  spread: -0.070 (-0.295 to 0.192) -> ridge

EXPLORATION: edge-only bets, ROI at the bet price (2017-2021):
  spread mlp at close: 470 bets, win 55.6%, ROI 6.1% (-2.1% to 15.3%) not proven

HOLDOUT (2022), never used for choices:
  spread ridge: slope -0.090 (-0.749 to 0.607), close bets 0 ROI n/a, open bets 0 CLV n/a
  spread mlp: slope 0.064 (-0.299 to 0.414), close bets 71 ROI 2.2%, open bets 0 CLV n/a

EXPLORATION: drop-one-group ridge slopes:
  spread minus strength: 1.743 (0.824 to 2.739), n=21514
  spread minus efficiency: 1.600 (0.806 to 2.473), n=21514
  spread minus rest: 1.289 (0.578 to 2.037), n=21514
  spread minus line_level: 0.959 (0.435 to 1.520), n=21514

EXPLORATION: by season (market model games slope bets ROI openBets CLV):
  2017 spread ridge 3769 1.907 0 n/a 0 n/a
  2017 spread mlp 3769 1.507 1 90.9% 0 n/a
  2018 spread ridge 3931 2.099 0 n/a 0 n/a
  2018 spread mlp 3931 0.813 124 18.6% 0 n/a
  2019 spread ridge 5090 1.672 0 n/a 0 n/a
  2019 spread mlp 5090 0.327 272 1.8% 0 n/a
  2020 spread ridge 5001 0.664 0 n/a 0 n/a
  2020 spread mlp 5001 0.614 0 n/a 0 n/a
  2021 spread ridge 3723 0.838 0 n/a 0 n/a
  2021 spread mlp 3723 0.576 73 -0.6% 0 n/a
  2022* spread ridge 5360 -0.090 0 n/a 0 n/a
  2022* spread mlp 5360 0.064 71 2.2% 0 n/a

Latest ridge weights (fit on every finished game, through 2022):
  spread: intercept 0.1475, line_level 0.0221, elo_diff 0.0495, form_diff 0.1504, oe_diff 0.0767, de_diff -0.1398, rest_diff -0.0329, early 0.3066, ctx_postseason -0.4064

VERDICT spread: ridge passes: paper-track as a live model
```
