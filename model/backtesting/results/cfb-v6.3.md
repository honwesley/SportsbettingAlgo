# CFB v6.3

```text
=== CFB v6.3 MARKET-PLUS RESEARCH ===
PRIOR SHA-256: f3f90399f596a689f5a5f49dca00a0d2b4da6f00f14466b8bdb33594bdd314e9
Data: CFBD lines 2013-2026 (median across books; openers from about 2021), v6.1 prior-only features (data/features/cfb.csv). FBS games only.
Research and paper only. Holdout seasons (2026) never affect choices or headline tests.

Walk-forward isolation: true
Data check (slope of result on the closing line, should be near 1): spread 1.013 over 12024 ok, total 0.943 over 11528 ok

Coverage by season (close / open lines):
  2013: 848 games, spread 848/0, total 737/0
  2014: 865 games, spread 865/0, total 760/0
  2015: 832 games, spread 832/0, total 765/0
  2016: 866 games, spread 866/0, total 760/0
  2017: 872 games, spread 872/0, total 784/0
  2018: 867 games, spread 867/0, total 849/0
  2019: 881 games, spread 881/0, total 881/0
  2020: 567 games, spread 567/0, total 567/0
  2021: 887 games, spread 887/878, total 887/879
  2022: 892 games, spread 892/818, total 892/823
  2023: 907 games, spread 907/849, total 907/851
  2024: 904 games, spread 904/861, total 903/861
  2025: 934 games, spread 934/934, total 934/934
  2026: 942 games, spread 942/942, total 942/940

Tuning on 2015, 2016 (spread MSE):
  lambda 10: n=1698 MSE 265.70926
  lambda 100: n=1698 MSE 265.04779
  lambda 1000: n=1698 MSE 263.84265
  lambda 3000: n=1698 MSE 263.49801
  lambda 10000: n=1698 MSE 263.38712
  lambda 30000: n=1698 MSE 263.40577
  lambda 100000: n=1698 MSE 263.46296
  MLP decay 0.0001: n=1698 MSE 263.42556
  MLP decay 0.001: n=1698 MSE 263.42828
  MLP decay 0.01: n=1698 MSE 263.41498
Chosen: lambda 10000, MLP decay 0.01

Headline tests 2017-2025 (one-sided, week-block bootstrap 2000, Holm across all 8):
  H1 spread ridge closing slope: 0.949 (0.375 to 1.534) slope, n=7711, raw p=0.001, Holm p=0.008 PASS
  H2 spread ridge open-to-close move slope: 0.183 (0.066 to 0.306) slope, n=4340, raw p=0.002, Holm p=0.012 PASS
  H3 spread mlp closing slope: 0.582 (0.190 to 1.046) slope, n=7711, raw p=0.001, Holm p=0.010 PASS
  H4 spread mlp open-to-close move slope: 0.089 (-0.002 to 0.186) slope, n=4340, raw p=0.028, Holm p=0.028 PASS
  H5 total ridge closing slope: 1.217 (0.248 to 2.294) slope, n=7604, raw p=0.008, Holm p=0.025 PASS
  H6 total ridge open-to-close move slope: 0.360 (0.121 to 0.608) slope, n=4347, raw p=0.003, Holm p=0.014 PASS
  H7 total mlp closing slope: 0.705 (0.103 to 1.361) slope, n=7604, raw p=0.008, Holm p=0.025 PASS
  H8 total mlp open-to-close move slope: 0.219 (0.078 to 0.371) slope, n=4347, raw p=0.002, Holm p=0.012 PASS

MLP vs ridge (squared-error gain, positive favors MLP):
  spread: -0.235 (-0.473 to -0.044) -> ridge
  total: -0.060 (-0.312 to 0.175) -> ridge

EXPLORATION: edge-only bets, ROI at the bet price (2017-2025):
  spread ridge at close: 47 bets, win 51.1%, ROI -2.5% (-36.4% to 23.1%) not proven
  spread ridge at open: 23 bets, win 47.8%, ROI -8.7% (-55.9% to 27.3%) not proven, CLV -0.435 pts (-0.793 to 0.271)
  spread mlp at close: 193 bets, win 49.2%, ROI -5.9% (-19.4% to 7.1%) not proven
  spread mlp at open: 139 bets, win 47.8%, ROI -8.6% (-22.4% to 7.2%) not proven, CLV -0.203 pts (-0.547 to 0.129)
  total ridge at close: 27 bets, win 51.9%, ROI -1.0% (-36.4% to 36.4%) not proven
  total ridge at open: 15 bets, win 53.3%, ROI 1.8% (-43.9% to 50.0%) not proven, CLV 0.283 pts (-0.385 to 0.863)
  total mlp at close: 30 bets, win 53.3%, ROI 1.8% (-32.3% to 37.5%) not proven
  total mlp at open: 15 bets, win 53.3%, ROI 1.8% (-43.9% to 50.0%) not proven, CLV 0.283 pts (-0.385 to 0.863)

HOLDOUT (2026), never used for choices:
  spread ridge: slope 1.982 (0.665 to 2.911), close bets 7 ROI 36.4%, open bets 7 CLV 1.500
  spread mlp: slope 1.927 (0.663 to 2.839), close bets 7 ROI 36.4%, open bets 7 CLV 1.500
  total ridge: slope -0.749 (-3.616 to 1.742), close bets 4 ROI -52.3%, open bets 4 CLV -1.000
  total mlp: slope -0.345 (-1.980 to 0.972), close bets 4 ROI -52.3%, open bets 4 CLV -1.000

EXPLORATION: drop-one-group ridge slopes:
  spread minus efficiency: 0.553 (-0.132 to 1.288), n=7711
  total minus efficiency: 1.526 (0.520 to 2.602), n=7604
  spread minus strength: 0.955 (0.381 to 1.544), n=7711
  total minus strength: 1.217 (0.248 to 2.294), n=7604
  spread minus rest: 0.976 (0.272 to 1.674), n=7711
  total minus rest: 0.743 (-0.567 to 2.325), n=7604
  spread minus talent: 0.971 (0.382 to 1.561), n=7711
  total minus talent: 1.200 (0.232 to 2.311), n=7604
  spread minus context: 1.111 (0.508 to 1.725), n=7711
  total minus context: 1.355 (0.374 to 2.449), n=7604
  spread minus line_level: 0.952 (0.378 to 1.548), n=7711
  total minus line_level: 0.732 (-0.250 to 1.764), n=7604

EXPLORATION: by season (market model games slope bets ROI openBets CLV):
  2017 spread ridge 872 -0.344 4 43.2% 0 n/a
  2017 spread mlp 872 -0.286 8 -28.4% 0 n/a
  2017 total ridge 784 1.636 1 90.9% 0 n/a
  2017 total mlp 784 0.250 3 90.9% 0 n/a
  2018 spread ridge 867 2.812 2 90.9% 0 n/a
  2018 spread mlp 867 2.615 3 27.3% 0 n/a
  2018 total ridge 849 -0.666 4 -100.0% 0 n/a
  2018 total mlp 849 -0.626 4 -100.0% 0 n/a
  2019 spread ridge 881 1.461 3 -100.0% 0 n/a
  2019 spread mlp 881 0.953 29 -7.8% 0 n/a
  2019 total ridge 881 -1.016 2 -4.5% 0 n/a
  2019 total mlp 881 -0.915 2 -4.5% 0 n/a
  2020 spread ridge 567 1.655 13 2.8% 0 n/a
  2020 spread mlp 567 1.612 16 7.4% 0 n/a
  2020 total ridge 567 0.243 1 90.9% 0 n/a
  2020 total mlp 567 -0.054 1 90.9% 0 n/a
  2021 spread ridge 887 -0.197 18 -4.5% 16 -0.766
  2021 spread mlp 887 -0.116 125 -6.7% 126 -0.222
  2021 total ridge 887 4.022 6 27.3% 5 -0.400
  2021 total mlp 887 4.070 6 27.3% 5 -0.400
  2022 spread ridge 892 1.131 2 -4.5% 2 1.500
  2022 spread mlp 892 0.956 2 -4.5% 2 1.500
  2022 total ridge 892 1.459 5 14.5% 2 0.250
  2022 total mlp 892 0.814 6 -4.5% 2 0.250
  2023 spread ridge 907 0.308 0 n/a 0 n/a
  2023 spread mlp 907 0.293 2 90.9% 2 -0.500
  2023 total ridge 907 2.185 3 -36.4% 3 0.417
  2023 total mlp 907 2.101 3 -36.4% 3 0.417
  2024 spread ridge 904 1.694 2 -4.5% 2 0.750
  2024 spread mlp 904 1.637 2 -4.5% 2 0.750
  2024 total ridge 903 1.823 4 -4.5% 4 1.125
  2024 total mlp 903 0.629 4 -4.5% 4 1.125
  2025 spread ridge 934 0.426 3 -36.4% 3 -0.750
  2025 spread mlp 934 0.280 6 -36.4% 7 -0.536
  2025 total ridge 934 4.788 1 90.9% 1 0.000
  2025 total mlp 934 4.546 1 90.9% 1 0.000
  2026* spread ridge 902 1.982 7 36.4% 7 1.500
  2026* spread mlp 902 1.927 7 36.4% 7 1.500
  2026* total ridge 902 -0.749 4 -52.3% 4 -1.000
  2026* total mlp 902 -0.345 4 -52.3% 4 -1.000

Latest ridge weights (fit on every finished game, through 2026):
  spread: intercept -0.1314, line_level -0.0030, eff_off_ppa_diff -0.7877, eff_def_ppa_diff 0.8313, eff_success_diff 1.8972, eff_explosiveness_diff -2.5372, eff_pass_ppa_diff -0.7282, eff_rush_ppa_diff 0.2964, eff_stuff_rate_diff -5.9947, eff_line_yards_diff 0.3822, no_history_home 11.7997, no_history_away -1.2390, strength_elo_diff -0.0131, strength_cfbd_elo_diff 0.0250, rest_diff 0.0045, rest_home_short -0.6247, rest_away_short 1.0697, rest_home_bye 0.4335, rest_away_bye 0.0929, talent_composite_diff 0.0006, recruiting_points_diff 0.1429, fbs_vs_lower 0.0378, ctx_conference -0.1953, ctx_neutral 0.3398, ctx_postseason 0.0258, ctx_week 0.0240
  total: intercept 0.3271, line_level -0.0313, rest_home_short -3.2134, rest_away_short 0.2104, rest_home_bye -0.3621, rest_away_bye -0.4833, fbs_vs_lower 0.5610, ctx_conference -0.0772, ctx_neutral -0.0885, ctx_postseason 0.6559, ctx_week 0.3727, no_history_home 0.0000, no_history_away -2.0874

VERDICT spread: ridge passes: paper-track as a live model
VERDICT total: ridge passes: paper-track as a live model
```
