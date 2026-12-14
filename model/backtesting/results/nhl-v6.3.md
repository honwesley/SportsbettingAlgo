# NHL v6.3

```text
=== NHL v6.3 MARKET-PLUS RESEARCH ===
PRIOR SHA-256: 267ee5a572b654a19d83fc89f01b2189a0146c7bbe9665b8986c57ac3c71116c
Data: SportsBookReview archive 2011-12 to 2021-22 (open + close moneylines and totals); totals priced at -110 because the archive keeps one unlabeled total price.
Research and paper only. Holdout seasons (2021) never affect choices or headline tests.

Walk-forward isolation: true
Data check (slope of result on the closing line, should be near 1): ml 1.081 over 13666 ok, total 0.833 over 13666 ok

Coverage by season (close / open lines):
  2011: 1314 games, ml 1314/1314, total 1314/1314
  2012: 805 games, ml 805/805, total 805/805
  2013: 1322 games, ml 1321/1321, total 1321/1321
  2014: 1318 games, ml 1318/1318, total 1318/1318
  2015: 1320 games, ml 1320/1320, total 1320/1320
  2016: 1316 games, ml 1316/1316, total 1316/1316
  2017: 1354 games, ml 1354/1354, total 1354/1354
  2018: 1357 games, ml 1357/1357, total 1357/1357
  2019: 1211 games, ml 1211/1211, total 1211/1211
  2020: 950 games, ml 950/949, total 950/949
  2021: 1400 games, ml 1400/1397, total 1400/1400

Tuning on 2013, 2014 (ml MSE):
  lambda 10: n=2639 MSE 0.24022
  lambda 100: n=2639 MSE 0.24002
  lambda 1000: n=2639 MSE 0.23946
  lambda 3000: n=2639 MSE 0.23921
  lambda 10000: n=2639 MSE 0.23904
  lambda 30000: n=2639 MSE 0.23898
  lambda 100000: n=2639 MSE 0.23896
  MLP decay 0.0001: n=2639 MSE 0.24006
  MLP decay 0.001: n=2639 MSE 0.23985
  MLP decay 0.01: n=2639 MSE 0.23964
Chosen: lambda 100000, MLP decay 0.01

Headline tests 2015-2020 (one-sided, week-block bootstrap 2000, Holm across all 8):
  H1 ml ridge closing slope: -1.788 (-7.061 to 3.300) slope, n=7508, raw p=0.757, Holm p=1.000 FAIL
  H2 ml ridge open-to-close move slope: 29.827 (-9.813 to 71.473) slope, n=7507, raw p=0.071, Holm p=0.286 FAIL
  H3 ml mlp closing slope: -0.135 (-1.318 to 1.147) slope, n=7508, raw p=0.581, Holm p=1.000 FAIL
  H4 ml mlp open-to-close move slope: 18.922 (11.593 to 27.425) slope, n=7507, raw p=0.000, Holm p=0.004 PASS
  H5 total ridge closing slope: 3.202 (-1.514 to 8.187) slope, n=7508, raw p=0.096, Holm p=0.289 FAIL
  H6 total ridge open-to-close move slope: 3.428 (1.735 to 5.737) slope, n=7507, raw p=0.000, Holm p=0.004 PASS
  H7 total mlp closing slope: 1.693 (0.825 to 2.537) slope, n=7508, raw p=0.000, Holm p=0.004 PASS
  H8 total mlp open-to-close move slope: 1.027 (0.744 to 1.418) slope, n=7507, raw p=0.000, Holm p=0.004 PASS

MLP vs ridge (squared-error gain, positive favors MLP):
  ml: -0.000 (-0.000 to 0.000) -> ridge
  total: 0.006 (-0.003 to 0.014) -> ridge

EXPLORATION: edge-only bets, ROI at the bet price (2015-2020):
  total mlp at open: 1 bets, win 100.0%, ROI 90.9% (90.9% to 90.9%), CLV 3.500 goals (3.500 to 3.500)

HOLDOUT (2021), never used for choices:
  ml ridge: slope 23.416 (10.750 to 37.119), close bets 0 ROI n/a, open bets 0 CLV n/a
  ml mlp: slope 8.855 (4.109 to 13.515), close bets 0 ROI n/a, open bets 0 CLV n/a
  total ridge: slope 1.973 (-9.100 to 13.060), close bets 0 ROI n/a, open bets 0 CLV n/a
  total mlp: slope 0.795 (-1.099 to 2.597), close bets 0 ROI n/a, open bets 2 CLV 3.500

EXPLORATION: drop-one-group ridge slopes:
  ml minus strength: -2.415 (-7.975 to 3.140), n=7508
  total minus strength: 3.202 (-1.514 to 8.187), n=7508
  ml minus rest: -2.944 (-8.862 to 2.695), n=7508
  total minus rest: 3.169 (-1.554 to 8.188), n=7508
  ml minus scoring: -1.788 (-7.061 to 3.300), n=7508
  total minus scoring: 3.467 (-1.197 to 8.456), n=7508
  ml minus line_level: -2.171 (-7.877 to 3.270), n=7508
  total minus line_level: -2.954 (-7.181 to 1.267), n=7508

EXPLORATION: by season (market model games slope bets ROI openBets CLV):
  2015 ml ridge 1320 7.647 0 n/a 0 n/a
  2015 ml mlp 1320 1.400 0 n/a 0 n/a
  2015 total ridge 1320 20.082 0 n/a 0 n/a
  2015 total mlp 1320 1.142 0 n/a 0 n/a
  2016 ml ridge 1316 -13.787 0 n/a 0 n/a
  2016 ml mlp 1316 -2.917 0 n/a 0 n/a
  2016 total ridge 1316 30.808 0 n/a 0 n/a
  2016 total mlp 1316 1.475 0 n/a 0 n/a
  2017 ml ridge 1354 20.123 0 n/a 0 n/a
  2017 ml mlp 1354 12.113 0 n/a 0 n/a
  2017 total ridge 1354 24.754 0 n/a 0 n/a
  2017 total mlp 1354 1.148 0 n/a 0 n/a
  2018 ml ridge 1357 -0.003 0 n/a 0 n/a
  2018 ml mlp 1357 0.479 0 n/a 0 n/a
  2018 total ridge 1357 -4.543 0 n/a 0 n/a
  2018 total mlp 1357 0.186 0 n/a 0 n/a
  2019 ml ridge 1211 -5.081 0 n/a 0 n/a
  2019 ml mlp 1211 2.018 0 n/a 0 n/a
  2019 total ridge 1211 27.062 0 n/a 0 n/a
  2019 total mlp 1211 3.668 0 n/a 0 n/a
  2020 ml ridge 950 23.957 0 n/a 0 n/a
  2020 ml mlp 950 16.423 0 n/a 0 n/a
  2020 total ridge 950 21.167 0 n/a 0 n/a
  2020 total mlp 950 1.933 0 n/a 1 3.500
  2021* ml ridge 1400 23.416 0 n/a 0 n/a
  2021* ml mlp 1400 8.855 0 n/a 0 n/a
  2021* total ridge 1400 1.973 0 n/a 0 n/a
  2021* total mlp 1400 0.795 0 n/a 2 3.500

Latest ridge weights (fit on every finished game, through 2021):
  ml: intercept -0.0019, line_level 0.0020, elo_diff 0.0015, form_diff -0.0000, b2b_home -0.0039, b2b_away 0.0020, rest_diff 0.0003, early 0.0016
  total: intercept 0.1566, line_level -0.0208, scoring_sum -0.0017, b2b_home 0.0003, b2b_away -0.0043, early -0.0033

VERDICT ml: no proven edge over the line: shadow-log only
VERDICT total: ridge passes: paper-track as a live model
```
