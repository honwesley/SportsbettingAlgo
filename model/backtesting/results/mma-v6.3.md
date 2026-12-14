# MMA v6.3

```text
=== MMA v6.3 MARKET-PLUS RESEARCH ===
PRIOR SHA-256: 5553d800b6e1501d94083fd06a68ccad81327f73df0eb6c43749b0908939c8f2
Data: UFC only: jansen88/ufc-data (UFCStats results since 1994, betmma.tips odds Nov 2014-Dec 2023, one price per fighter, no openers). Favourite = home.
Research and paper only. Holdout seasons (2023) never affect choices or headline tests.

Walk-forward isolation: true
Data check (slope of result on the closing line, should be near 1): ml 1.201 over 3009 ok

Coverage by season (close / open lines):
  2014: 74 games, ml 74/0
  2015: 374 games, ml 374/0
  2016: 406 games, ml 406/0
  2017: 325 games, ml 325/0
  2018: 285 games, ml 285/0
  2019: 351 games, ml 351/0
  2020: 279 games, ml 279/0
  2021: 357 games, ml 357/0
  2022: 338 games, ml 338/0
  2023: 275 games, ml 275/0

Tuning on 2016, 2017 (ml MSE):
  lambda 10: n=715 MSE 0.21669
  lambda 100: n=715 MSE 0.21627
  lambda 1000: n=715 MSE 0.21599
  lambda 3000: n=715 MSE 0.21624
  lambda 10000: n=715 MSE 0.21649
  lambda 30000: n=715 MSE 0.21660
  lambda 100000: n=715 MSE 0.21664
  MLP decay 0.0001: n=715 MSE 0.21662
  MLP decay 0.001: n=715 MSE 0.21662
  MLP decay 0.01: n=715 MSE 0.21662
Chosen: lambda 1000, MLP decay 0.01

Headline tests 2018-2022 (one-sided, week-block bootstrap 2000, Holm across all 2):
  H1 ml ridge closing slope: 0.377 (-0.444 to 1.161) slope, n=1583, raw p=0.175, Holm p=0.350 FAIL
  H2 ml mlp closing slope: 0.255 (-0.417 to 0.885) slope, n=1583, raw p=0.221, Holm p=0.350 FAIL

MLP vs ridge (squared-error gain, positive favors MLP):
  ml: -0.000 (-0.001 to 0.000) -> ridge

EXPLORATION: edge-only bets, ROI at the bet price (2018-2022):
  ml ridge at close: 333 bets, win 48.0%, ROI -1.5% (-14.1% to 12.4%) not proven
  ml mlp at close: 452 bets, win 51.8%, ROI 2.5% (-7.1% to 12.4%) not proven

HOLDOUT (2023), never used for choices:
  ml ridge: slope 1.247 (-0.559 to 3.009), close bets 27 ROI -17.8%, open bets 0 CLV n/a
  ml mlp: slope 1.229 (-0.560 to 2.977), close bets 30 ROI -13.2%, open bets 0 CLV n/a

EXPLORATION: drop-one-group ridge slopes:
  ml minus rating: 0.521 (-0.317 to 1.308), n=1583
  ml minus experience: 0.471 (-0.455 to 1.353), n=1583
  ml minus physical: 0.310 (-0.734 to 1.292), n=1583
  ml minus line_level: 0.271 (-0.678 to 1.166), n=1583

EXPLORATION: by season (market model games slope bets ROI openBets CLV):
  2018 ml ridge 282 0.499 68 -3.9% 0 n/a
  2018 ml mlp 282 0.417 121 3.3% 0 n/a
  2019 ml ridge 343 0.354 71 -1.1% 0 n/a
  2019 ml mlp 343 0.219 101 8.8% 0 n/a
  2020 ml ridge 273 -0.278 77 -2.2% 0 n/a
  2020 ml mlp 273 -0.340 103 -5.4% 0 n/a
  2021 ml ridge 350 0.713 69 5.1% 0 n/a
  2021 ml mlp 350 0.656 85 8.3% 0 n/a
  2022 ml ridge 335 0.491 48 -7.3% 0 n/a
  2022 ml mlp 335 0.497 42 -7.7% 0 n/a
  2023* ml ridge 270 1.247 27 -17.8% 0 n/a
  2023* ml mlp 270 1.229 30 -13.2% 0 n/a

Latest ridge weights (fit on every finished game, through 2023):
  ml: intercept -0.0127, line_level 0.0221, elo_diff 0.0047, exp_diff 0.0041, debut_fav 0.0022, debut_dog 0.0199, layoff_fav -0.0094, layoff_dog -0.0084, streak_diff -0.0008, age_diff -0.0208, reach_diff 0.0051, height_diff 0.0046

VERDICT ml: no proven edge over the line: shadow-log only
```
