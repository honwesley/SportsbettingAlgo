# MLB v6.3

```text
=== MLB v6.3 MARKET-PLUS RESEARCH ===
PRIOR SHA-256: bf945ea307c1e21aa53a19bfd7bc1a15ee7a7827d9bfc270b488d4f38b851d43
Data: SportsBookReview archive 2011-2021 (open + close moneylines and totals); no starting pitchers in this first pass; totals priced at -110.
Research and paper only. Holdout seasons (2021) never affect choices or headline tests.

Walk-forward isolation: true
Data check (slope of result on the closing line, should be near 1): ml 0.940 over 10337 ok, total 0.271 over 25536 FAILED

Coverage by season (close / open lines):
  2011: 2461 games, ml 1313/1306, total 2461/2461
  2012: 2464 games, ml 1273/1308, total 2464/2464
  2013: 2466 games, ml 1191/1257, total 2466/2466
  2014: 2456 games, ml 1254/1366, total 2456/2456
  2015: 2460 games, ml 1206/1370, total 2460/2460
  2016: 2453 games, ml 1067/1193, total 2453/2453
  2017: 2460 games, ml 1097/1233, total 2460/2460
  2018: 2461 games, ml 910/948, total 2461/2461
  2019: 2460 games, ml 898/987, total 2460/2460
  2020: 939 games, ml 344/362, total 939/937
  2021: 2456 games, ml 955/1015, total 2456/2456

Tuning on 2013, 2014 (ml MSE):
  lambda 10: n=2195 MSE 0.24834
  lambda 100: n=2195 MSE 0.24813
  lambda 1000: n=2195 MSE 0.24763
  lambda 3000: n=2195 MSE 0.24742
  lambda 10000: n=2195 MSE 0.24738
  lambda 30000: n=2195 MSE 0.24743
  lambda 100000: n=2195 MSE 0.24747
  MLP decay 0.0001: n=2195 MSE 0.24789
  MLP decay 0.001: n=2195 MSE 0.24783
  MLP decay 0.01: n=2195 MSE 0.24774
Chosen: lambda 10000, MLP decay 0.01

Headline tests 2015-2020 (one-sided, week-block bootstrap 2000, Holm across all 8):
  H1 ml ridge closing slope: -0.312 (-1.743 to 1.091) slope, n=4981, raw p=0.662, Holm p=1.000 FAIL
  H2 ml ridge open-to-close move slope: -5.166 (-12.882 to 2.319) slope, n=4563, raw p=0.910, Holm p=1.000 FAIL
  H3 ml mlp closing slope: -0.309 (-1.322 to 0.646) slope, n=4981, raw p=0.744, Holm p=1.000 FAIL
  H4 ml mlp open-to-close move slope: 3.126 (-2.433 to 8.301) slope, n=4563, raw p=0.137, Holm p=0.550 FAIL
  H5 total ridge closing slope: 2.626 (2.078 to 3.265) slope, n=13233, raw p=0.000, Holm p=0.004 PASS
  H6 total ridge open-to-close move slope: 0.319 (0.063 to 0.726) slope, n=13231, raw p=0.003, Holm p=0.017 PASS
  H7 total mlp closing slope: 1.281 (1.075 to 1.502) slope, n=13233, raw p=0.000, Holm p=0.004 PASS
  H8 total mlp open-to-close move slope: 0.125 (0.037 to 0.239) slope, n=13231, raw p=0.002, Holm p=0.012 PASS

MLP vs ridge (squared-error gain, positive favors MLP):
  ml: -0.000 (-0.000 to 0.000) -> ridge
  total: 0.038 (-0.012 to 0.086) -> ridge

EXPLORATION: edge-only bets, ROI at the bet price (2015-2020):
  ml ridge at close: 155 bets, win 40.6%, ROI 1.4% (-23.9% to 24.1%) not proven
  ml ridge at open: 146 bets, win 40.7%, ROI 2.1% (-23.0% to 26.9%) not proven, CLV -0.336 prob pts (-0.853 to 0.074)
  ml mlp at close: 778 bets, win 42.1%, ROI -5.4% (-13.1% to 3.1%) not proven
  ml mlp at open: 846 bets, win 42.8%, ROI -3.7% (-12.4% to 4.5%) not proven, CLV 0.118 prob pts (-0.091 to 0.327)
  total ridge at close: 1940 bets, win 59.9%, ROI 13.5% (9.1% to 18.3%)
  total ridge at open: 1609 bets, win 60.4%, ROI 14.4% (9.8% to 18.9%), CLV 0.160 runs (0.083 to 0.291)
  total mlp at close: 4726 bets, win 57.6%, ROI 9.6% (6.8% to 12.1%)
  total mlp at open: 4210 bets, win 57.3%, ROI 9.0% (6.0% to 12.0%), CLV 0.068 runs (0.001 to 0.135)

HOLDOUT (2021), never used for choices:
  ml ridge: slope 0.071 (-4.326 to 4.213), close bets 10 ROI -7.4%, open bets 12 CLV 0.515
  ml mlp: slope 0.112 (-4.606 to 4.449), close bets 0 ROI n/a, open bets 0 CLV n/a
  total ridge: slope 2.130 (1.257 to 2.904), close bets 185 ROI 9.8%, open bets 156 CLV 0.013
  total mlp: slope 0.914 (0.545 to 1.235), close bets 821 ROI 10.0%, open bets 702 CLV 0.023

EXPLORATION: drop-one-group ridge slopes:
  ml minus strength: -0.006 (-1.391 to 1.408), n=4981
  total minus strength: 2.626 (2.078 to 3.265), n=13233
  ml minus rest: -1.234 (-3.651 to 1.104), n=4981
  total minus rest: 2.626 (2.078 to 3.265), n=13233
  ml minus scoring: -0.312 (-1.722 to 1.167), n=4981
  total minus scoring: 2.623 (2.045 to 3.306), n=13233
  ml minus line_level: -0.445 (-2.089 to 1.239), n=4981
  total minus line_level: 1.231 (0.131 to 2.410), n=13233

EXPLORATION: by season (market model games slope bets ROI openBets CLV):
  2015 ml ridge 1076 2.092 16 39.3% 17 0.426
  2015 ml mlp 1076 0.947 447 -3.7% 396 0.227
  2015 total ridge 2460 2.657 584 14.6% 500 0.077
  2015 total mlp 2460 1.363 1285 11.4% 1192 0.044
  2016 ml ridge 962 0.347 39 19.1% 30 -0.394
  2016 ml mlp 962 0.204 94 -1.0% 71 0.015
  2016 total ridge 2453 2.098 441 13.8% 402 0.119
  2016 total mlp 2453 1.182 862 12.4% 771 0.081
  2017 ml ridge 985 -0.961 17 36.2% 16 0.335
  2017 ml mlp 985 -0.813 1 102.0% 2 2.154
  2017 total ridge 2460 1.649 314 17.3% 249 0.129
  2017 total mlp 2460 1.007 799 7.4% 714 0.101
  2018 ml ridge 826 0.370 35 -30.2% 21 -0.318
  2018 ml mlp 826 0.174 40 -26.3% 25 -0.178
  2018 total ridge 2461 4.489 397 7.0% 303 0.099
  2018 total mlp 2461 2.166 737 8.0% 616 -0.077
  2019 ml ridge 824 -2.124 35 -12.4% 24 -1.406
  2019 ml mlp 824 -2.109 4 -7.5% 3 -0.718
  2019 total ridge 2460 2.274 126 12.1% 95 1.079
  2019 total mlp 2460 0.955 774 5.7% 680 0.176
  2020 ml ridge 308 -1.558 13 -21.6% 10 0.002
  2020 ml mlp 308 -1.552 192 -7.4% 142 -0.093
  2020 total ridge 939 4.197 78 23.8% 60 0.100
  2020 total mlp 939 1.841 269 14.1% 237 0.116
  2021* ml ridge 869 0.071 10 -7.4% 12 0.515
  2021* ml mlp 869 0.112 0 n/a 0 n/a
  2021* total ridge 2456 2.130 185 9.8% 156 0.013
  2021* total mlp 2456 0.914 821 10.0% 702 0.023

Latest ridge weights (fit on every finished game, through 2021):
  ml: intercept 0.0055, line_level -0.0088, elo_diff 0.0026, form_diff 0.0009, b2b_home -0.0005, b2b_away 0.0102, rest_diff 0.0064, early 0.0086
  total: intercept 0.2677, line_level -0.1820, scoring_sum 0.1494, early 0.0487

VERDICT ml: no proven edge over the line: shadow-log only
VERDICT total: DATA FAILED: the closing line does not predict results (slope 0.271); lines and results are misaligned, so no result here counts
```
