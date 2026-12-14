# NFL v6.3

```text
=== NFL v6.3 MARKET-PLUS RESEARCH ===
PRIOR SHA-256: c45dfbc360cdff5b66cbdb9e329d60b949a5f63e89791f9c98b0bcecdebe5367
Research only. No real bets are placed. 2026 is a separate holdout and never affects choices.
An interval excluding zero is described as adding information beyond the line; otherwise there is no proven information.

Walk-forward isolation: true (every latest training kickoff precedes the earliest test kickoff).

Opening-line coverage:
season  games  totals  spreads  note
2012  267  0  0  no opening data; skipped at open
2013  267  0  0  no opening data; skipped at open
2014  267  267  267
2015  267  267  267
2016  267  267  267
2017  267  0  0  no opening data; skipped at open
2018  267  0  0  no opening data; skipped at open
2019  267  0  0  no opening data; skipped at open
2020  269  0  0  no opening data; skipped at open
2021  285  0  0  no opening data; skipped at open
2022  284  0  0  no opening data; skipped at open
2023  285  192  192
2024  285  284  284
2025  285  285  285
2026  272  203  203

Ridge tuning (2013-2015 predictions; total MSE):
half-life 4, lambda 10: n=801, MSE 184.271
half-life 4, lambda 100: n=801, MSE 183.658
half-life 4, lambda 1000: n=801, MSE 181.747
half-life 4, lambda 3000: n=801, MSE 181.983
half-life 4, lambda 10000: n=801, MSE 182.629
half-life 4, lambda 30000: n=801, MSE 182.989
half-life 6, lambda 10: n=801, MSE 184.222
half-life 6, lambda 100: n=801, MSE 183.658
half-life 6, lambda 1000: n=801, MSE 181.433
half-life 6, lambda 3000: n=801, MSE 181.473
half-life 6, lambda 10000: n=801, MSE 181.973
half-life 6, lambda 30000: n=801, MSE 182.279
half-life 8, lambda 10: n=801, MSE 184.223
half-life 8, lambda 100: n=801, MSE 183.685
half-life 8, lambda 1000: n=801, MSE 181.382
half-life 8, lambda 3000: n=801, MSE 181.337
half-life 8, lambda 10000: n=801, MSE 181.776
half-life 8, lambda 30000: n=801, MSE 182.060
half-life 12, lambda 10: n=801, MSE 184.411
half-life 12, lambda 100: n=801, MSE 183.904
half-life 12, lambda 1000: n=801, MSE 181.557
half-life 12, lambda 3000: n=801, MSE 181.456
half-life 12, lambda 10000: n=801, MSE 181.841
half-life 12, lambda 30000: n=801, MSE 182.109
Chosen: half-life 8, lambda 3000

MLP weight-decay tuning:
decay 0.0001: n=801, total MSE 180.854, spread MSE 181.533
decay 0.001: n=801, total MSE 180.852, spread MSE 181.532
decay 0.01: n=801, total MSE 180.736, spread MSE 181.520
Chosen decay: 0.01

Eight pre-registered headline tests (one-sided, week-block bootstrap, Holm together):
H1 ridge total closing slope: 0.429 (0.087 to 0.778), n=2761, raw p=0.008, Holm p=0.042 — PASS
H2 ridge spread closing slope: 0.252 (-0.217 to 0.719), n=2761, raw p=0.150, Holm p=0.602 — FAIL
H3 mlp total closing slope: 0.528 (0.186 to 0.890), n=2761, raw p=0.001, Holm p=0.006 — PASS
H4 mlp spread closing slope: 0.235 (-0.244 to 0.711), n=2761, raw p=0.184, Holm p=0.602 — FAIL
H5 ridge total opening CLV: 1.008 (0.641 to 1.343), n=91, raw p=0.000, Holm p=0.004 — PASS
H6 ridge spread opening CLV: 0.030 (-0.472 to 0.578), n=33, raw p=0.473, Holm p=0.602 — FAIL
H7 mlp total opening CLV: 0.957 (0.623 to 1.286), n=94, raw p=0.000, Holm p=0.004 — PASS
H8 mlp spread opening CLV: 0.234 (-0.353 to 0.897), n=32, raw p=0.236, Holm p=0.602 — FAIL

Paired squared-error improvement (positive favors first named challenger):
total: ridge vs v6.2 -0.807 (-2.224 to 0.575); MLP vs v6.2 -0.451 (-1.779 to 0.801); MLP vs ridge 0.355 (-0.057 to 0.770).
  opening mean CLV: ridge 1.008, MLP 0.957, v6.2 0.722
spread: ridge vs v6.2 0.202 (-0.577 to 1.035); MLP vs v6.2 0.199 (-0.524 to 0.947); MLP vs ridge -0.004 (-0.292 to 0.252).
  opening mean CLV: ridge 0.030, MLP 0.234, v6.2 0.962

EXPLORATION — ROI and CLV:
ridge total close: 429 bets, ROI 6.8% (-2.6% to 16.6%) not proven
ridge total open: 91 bets, ROI 0.8% (-19.1% to 21.8%) not proven, CLV 1.008 (0.641 to 1.343)
ridge spread close: 281 bets, ROI -0.1% (-10.6% to 10.4%) not proven
ridge spread open: 33 bets, ROI 15.7% (-14.4% to 47.8%) not proven, CLV 0.030 (-0.472 to 0.578)
mlp total close: 433 bets, ROI 8.3% (-1.3% to 18.5%) not proven
mlp total open: 94 bets, ROI 3.7% (-15.5% to 23.4%) not proven, CLV 0.957 (0.623 to 1.286)
mlp spread close: 262 bets, ROI -2.7% (-13.9% to 8.8%) not proven
mlp spread open: 32 bets, ROI -7.4% (-36.4% to 25.4%) not proven, CLV 0.234 (-0.353 to 0.897)
v62 total close: 379 bets, ROI 2.0% (-7.4% to 12.4%) not proven
v62 total open: 44 bets, ROI 19.4% (-6.7% to 45.7%) not proven, CLV 0.722 (0.232 to 1.250)
v62 spread close: 137 bets, ROI 3.3% (-11.9% to 19.0%) not proven
v62 spread open: 13 bets, ROI 2.8% (-41.3% to 46.9%) not proven, CLV 0.962 (-0.464 to 2.786)

EXPLORATION — drop-one ridge slopes:
total minus qb: slope 0.474 (0.045 to 0.902), n=2761 adds information beyond the line
total minus efficiency_pace: slope 0.759 (0.304 to 1.209), n=2761 adds information beyond the line
total minus streaks: slope 0.432 (0.080 to 0.792), n=2761 adds information beyond the line
total minus weather_context: slope 0.282 (-0.109 to 0.676), n=2761 no proven information
total minus injuries: slope 0.279 (-0.077 to 0.650), n=2761 no proven information
total minus line_level: slope 0.360 (0.029 to 0.691), n=2761 adds information beyond the line
spread minus qb: slope 0.292 (-0.314 to 0.904), n=2761 no proven information
spread minus efficiency_pace: slope 0.234 (-0.361 to 0.859), n=2761 no proven information
spread minus streaks: slope 0.208 (-0.265 to 0.683), n=2761 no proven information
spread minus weather_context: slope 0.302 (-0.159 to 0.755), n=2761 no proven information
spread minus injuries: slope 0.208 (-0.272 to 0.674), n=2761 no proven information
spread minus line_level: slope 0.230 (-0.205 to 0.654), n=2761 no proven information

EXPLORATION — by season:
season model market games bets slope ROI
2016 ridge total 267 76 0.196 11.8%
2016 ridge spread 267 32 1.225 22.4%
2016 mlp total 267 77 0.176 5.4%
2016 mlp spread 267 32 1.253 22.4%
2016 v62 total 267 48 0.449 7.4%
2016 v62 spread 267 20 0.663 10.0%
2017 ridge total 267 61 0.107 6.4%
2017 ridge spread 267 48 -0.250 -6.4%
2017 mlp total 267 66 0.181 4.1%
2017 mlp spread 267 45 -0.304 -8.7%
2017 v62 total 267 37 0.942 8.4%
2017 v62 spread 267 22 -0.304 12.8%
2018 ridge total 267 44 0.058 -17.6%
2018 ridge spread 267 43 0.784 4.4%
2018 mlp total 267 40 0.288 -9.3%
2018 mlp spread 267 35 1.182 -1.8%
2018 v62 total 267 41 0.361 -16.2%
2018 v62 spread 267 17 0.898 12.3%
2019 ridge total 267 36 0.835 11.4%
2019 ridge spread 267 33 -1.076 7.2%
2019 mlp total 267 41 0.610 9.5%
2019 mlp spread 267 29 -1.133 2.2%
2019 v62 total 267 39 -0.198 -7.0%
2019 v62 spread 267 17 -0.558 23.5%
2020 ridge total 269 25 1.100 6.9%
2020 ridge spread 269 36 0.153 -31.1%
2020 mlp total 269 26 1.093 2.8%
2020 mlp spread 269 36 0.132 -31.1%
2020 v62 total 269 38 -0.098 -4.5%
2020 v62 spread 269 11 -0.685 -30.6%
2021 ridge total 285 43 1.373 26.6%
2021 ridge spread 285 26 0.403 17.5%
2021 mlp total 285 42 1.388 25.1%
2021 mlp spread 285 25 0.408 22.2%
2021 v62 total 285 34 0.891 12.3%
2021 v62 spread 285 12 -0.085 12.1%
2022 ridge total 284 36 -0.040 19.4%
2022 ridge spread 284 22 -0.531 -13.2%
2022 mlp total 284 35 -0.015 17.4%
2022 mlp spread 284 21 -0.530 -9.1%
2022 v62 total 284 24 1.526 27.3%
2022 v62 spread 284 10 -0.874 5.5%
2023 ridge total 285 45 -0.352 4.0%
2023 ridge spread 285 15 0.106 -10.9%
2023 mlp total 285 34 0.378 18.2%
2023 mlp spread 285 10 0.376 -23.6%
2023 v62 total 285 39 1.880 -1.9%
2023 v62 spread 285 8 -0.867 -28.4%
2024 ridge total 285 34 0.292 -15.8%
2024 ridge spread 285 12 1.783 43.2%
2024 mlp total 285 44 0.425 6.4%
2024 mlp spread 285 15 0.873 14.5%
2024 v62 total 285 39 0.229 5.4%
2024 v62 spread 285 3 2.703 90.9%
2025 ridge total 285 29 1.423 11.9%
2025 ridge spread 285 14 0.698 -18.2%
2025 mlp total 285 28 1.444 9.1%
2025 mlp spread 285 14 0.697 -18.2%
2025 v62 total 285 40 0.627 0.2%
2025 v62 spread 285 17 -0.245 -32.6%
2026 ridge total 206 16 0.577 7.4%
2026 ridge spread 206 4 0.748 -52.3%
2026 mlp total 206 16 0.504 19.3%
2026 mlp spread 206 4 0.852 -52.3%
2026 v62 total 206 26 -0.049 -4.5%
2026 v62 spread 206 8 0.788 67.0%

Latest ridge weights (* = on fence):
total:
  intercept: -0.236 start 0.000 fence [-1.500, 1.500]
  line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
  qb_change_count: -0.624 start -0.800 fence [-3.000, 1.000]
  qb_downgrade_sum: -0.144 start -0.600 fence [-2.000, 0.000]
  qb_epa_sum: 0.266 start 0.500 fence [-0.500, 1.500]
  qb_rookie_count: -0.386 start -0.500 fence [-2.000, 0.500]
  off_epa_sum: 0.152 start 0.400 fence [-0.500, 1.500]
  def_epa_sum: 0.278 start 0.400 fence [-0.500, 1.500]
  pace_sum: 0.228 start 0.500 fence [-0.500, 1.500]
  pass_rate_sum: 0.069 start 0.200 fence [-0.500, 1.000]
  ou_resid_sum: -0.036 start -0.030 fence [-0.150, 0.050]
  ctx_wind15: -1.751 start -1.500 fence [-4.000, 0.000]
  ctx_cold32: -0.121 start -0.500 fence [-2.000, 0.500]
  ctx_dome: 0.633 start 0.300 fence [-1.000, 1.500]
  short_rest_count: -0.122 start -0.300 fence [-1.500, 0.500]
  ctx_division: -0.524 start -0.300 fence [-1.500, 0.500]
  inj_ol_sum: -0.250 start -0.200 fence [-1.000, 0.300]
  inj_skill_sum: 0.257 start -0.300 fence [-1.000, 0.300]
  inj_def_sum: 0.604 start 0.300 fence [-0.300, 1.000]
  ctx_postseason: 0.091 start 0.000 fence [-2.000, 2.000]
  early_season: -0.046 start 0.000 fence [-1.500, 1.500]
spread:
  intercept: 0.087 start 0.000 fence [-1.500, 1.500]
  line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
  qb_change_diff: -0.349 start -1.000 fence [-3.000, 1.000]
  qb_downgrade_diff: -0.262 start -0.800 fence [-2.500, 0.000]
  qb_epa_diff: 0.298 start 0.600 fence [-0.500, 1.500]
  eff_off_epa_diff: 0.188 start 0.300 fence [-0.500, 1.000]
  eff_def_epa_diff: -0.124 start -0.300 fence [-1.000, 0.500]
  strength_elo_diff: 0.062 start 0.100 fence [-0.300, 0.500]
  rest_diff: 0.040 start 0.050 fence [-0.200, 0.300]
  rest_home_bye: -0.227 start 0.300 fence [-0.500, 1.000]
  rest_away_bye: -0.337 start -0.300 fence [-1.000, 0.500]
  ats_resid_diff: -0.057 start -0.030 fence [-0.100, 0.050]
  inj_ol_diff: -0.029 start -0.300 fence [-1.000, 0.300]
  inj_skill_diff: -0.521 start -0.300 fence [-1.000, 0.300]
  inj_front_diff: -0.194 start -0.200 fence [-1.000, 0.300]
  inj_secondary_diff: -0.297 start -0.200 fence [-1.000, 0.300]
  ctx_neutral: -0.206 start 0.000 fence [-1.500, 1.500]

EXPLORATION — ridge weights by prediction season (* = on fence):
2016 total intercept: -0.450 start 0.000 fence [-1.500, 1.500]
2016 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2016 total qb_change_count: -0.540 start -0.800 fence [-3.000, 1.000]
2016 total qb_downgrade_sum: -0.366 start -0.600 fence [-2.000, 0.000]
2016 total qb_epa_sum: 0.403 start 0.500 fence [-0.500, 1.500]
2016 total qb_rookie_count: -0.274 start -0.500 fence [-2.000, 0.500]
2016 total off_epa_sum: 0.300 start 0.400 fence [-0.500, 1.500]
2016 total def_epa_sum: 0.402 start 0.400 fence [-0.500, 1.500]
2016 total pace_sum: 0.381 start 0.500 fence [-0.500, 1.500]
2016 total pass_rate_sum: 0.164 start 0.200 fence [-0.500, 1.000]
2016 total ou_resid_sum: -0.044 start -0.030 fence [-0.150, 0.050]
2016 total ctx_wind15: -1.509 start -1.500 fence [-4.000, 0.000]
2016 total ctx_cold32: 0.130 start -0.500 fence [-2.000, 0.500]
2016 total ctx_dome: 0.391 start 0.300 fence [-1.000, 1.500]
2016 total short_rest_count: -0.326 start -0.300 fence [-1.500, 0.500]
2016 total ctx_division: -0.748 start -0.300 fence [-1.500, 0.500]
2016 total inj_ol_sum: -0.138 start -0.200 fence [-1.000, 0.300]
2016 total inj_skill_sum: -0.086 start -0.300 fence [-1.000, 0.300]
2016 total inj_def_sum: 0.445 start 0.300 fence [-0.300, 1.000]
2016 total ctx_postseason: -0.170 start 0.000 fence [-2.000, 2.000]
2016 total early_season: 0.105 start 0.000 fence [-1.500, 1.500]
2016 spread intercept: 0.107 start 0.000 fence [-1.500, 1.500]
2016 spread line_level: 0.040 start 0.000 fence [-0.050, 0.050]
2016 spread qb_change_diff: -0.452 start -1.000 fence [-3.000, 1.000]
2016 spread qb_downgrade_diff: -0.322 start -0.800 fence [-2.500, 0.000]
2016 spread qb_epa_diff: 0.468 start 0.600 fence [-0.500, 1.500]
2016 spread eff_off_epa_diff: 0.230 start 0.300 fence [-0.500, 1.000]
2016 spread eff_def_epa_diff: -0.162 start -0.300 fence [-1.000, 0.500]
2016 spread strength_elo_diff: 0.080 start 0.100 fence [-0.300, 0.500]
2016 spread rest_diff: 0.025 start 0.050 fence [-0.200, 0.300]
2016 spread rest_home_bye: -0.061 start 0.300 fence [-0.500, 1.000]
2016 spread rest_away_bye: -0.463 start -0.300 fence [-1.000, 0.500]
2016 spread ats_resid_diff: -0.050 start -0.030 fence [-0.100, 0.050]
2016 spread inj_ol_diff: -0.121 start -0.300 fence [-1.000, 0.300]
2016 spread inj_skill_diff: -0.157 start -0.300 fence [-1.000, 0.300]
2016 spread inj_front_diff: 0.073 start -0.200 fence [-1.000, 0.300]
2016 spread inj_secondary_diff: -0.262 start -0.200 fence [-1.000, 0.300]
2016 spread ctx_neutral: -0.431 start 0.000 fence [-1.500, 1.500]
2017 total intercept: -0.342 start 0.000 fence [-1.500, 1.500]
2017 total line_level: -0.069 start 0.000 fence [-0.080, 0.080]
2017 total qb_change_count: -0.655 start -0.800 fence [-3.000, 1.000]
2017 total qb_downgrade_sum: -0.294 start -0.600 fence [-2.000, 0.000]
2017 total qb_epa_sum: 0.371 start 0.500 fence [-0.500, 1.500]
2017 total qb_rookie_count: -0.373 start -0.500 fence [-2.000, 0.500]
2017 total off_epa_sum: 0.280 start 0.400 fence [-0.500, 1.500]
2017 total def_epa_sum: 0.404 start 0.400 fence [-0.500, 1.500]
2017 total pace_sum: 0.363 start 0.500 fence [-0.500, 1.500]
2017 total pass_rate_sum: 0.143 start 0.200 fence [-0.500, 1.000]
2017 total ou_resid_sum: -0.042 start -0.030 fence [-0.150, 0.050]
2017 total ctx_wind15: -1.338 start -1.500 fence [-4.000, 0.000]
2017 total ctx_cold32: -0.233 start -0.500 fence [-2.000, 0.500]
2017 total ctx_dome: 0.354 start 0.300 fence [-1.000, 1.500]
2017 total short_rest_count: -0.392 start -0.300 fence [-1.500, 0.500]
2017 total ctx_division: -0.613 start -0.300 fence [-1.500, 0.500]
2017 total inj_ol_sum: -0.147 start -0.200 fence [-1.000, 0.300]
2017 total inj_skill_sum: -0.064 start -0.300 fence [-1.000, 0.300]
2017 total inj_def_sum: 0.461 start 0.300 fence [-0.300, 1.000]
2017 total ctx_postseason: -0.107 start 0.000 fence [-2.000, 2.000]
2017 total early_season: 0.176 start 0.000 fence [-1.500, 1.500]
2017 spread intercept: 0.228 start 0.000 fence [-1.500, 1.500]
2017 spread line_level: 0.045 start 0.000 fence [-0.050, 0.050]
2017 spread qb_change_diff: -0.442 start -1.000 fence [-3.000, 1.000]
2017 spread qb_downgrade_diff: -0.260 start -0.800 fence [-2.500, 0.000]
2017 spread qb_epa_diff: 0.464 start 0.600 fence [-0.500, 1.500]
2017 spread eff_off_epa_diff: 0.244 start 0.300 fence [-0.500, 1.000]
2017 spread eff_def_epa_diff: -0.161 start -0.300 fence [-1.000, 0.500]
2017 spread strength_elo_diff: 0.084 start 0.100 fence [-0.300, 0.500]
2017 spread rest_diff: 0.030 start 0.050 fence [-0.200, 0.300]
2017 spread rest_home_bye: -0.094 start 0.300 fence [-0.500, 1.000]
2017 spread rest_away_bye: -0.490 start -0.300 fence [-1.000, 0.500]
2017 spread ats_resid_diff: -0.054 start -0.030 fence [-0.100, 0.050]
2017 spread inj_ol_diff: -0.145 start -0.300 fence [-1.000, 0.300]
2017 spread inj_skill_diff: -0.010 start -0.300 fence [-1.000, 0.300]
2017 spread inj_front_diff: 0.124 start -0.200 fence [-1.000, 0.300]
2017 spread inj_secondary_diff: -0.329 start -0.200 fence [-1.000, 0.300]
2017 spread ctx_neutral: -0.498 start 0.000 fence [-1.500, 1.500]
2018 total intercept: -0.189 start 0.000 fence [-1.500, 1.500]
2018 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2018 total qb_change_count: -0.718 start -0.800 fence [-3.000, 1.000]
2018 total qb_downgrade_sum: -0.273 start -0.600 fence [-2.000, 0.000]
2018 total qb_epa_sum: 0.345 start 0.500 fence [-0.500, 1.500]
2018 total qb_rookie_count: -0.258 start -0.500 fence [-2.000, 0.500]
2018 total off_epa_sum: 0.245 start 0.400 fence [-0.500, 1.500]
2018 total def_epa_sum: 0.334 start 0.400 fence [-0.500, 1.500]
2018 total pace_sum: 0.355 start 0.500 fence [-0.500, 1.500]
2018 total pass_rate_sum: 0.167 start 0.200 fence [-0.500, 1.000]
2018 total ou_resid_sum: -0.044 start -0.030 fence [-0.150, 0.050]
2018 total ctx_wind15: -1.483 start -1.500 fence [-4.000, 0.000]
2018 total ctx_cold32: -0.411 start -0.500 fence [-2.000, 0.500]
2018 total ctx_dome: 0.285 start 0.300 fence [-1.000, 1.500]
2018 total short_rest_count: -0.341 start -0.300 fence [-1.500, 0.500]
2018 total ctx_division: -0.735 start -0.300 fence [-1.500, 0.500]
2018 total inj_ol_sum: -0.206 start -0.200 fence [-1.000, 0.300]
2018 total inj_skill_sum: -0.069 start -0.300 fence [-1.000, 0.300]
2018 total inj_def_sum: 0.397 start 0.300 fence [-0.300, 1.000]
2018 total ctx_postseason: 0.037 start 0.000 fence [-2.000, 2.000]
2018 total early_season: 0.073 start 0.000 fence [-1.500, 1.500]
2018 spread intercept: 0.315 start 0.000 fence [-1.500, 1.500]
2018 spread line_level: 0.045 start 0.000 fence [-0.050, 0.050]
2018 spread qb_change_diff: -0.672 start -1.000 fence [-3.000, 1.000]
2018 spread qb_downgrade_diff: -0.313 start -0.800 fence [-2.500, 0.000]
2018 spread qb_epa_diff: 0.432 start 0.600 fence [-0.500, 1.500]
2018 spread eff_off_epa_diff: 0.209 start 0.300 fence [-0.500, 1.000]
2018 spread eff_def_epa_diff: -0.142 start -0.300 fence [-1.000, 0.500]
2018 spread strength_elo_diff: 0.078 start 0.100 fence [-0.300, 0.500]
2018 spread rest_diff: 0.027 start 0.050 fence [-0.200, 0.300]
2018 spread rest_home_bye: -0.375 start 0.300 fence [-0.500, 1.000]
2018 spread rest_away_bye: -0.852 start -0.300 fence [-1.000, 0.500]
2018 spread ats_resid_diff: -0.054 start -0.030 fence [-0.100, 0.050]
2018 spread inj_ol_diff: -0.043 start -0.300 fence [-1.000, 0.300]
2018 spread inj_skill_diff: 0.002 start -0.300 fence [-1.000, 0.300]
2018 spread inj_front_diff: -0.114 start -0.200 fence [-1.000, 0.300]
2018 spread inj_secondary_diff: -0.360 start -0.200 fence [-1.000, 0.300]
2018 spread ctx_neutral: -0.498 start 0.000 fence [-1.500, 1.500]
2019 total intercept: -0.263 start 0.000 fence [-1.500, 1.500]
2019 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2019 total qb_change_count: -0.603 start -0.800 fence [-3.000, 1.000]
2019 total qb_downgrade_sum: -0.106 start -0.600 fence [-2.000, 0.000]
2019 total qb_epa_sum: 0.317 start 0.500 fence [-0.500, 1.500]
2019 total qb_rookie_count: -0.232 start -0.500 fence [-2.000, 0.500]
2019 total off_epa_sum: 0.240 start 0.400 fence [-0.500, 1.500]
2019 total def_epa_sum: 0.324 start 0.400 fence [-0.500, 1.500]
2019 total pace_sum: 0.343 start 0.500 fence [-0.500, 1.500]
2019 total pass_rate_sum: 0.148 start 0.200 fence [-0.500, 1.000]
2019 total ou_resid_sum: -0.041 start -0.030 fence [-0.150, 0.050]
2019 total ctx_wind15: -1.719 start -1.500 fence [-4.000, 0.000]
2019 total ctx_cold32: -0.368 start -0.500 fence [-2.000, 0.500]
2019 total ctx_dome: 0.229 start 0.300 fence [-1.000, 1.500]
2019 total short_rest_count: -0.147 start -0.300 fence [-1.500, 0.500]
2019 total ctx_division: -0.743 start -0.300 fence [-1.500, 0.500]
2019 total inj_ol_sum: -0.197 start -0.200 fence [-1.000, 0.300]
2019 total inj_skill_sum: 0.067 start -0.300 fence [-1.000, 0.300]
2019 total inj_def_sum: 0.381 start 0.300 fence [-0.300, 1.000]
2019 total ctx_postseason: -0.251 start 0.000 fence [-2.000, 2.000]
2019 total early_season: 0.128 start 0.000 fence [-1.500, 1.500]
2019 spread intercept: 0.300 start 0.000 fence [-1.500, 1.500]
2019 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050]
2019 spread qb_change_diff: -0.540 start -1.000 fence [-3.000, 1.000]
2019 spread qb_downgrade_diff: -0.499 start -0.800 fence [-2.500, 0.000]
2019 spread qb_epa_diff: 0.410 start 0.600 fence [-0.500, 1.500]
2019 spread eff_off_epa_diff: 0.203 start 0.300 fence [-0.500, 1.000]
2019 spread eff_def_epa_diff: -0.123 start -0.300 fence [-1.000, 0.500]
2019 spread strength_elo_diff: 0.075 start 0.100 fence [-0.300, 0.500]
2019 spread rest_diff: 0.022 start 0.050 fence [-0.200, 0.300]
2019 spread rest_home_bye: -0.472 start 0.300 fence [-0.500, 1.000]
2019 spread rest_away_bye: -0.998 start -0.300 fence [-1.000, 0.500]
2019 spread ats_resid_diff: -0.063 start -0.030 fence [-0.100, 0.050]
2019 spread inj_ol_diff: -0.065 start -0.300 fence [-1.000, 0.300]
2019 spread inj_skill_diff: -0.209 start -0.300 fence [-1.000, 0.300]
2019 spread inj_front_diff: 0.079 start -0.200 fence [-1.000, 0.300]
2019 spread inj_secondary_diff: -0.407 start -0.200 fence [-1.000, 0.300]
2019 spread ctx_neutral: -0.927 start 0.000 fence [-1.500, 1.500]
2020 total intercept: -0.214 start 0.000 fence [-1.500, 1.500]
2020 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2020 total qb_change_count: -0.454 start -0.800 fence [-3.000, 1.000]
2020 total qb_downgrade_sum: -0.102 start -0.600 fence [-2.000, 0.000]
2020 total qb_epa_sum: 0.305 start 0.500 fence [-0.500, 1.500]
2020 total qb_rookie_count: -0.313 start -0.500 fence [-2.000, 0.500]
2020 total off_epa_sum: 0.209 start 0.400 fence [-0.500, 1.500]
2020 total def_epa_sum: 0.349 start 0.400 fence [-0.500, 1.500]
2020 total pace_sum: 0.346 start 0.500 fence [-0.500, 1.500]
2020 total pass_rate_sum: 0.139 start 0.200 fence [-0.500, 1.000]
2020 total ou_resid_sum: -0.039 start -0.030 fence [-0.150, 0.050]
2020 total ctx_wind15: -1.630 start -1.500 fence [-4.000, 0.000]
2020 total ctx_cold32: -0.590 start -0.500 fence [-2.000, 0.500]
2020 total ctx_dome: 0.295 start 0.300 fence [-1.000, 1.500]
2020 total short_rest_count: -0.184 start -0.300 fence [-1.500, 0.500]
2020 total ctx_division: -0.789 start -0.300 fence [-1.500, 0.500]
2020 total inj_ol_sum: -0.180 start -0.200 fence [-1.000, 0.300]
2020 total inj_skill_sum: 0.054 start -0.300 fence [-1.000, 0.300]
2020 total inj_def_sum: 0.403 start 0.300 fence [-0.300, 1.000]
2020 total ctx_postseason: -0.224 start 0.000 fence [-2.000, 2.000]
2020 total early_season: 0.033 start 0.000 fence [-1.500, 1.500]
2020 spread intercept: 0.048 start 0.000 fence [-1.500, 1.500]
2020 spread line_level: 0.047 start 0.000 fence [-0.050, 0.050]
2020 spread qb_change_diff: -0.498 start -1.000 fence [-3.000, 1.000]
2020 spread qb_downgrade_diff: -0.429 start -0.800 fence [-2.500, 0.000]
2020 spread qb_epa_diff: 0.367 start 0.600 fence [-0.500, 1.500]
2020 spread eff_off_epa_diff: 0.213 start 0.300 fence [-0.500, 1.000]
2020 spread eff_def_epa_diff: -0.097 start -0.300 fence [-1.000, 0.500]
2020 spread strength_elo_diff: 0.076 start 0.100 fence [-0.300, 0.500]
2020 spread rest_diff: 0.015 start 0.050 fence [-0.200, 0.300]
2020 spread rest_home_bye: -0.373 start 0.300 fence [-0.500, 1.000]
2020 spread rest_away_bye: -0.604 start -0.300 fence [-1.000, 0.500]
2020 spread ats_resid_diff: -0.062 start -0.030 fence [-0.100, 0.050]
2020 spread inj_ol_diff: -0.045 start -0.300 fence [-1.000, 0.300]
2020 spread inj_skill_diff: -0.239 start -0.300 fence [-1.000, 0.300]
2020 spread inj_front_diff: 0.039 start -0.200 fence [-1.000, 0.300]
2020 spread inj_secondary_diff: -0.154 start -0.200 fence [-1.000, 0.300]
2020 spread ctx_neutral: -0.899 start 0.000 fence [-1.500, 1.500]
2021 total intercept: -0.261 start 0.000 fence [-1.500, 1.500]
2021 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2021 total qb_change_count: -0.635 start -0.800 fence [-3.000, 1.000]
2021 total qb_downgrade_sum: -0.180 start -0.600 fence [-2.000, 0.000]
2021 total qb_epa_sum: 0.312 start 0.500 fence [-0.500, 1.500]
2021 total qb_rookie_count: -0.380 start -0.500 fence [-2.000, 0.500]
2021 total off_epa_sum: 0.200 start 0.400 fence [-0.500, 1.500]
2021 total def_epa_sum: 0.374 start 0.400 fence [-0.500, 1.500]
2021 total pace_sum: 0.321 start 0.500 fence [-0.500, 1.500]
2021 total pass_rate_sum: 0.117 start 0.200 fence [-0.500, 1.000]
2021 total ou_resid_sum: -0.046 start -0.030 fence [-0.150, 0.050]
2021 total ctx_wind15: -1.447 start -1.500 fence [-4.000, 0.000]
2021 total ctx_cold32: -0.479 start -0.500 fence [-2.000, 0.500]
2021 total ctx_dome: 0.487 start 0.300 fence [-1.000, 1.500]
2021 total short_rest_count: -0.135 start -0.300 fence [-1.500, 0.500]
2021 total ctx_division: -0.671 start -0.300 fence [-1.500, 0.500]
2021 total inj_ol_sum: -0.225 start -0.200 fence [-1.000, 0.300]
2021 total inj_skill_sum: 0.115 start -0.300 fence [-1.000, 0.300]
2021 total inj_def_sum: 0.494 start 0.300 fence [-0.300, 1.000]
2021 total ctx_postseason: -0.365 start 0.000 fence [-2.000, 2.000]
2021 total early_season: 0.230 start 0.000 fence [-1.500, 1.500]
2021 spread intercept: -0.061 start 0.000 fence [-1.500, 1.500]
2021 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
2021 spread qb_change_diff: -0.455 start -1.000 fence [-3.000, 1.000]
2021 spread qb_downgrade_diff: -0.313 start -0.800 fence [-2.500, 0.000]
2021 spread qb_epa_diff: 0.348 start 0.600 fence [-0.500, 1.500]
2021 spread eff_off_epa_diff: 0.213 start 0.300 fence [-0.500, 1.000]
2021 spread eff_def_epa_diff: -0.106 start -0.300 fence [-1.000, 0.500]
2021 spread strength_elo_diff: 0.074 start 0.100 fence [-0.300, 0.500]
2021 spread rest_diff: 0.014 start 0.050 fence [-0.200, 0.300]
2021 spread rest_home_bye: -0.294 start 0.300 fence [-0.500, 1.000]
2021 spread rest_away_bye: -0.424 start -0.300 fence [-1.000, 0.500]
2021 spread ats_resid_diff: -0.062 start -0.030 fence [-0.100, 0.050]
2021 spread inj_ol_diff: -0.052 start -0.300 fence [-1.000, 0.300]
2021 spread inj_skill_diff: -0.333 start -0.300 fence [-1.000, 0.300]
2021 spread inj_front_diff: -0.039 start -0.200 fence [-1.000, 0.300]
2021 spread inj_secondary_diff: -0.123 start -0.200 fence [-1.000, 0.300]
2021 spread ctx_neutral: -0.819 start 0.000 fence [-1.500, 1.500]
2022 total intercept: -0.308 start 0.000 fence [-1.500, 1.500]
2022 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2022 total qb_change_count: -0.652 start -0.800 fence [-3.000, 1.000]
2022 total qb_downgrade_sum: -0.156 start -0.600 fence [-2.000, 0.000]
2022 total qb_epa_sum: 0.320 start 0.500 fence [-0.500, 1.500]
2022 total qb_rookie_count: -0.537 start -0.500 fence [-2.000, 0.500]
2022 total off_epa_sum: 0.188 start 0.400 fence [-0.500, 1.500]
2022 total def_epa_sum: 0.325 start 0.400 fence [-0.500, 1.500]
2022 total pace_sum: 0.322 start 0.500 fence [-0.500, 1.500]
2022 total pass_rate_sum: 0.109 start 0.200 fence [-0.500, 1.000]
2022 total ou_resid_sum: -0.050 start -0.030 fence [-0.150, 0.050]
2022 total ctx_wind15: -1.711 start -1.500 fence [-4.000, 0.000]
2022 total ctx_cold32: -0.300 start -0.500 fence [-2.000, 0.500]
2022 total ctx_dome: 0.505 start 0.300 fence [-1.000, 1.500]
2022 total short_rest_count: -0.160 start -0.300 fence [-1.500, 0.500]
2022 total ctx_division: -0.574 start -0.300 fence [-1.500, 0.500]
2022 total inj_ol_sum: -0.224 start -0.200 fence [-1.000, 0.300]
2022 total inj_skill_sum: 0.082 start -0.300 fence [-1.000, 0.300]
2022 total inj_def_sum: 0.491 start 0.300 fence [-0.300, 1.000]
2022 total ctx_postseason: -0.369 start 0.000 fence [-2.000, 2.000]
2022 total early_season: 0.222 start 0.000 fence [-1.500, 1.500]
2022 spread intercept: -0.071 start 0.000 fence [-1.500, 1.500]
2022 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
2022 spread qb_change_diff: -0.462 start -1.000 fence [-3.000, 1.000]
2022 spread qb_downgrade_diff: -0.268 start -0.800 fence [-2.500, 0.000]
2022 spread qb_epa_diff: 0.347 start 0.600 fence [-0.500, 1.500]
2022 spread eff_off_epa_diff: 0.197 start 0.300 fence [-0.500, 1.000]
2022 spread eff_def_epa_diff: -0.108 start -0.300 fence [-1.000, 0.500]
2022 spread strength_elo_diff: 0.073 start 0.100 fence [-0.300, 0.500]
2022 spread rest_diff: 0.008 start 0.050 fence [-0.200, 0.300]
2022 spread rest_home_bye: -0.271 start 0.300 fence [-0.500, 1.000]
2022 spread rest_away_bye: -0.287 start -0.300 fence [-1.000, 0.500]
2022 spread ats_resid_diff: -0.063 start -0.030 fence [-0.100, 0.050]
2022 spread inj_ol_diff: 0.002 start -0.300 fence [-1.000, 0.300]
2022 spread inj_skill_diff: -0.437 start -0.300 fence [-1.000, 0.300]
2022 spread inj_front_diff: -0.123 start -0.200 fence [-1.000, 0.300]
2022 spread inj_secondary_diff: -0.083 start -0.200 fence [-1.000, 0.300]
2022 spread ctx_neutral: -0.475 start 0.000 fence [-1.500, 1.500]
2023 total intercept: -0.272 start 0.000 fence [-1.500, 1.500]
2023 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2023 total qb_change_count: -0.709 start -0.800 fence [-3.000, 1.000]
2023 total qb_downgrade_sum: -0.108 start -0.600 fence [-2.000, 0.000]
2023 total qb_epa_sum: 0.303 start 0.500 fence [-0.500, 1.500]
2023 total qb_rookie_count: -0.591 start -0.500 fence [-2.000, 0.500]
2023 total off_epa_sum: 0.181 start 0.400 fence [-0.500, 1.500]
2023 total def_epa_sum: 0.328 start 0.400 fence [-0.500, 1.500]
2023 total pace_sum: 0.294 start 0.500 fence [-0.500, 1.500]
2023 total pass_rate_sum: 0.089 start 0.200 fence [-0.500, 1.000]
2023 total ou_resid_sum: -0.046 start -0.030 fence [-0.150, 0.050]
2023 total ctx_wind15: -1.669 start -1.500 fence [-4.000, 0.000]
2023 total ctx_cold32: -0.174 start -0.500 fence [-2.000, 0.500]
2023 total ctx_dome: 0.605 start 0.300 fence [-1.000, 1.500]
2023 total short_rest_count: -0.192 start -0.300 fence [-1.500, 0.500]
2023 total ctx_division: -0.595 start -0.300 fence [-1.500, 0.500]
2023 total inj_ol_sum: -0.221 start -0.200 fence [-1.000, 0.300]
2023 total inj_skill_sum: 0.037 start -0.300 fence [-1.000, 0.300]
2023 total inj_def_sum: 0.456 start 0.300 fence [-0.300, 1.000]
2023 total ctx_postseason: -0.195 start 0.000 fence [-2.000, 2.000]
2023 total early_season: 0.046 start 0.000 fence [-1.500, 1.500]
2023 spread intercept: -0.040 start 0.000 fence [-1.500, 1.500]
2023 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
2023 spread qb_change_diff: -0.420 start -1.000 fence [-3.000, 1.000]
2023 spread qb_downgrade_diff: -0.283 start -0.800 fence [-2.500, 0.000]
2023 spread qb_epa_diff: 0.325 start 0.600 fence [-0.500, 1.500]
2023 spread eff_off_epa_diff: 0.192 start 0.300 fence [-0.500, 1.000]
2023 spread eff_def_epa_diff: -0.062 start -0.300 fence [-1.000, 0.500]
2023 spread strength_elo_diff: 0.062 start 0.100 fence [-0.300, 0.500]
2023 spread rest_diff: 0.006 start 0.050 fence [-0.200, 0.300]
2023 spread rest_home_bye: -0.261 start 0.300 fence [-0.500, 1.000]
2023 spread rest_away_bye: -0.165 start -0.300 fence [-1.000, 0.500]
2023 spread ats_resid_diff: -0.056 start -0.030 fence [-0.100, 0.050]
2023 spread inj_ol_diff: -0.050 start -0.300 fence [-1.000, 0.300]
2023 spread inj_skill_diff: -0.427 start -0.300 fence [-1.000, 0.300]
2023 spread inj_front_diff: -0.035 start -0.200 fence [-1.000, 0.300]
2023 spread inj_secondary_diff: -0.264 start -0.200 fence [-1.000, 0.300]
2023 spread ctx_neutral: -0.813 start 0.000 fence [-1.500, 1.500]
2024 total intercept: -0.229 start 0.000 fence [-1.500, 1.500]
2024 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2024 total qb_change_count: -0.657 start -0.800 fence [-3.000, 1.000]
2024 total qb_downgrade_sum: -0.133 start -0.600 fence [-2.000, 0.000]
2024 total qb_epa_sum: 0.290 start 0.500 fence [-0.500, 1.500]
2024 total qb_rookie_count: -0.483 start -0.500 fence [-2.000, 0.500]
2024 total off_epa_sum: 0.159 start 0.400 fence [-0.500, 1.500]
2024 total def_epa_sum: 0.254 start 0.400 fence [-0.500, 1.500]
2024 total pace_sum: 0.279 start 0.500 fence [-0.500, 1.500]
2024 total pass_rate_sum: 0.062 start 0.200 fence [-0.500, 1.000]
2024 total ou_resid_sum: -0.037 start -0.030 fence [-0.150, 0.050]
2024 total ctx_wind15: -1.768 start -1.500 fence [-4.000, 0.000]
2024 total ctx_cold32: -0.093 start -0.500 fence [-2.000, 0.500]
2024 total ctx_dome: 0.643 start 0.300 fence [-1.000, 1.500]
2024 total short_rest_count: -0.038 start -0.300 fence [-1.500, 0.500]
2024 total ctx_division: -0.614 start -0.300 fence [-1.500, 0.500]
2024 total inj_ol_sum: -0.206 start -0.200 fence [-1.000, 0.300]
2024 total inj_skill_sum: 0.053 start -0.300 fence [-1.000, 0.300]
2024 total inj_def_sum: 0.450 start 0.300 fence [-0.300, 1.000]
2024 total ctx_postseason: -0.136 start 0.000 fence [-2.000, 2.000]
2024 total early_season: 0.082 start 0.000 fence [-1.500, 1.500]
2024 spread intercept: 0.045 start 0.000 fence [-1.500, 1.500]
2024 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
2024 spread qb_change_diff: -0.427 start -1.000 fence [-3.000, 1.000]
2024 spread qb_downgrade_diff: -0.246 start -0.800 fence [-2.500, 0.000]
2024 spread qb_epa_diff: 0.319 start 0.600 fence [-0.500, 1.500]
2024 spread eff_off_epa_diff: 0.165 start 0.300 fence [-0.500, 1.000]
2024 spread eff_def_epa_diff: -0.084 start -0.300 fence [-1.000, 0.500]
2024 spread strength_elo_diff: 0.056 start 0.100 fence [-0.300, 0.500]
2024 spread rest_diff: 0.022 start 0.050 fence [-0.200, 0.300]
2024 spread rest_home_bye: -0.206 start 0.300 fence [-0.500, 1.000]
2024 spread rest_away_bye: -0.256 start -0.300 fence [-1.000, 0.500]
2024 spread ats_resid_diff: -0.057 start -0.030 fence [-0.100, 0.050]
2024 spread inj_ol_diff: 0.035 start -0.300 fence [-1.000, 0.300]
2024 spread inj_skill_diff: -0.458 start -0.300 fence [-1.000, 0.300]
2024 spread inj_front_diff: -0.062 start -0.200 fence [-1.000, 0.300]
2024 spread inj_secondary_diff: -0.238 start -0.200 fence [-1.000, 0.300]
2024 spread ctx_neutral: -0.745 start 0.000 fence [-1.500, 1.500]
2025 total intercept: -0.245 start 0.000 fence [-1.500, 1.500]
2025 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2025 total qb_change_count: -0.615 start -0.800 fence [-3.000, 1.000]
2025 total qb_downgrade_sum: -0.230 start -0.600 fence [-2.000, 0.000]
2025 total qb_epa_sum: 0.282 start 0.500 fence [-0.500, 1.500]
2025 total qb_rookie_count: -0.448 start -0.500 fence [-2.000, 0.500]
2025 total off_epa_sum: 0.163 start 0.400 fence [-0.500, 1.500]
2025 total def_epa_sum: 0.242 start 0.400 fence [-0.500, 1.500]
2025 total pace_sum: 0.246 start 0.500 fence [-0.500, 1.500]
2025 total pass_rate_sum: 0.074 start 0.200 fence [-0.500, 1.000]
2025 total ou_resid_sum: -0.036 start -0.030 fence [-0.150, 0.050]
2025 total ctx_wind15: -1.718 start -1.500 fence [-4.000, 0.000]
2025 total ctx_cold32: -0.127 start -0.500 fence [-2.000, 0.500]
2025 total ctx_dome: 0.610 start 0.300 fence [-1.000, 1.500]
2025 total short_rest_count: -0.125 start -0.300 fence [-1.500, 0.500]
2025 total ctx_division: -0.481 start -0.300 fence [-1.500, 0.500]
2025 total inj_ol_sum: -0.211 start -0.200 fence [-1.000, 0.300]
2025 total inj_skill_sum: 0.157 start -0.300 fence [-1.000, 0.300]
2025 total inj_def_sum: 0.533 start 0.300 fence [-0.300, 1.000]
2025 total ctx_postseason: -0.040 start 0.000 fence [-2.000, 2.000]
2025 total early_season: -0.038 start 0.000 fence [-1.500, 1.500]
2025 spread intercept: 0.070 start 0.000 fence [-1.500, 1.500]
2025 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
2025 spread qb_change_diff: -0.475 start -1.000 fence [-3.000, 1.000]
2025 spread qb_downgrade_diff: -0.271 start -0.800 fence [-2.500, 0.000]
2025 spread qb_epa_diff: 0.304 start 0.600 fence [-0.500, 1.500]
2025 spread eff_off_epa_diff: 0.187 start 0.300 fence [-0.500, 1.000]
2025 spread eff_def_epa_diff: -0.060 start -0.300 fence [-1.000, 0.500]
2025 spread strength_elo_diff: 0.064 start 0.100 fence [-0.300, 0.500]
2025 spread rest_diff: 0.016 start 0.050 fence [-0.200, 0.300]
2025 spread rest_home_bye: -0.262 start 0.300 fence [-0.500, 1.000]
2025 spread rest_away_bye: -0.208 start -0.300 fence [-1.000, 0.500]
2025 spread ats_resid_diff: -0.053 start -0.030 fence [-0.100, 0.050]
2025 spread inj_ol_diff: -0.026 start -0.300 fence [-1.000, 0.300]
2025 spread inj_skill_diff: -0.525 start -0.300 fence [-1.000, 0.300]
2025 spread inj_front_diff: -0.165 start -0.200 fence [-1.000, 0.300]
2025 spread inj_secondary_diff: -0.322 start -0.200 fence [-1.000, 0.300]
2025 spread ctx_neutral: 0.035 start 0.000 fence [-1.500, 1.500]
2026 total intercept: -0.291 start 0.000 fence [-1.500, 1.500]
2026 total line_level: -0.080 start 0.000 fence [-0.080, 0.080] *
2026 total qb_change_count: -0.593 start -0.800 fence [-3.000, 1.000]
2026 total qb_downgrade_sum: -0.152 start -0.600 fence [-2.000, 0.000]
2026 total qb_epa_sum: 0.274 start 0.500 fence [-0.500, 1.500]
2026 total qb_rookie_count: -0.399 start -0.500 fence [-2.000, 0.500]
2026 total off_epa_sum: 0.176 start 0.400 fence [-0.500, 1.500]
2026 total def_epa_sum: 0.241 start 0.400 fence [-0.500, 1.500]
2026 total pace_sum: 0.245 start 0.500 fence [-0.500, 1.500]
2026 total pass_rate_sum: 0.081 start 0.200 fence [-0.500, 1.000]
2026 total ou_resid_sum: -0.035 start -0.030 fence [-0.150, 0.050]
2026 total ctx_wind15: -1.725 start -1.500 fence [-4.000, 0.000]
2026 total ctx_cold32: -0.130 start -0.500 fence [-2.000, 0.500]
2026 total ctx_dome: 0.612 start 0.300 fence [-1.000, 1.500]
2026 total short_rest_count: -0.116 start -0.300 fence [-1.500, 0.500]
2026 total ctx_division: -0.560 start -0.300 fence [-1.500, 0.500]
2026 total inj_ol_sum: -0.201 start -0.200 fence [-1.000, 0.300]
2026 total inj_skill_sum: 0.289 start -0.300 fence [-1.000, 0.300]
2026 total inj_def_sum: 0.587 start 0.300 fence [-0.300, 1.000]
2026 total ctx_postseason: 0.043 start 0.000 fence [-2.000, 2.000]
2026 total early_season: -0.041 start 0.000 fence [-1.500, 1.500]
2026 spread intercept: 0.109 start 0.000 fence [-1.500, 1.500]
2026 spread line_level: 0.050 start 0.000 fence [-0.050, 0.050] *
2026 spread qb_change_diff: -0.398 start -1.000 fence [-3.000, 1.000]
2026 spread qb_downgrade_diff: -0.296 start -0.800 fence [-2.500, 0.000]
2026 spread qb_epa_diff: 0.301 start 0.600 fence [-0.500, 1.500]
2026 spread eff_off_epa_diff: 0.187 start 0.300 fence [-0.500, 1.000]
2026 spread eff_def_epa_diff: -0.120 start -0.300 fence [-1.000, 0.500]
2026 spread strength_elo_diff: 0.060 start 0.100 fence [-0.300, 0.500]
2026 spread rest_diff: 0.021 start 0.050 fence [-0.200, 0.300]
2026 spread rest_home_bye: -0.249 start 0.300 fence [-0.500, 1.000]
2026 spread rest_away_bye: -0.297 start -0.300 fence [-1.000, 0.500]
2026 spread ats_resid_diff: -0.056 start -0.030 fence [-0.100, 0.050]
2026 spread inj_ol_diff: -0.055 start -0.300 fence [-1.000, 0.300]
2026 spread inj_skill_diff: -0.520 start -0.300 fence [-1.000, 0.300]
2026 spread inj_front_diff: -0.172 start -0.200 fence [-1.000, 0.300]
2026 spread inj_secondary_diff: -0.302 start -0.200 fence [-1.000, 0.300]
2026 spread ctx_neutral: -0.073 start 0.000 fence [-1.500, 1.500]

VERDICT total: v6.2 remains champion; challenger not better
VERDICT spread: spread challenger does not go live
```
