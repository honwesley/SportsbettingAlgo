# CFB v6.3 robustness (exploration only)

Settings from the main run: lambda 10000, MLP decay 0.01. Test seasons 2017-2025. Bootstrap 1,000 week blocks. "+" = 95% interval above 0, "-" = below 0.

```text
==== spread ====
ridge per-season closing slope: 2017 -0.344, 2018 2.812, 2019 1.461, 2020 1.655, 2021 -0.197, 2022 1.131, 2023 0.308, 2024 1.694, 2025 0.426 -> 7/9 positive (sign-test p 0.090)
ridge per-season move slope: 2021 0.098, 2022 0.315, 2023 0.054, 2024 0.173, 2025 0.267 -> 5/5 positive (sign-test p 0.031)
  ridge first half 2017-2021: closing slope 0.820 (0.106 to 1.633) +, move slope 0.098 (-0.114 to 0.389)
  ridge second half 2022-2025: closing slope 1.020 (0.106 to 1.874) +, move slope 0.210 (0.079 to 0.333) +
  ridge without 2020: closing slope 0.886 (0.247 to 1.529) +, move slope 0.183 (0.066 to 0.299) +
  ridge permutation (500 shuffles within season): closing slope p 0.004, move slope p 0.002
  ridge threshold sweep at close: thr 0.5: 3548 bets ROI -2.1% | thr 1: 997 bets ROI 2.2% | thr 1.5: 221 bets ROI 7.6% | thr 2: 47 bets ROI -2.5% | thr 3: 7 bets ROI 9.1% | thr 4: 0 bets ROI n/a
  ridge threshold sweep at open: thr 0.5: 1880 bets ROI -3.0% CLV 0.184 | thr 1: 504 bets ROI 5.0% CLV 0.348 | thr 1.5: 108 bets ROI 18.5% CLV 0.269 | thr 2: 23 bets ROI -8.7% CLV -0.435 | thr 3: 5 bets ROI -23.6% CLV -0.100 | thr 4: 0 bets ROI n/a CLV n/a
  ridge quintiles (mean correction -> mean result minus close): -1.115->-0.905, -0.620->0.522, -0.335->-0.446, -0.035->0.325, 0.542->0.627
mlp per-season closing slope: 2017 -0.286, 2018 2.615, 2019 0.953, 2020 1.612, 2021 -0.116, 2022 0.956, 2023 0.293, 2024 1.637, 2025 0.280 -> 7/9 positive (sign-test p 0.090)
mlp per-season move slope: 2021 0.009, 2022 0.300, 2023 0.077, 2024 0.171, 2025 0.187 -> 5/5 positive (sign-test p 0.031)
  mlp first half 2017-2021: closing slope 0.433 (0.011 to 0.962) +, move slope 0.009 (-0.135 to 0.112)
  mlp second half 2022-2025: closing slope 0.858 (0.010 to 1.660) +, move slope 0.189 (0.066 to 0.304) +
  mlp without 2020: closing slope 0.520 (0.101 to 0.989) +, move slope 0.089 (-0.003 to 0.186)
  mlp threshold sweep at close: thr 0.5: 4035 bets ROI -2.4% | thr 1: 1602 bets ROI -0.2% | thr 1.5: 564 bets ROI -0.2% | thr 2: 193 bets ROI -5.9% | thr 3: 60 bets ROI -13.8% | thr 4: 18 bets ROI -25.8%
  mlp threshold sweep at open: thr 0.5: 2207 bets ROI -4.0% CLV 0.141 | thr 1: 906 bets ROI 2.0% CLV 0.295 | thr 1.5: 332 bets ROI -0.1% CLV 0.119 | thr 2: 139 bets ROI -8.6% CLV -0.203 | thr 3: 54 bets ROI -15.0% CLV -0.472 | thr 4: 17 bets ROI -32.6% CLV -0.838
  mlp quintiles (mean correction -> mean result minus close): -1.396->-0.667, -0.694->0.097, -0.341->-0.386, 0.019->0.492, 0.758->0.587
  ridge at-open correction vs result minus OPEN line: 0.747 (-0.062 to 1.557)
  ridge at-open correction vs result minus CLOSE line: 0.564 (-0.217 to 1.340)
  subset |spread| <= 7 (n=3112): ridge closing slope 0.506 (-0.400 to 1.481), move slope 0.180 (0.038 to 0.351) +
  subset |spread| > 7 (n=4599): ridge closing slope 1.275 (0.543 to 1.992) +, move slope 0.171 (0.018 to 0.332) +
  subset conference games (n=4758): ridge closing slope 1.026 (0.200 to 1.816) +, move slope 0.277 (0.129 to 0.420) +
  subset non-conference (n=2953): ridge closing slope 0.947 (-0.009 to 1.801), move slope -0.072 (-0.281 to 0.110)
  subset weeks 1-4 (n=2824): ridge closing slope 1.227 (0.399 to 2.120) +, move slope 0.028 (-0.174 to 0.230)
  subset week 5+ (n=4887): ridge closing slope 0.849 (0.008 to 1.619) +, move slope 0.215 (0.072 to 0.357) +
  subset postseason (n=359): ridge closing slope 1.816 (-1.640 to 5.719), move slope -0.126 (-0.442 to 0.487)
==== total ====
ridge per-season closing slope: 2017 1.636, 2018 -0.666, 2019 -1.016, 2020 0.243, 2021 4.022, 2022 1.459, 2023 2.185, 2024 1.823, 2025 4.788 -> 7/9 positive (sign-test p 0.090)
ridge per-season move slope: 2021 0.005, 2022 0.208, 2023 -0.116, 2024 0.348, 2025 1.033 -> 4/5 positive (sign-test p 0.188)
  ridge first half 2017-2021: closing slope 0.351 (-1.104 to 1.865), move slope 0.005 (-1.001 to 0.562)
  ridge second half 2022-2025: closing slope 2.173 (1.052 to 3.358) +, move slope 0.432 (0.200 to 0.732) +
  ridge without 2020: closing slope 1.297 (0.310 to 2.379) +, move slope 0.360 (0.113 to 0.620) +
  ridge permutation (500 shuffles within season): closing slope p 0.004, move slope p 0.002
  ridge threshold sweep at close: thr 0.625: 579 bets ROI 1.1% | thr 1.25: 58 bets ROI -6.1% | thr 1.875: 30 bets ROI 1.8% | thr 2.5: 27 bets ROI -1.0% | thr 3.75: 7 bets ROI -45.5% | thr 5: 5 bets ROI -23.6%
  ridge threshold sweep at open: thr 0.625: 332 bets ROI 0.4% CLV 0.086 | thr 1.25: 16 bets ROI 7.4% CLV 0.578 | thr 1.875: 15 bets ROI 1.8% CLV 0.283 | thr 2.5: 15 bets ROI 1.8% CLV 0.283 | thr 3.75: 0 bets ROI n/a CLV n/a | thr 5: 0 bets ROI n/a CLV n/a
  ridge quintiles (mean correction -> mean result minus close): -0.186->-0.279, 0.140->-0.009, 0.252->0.053, 0.359->0.954, 0.629->1.291
mlp per-season closing slope: 2017 0.250, 2018 -0.626, 2019 -0.915, 2020 -0.054, 2021 4.070, 2022 0.814, 2023 2.101, 2024 0.629, 2025 4.546 -> 6/9 positive (sign-test p 0.254)
mlp per-season move slope: 2021 0.012, 2022 0.118, 2023 -0.110, 2024 0.213, 2025 0.947 -> 4/5 positive (sign-test p 0.188)
  mlp first half 2017-2021: closing slope 0.237 (-0.635 to 1.323), move slope 0.012 (-0.954 to 0.556)
  mlp second half 2022-2025: closing slope 1.112 (0.437 to 1.877) +, move slope 0.250 (0.116 to 0.411) +
  mlp without 2020: closing slope 0.732 (0.140 to 1.420) +, move slope 0.219 (0.074 to 0.372) +
  mlp threshold sweep at close: thr 0.625: 1604 bets ROI -1.6% | thr 1.25: 380 bets ROI -1.7% | thr 1.875: 79 bets ROI -3.3% | thr 2.5: 30 bets ROI 1.8% | thr 3.75: 16 bets ROI -4.5% | thr 5: 10 bets ROI -4.5%
  mlp threshold sweep at open: thr 0.625: 909 bets ROI -3.9% CLV -0.064 | thr 1.25: 135 bets ROI 0.4% CLV 0.007 | thr 1.875: 27 bets ROI 6.1% CLV 0.657 | thr 2.5: 15 bets ROI 1.8% CLV 0.283 | thr 3.75: 7 bets ROI 9.1% CLV 0.964 | thr 5: 2 bets ROI -4.5% CLV 0.250
  mlp quintiles (mean correction -> mean result minus close): -0.477->0.207, 0.120->-0.661, 0.265->0.236, 0.440->1.198, 0.922->1.030
  ridge at-open correction vs result minus OPEN line: 3.045 (1.857 to 4.347) +
  ridge at-open correction vs result minus CLOSE line: 2.683 (1.584 to 3.911) +
  subset total below 54.679 (n=3981): ridge closing slope 1.124 (-0.095 to 2.454), move slope 0.872 (0.543 to 1.296) +
  subset total at/above 54.679 (n=3623): ridge closing slope 0.924 (-0.474 to 2.300), move slope 0.809 (0.453 to 1.376) +
  subset conference games (n=4758): ridge closing slope 2.542 (1.249 to 3.921) +, move slope 0.259 (-0.054 to 0.593)
  subset non-conference (n=2846): ridge closing slope 0.378 (-0.944 to 1.620), move slope 0.462 (0.148 to 0.819) +
  subset weeks 1-4 (n=2733): ridge closing slope 0.484 (-0.670 to 1.661), move slope 0.614 (0.254 to 1.047) +
  subset week 5+ (n=4871): ridge closing slope 2.281 (0.852 to 3.773) +, move slope 0.217 (-0.106 to 0.545)
  subset postseason (n=359): ridge closing slope -1.725 (-7.035 to 2.982), move slope 0.645 (-0.248 to 4.050)
==== ridge-only sensitivity ====
lambda 10: spread closing 0.441 (0.169 to 0.686) +, move 0.028 (-0.036 to 0.086) | total closing 0.523 (0.060 to 0.985) +, move 0.138 (0.006 to 0.256) +
lambda 100: spread closing 0.464 (0.196 to 0.715) +, move 0.030 (-0.034 to 0.090) | total closing 0.537 (0.060 to 1.011) +, move 0.141 (0.007 to 0.261) +
lambda 1000: spread closing 0.550 (0.230 to 0.851) +, move 0.051 (-0.021 to 0.120) | total closing 0.659 (0.093 to 1.195) +, move 0.161 (0.009 to 0.299) +
lambda 3000: spread closing 0.666 (0.276 to 1.040) +, move 0.087 (0.003 to 0.173) + | total closing 0.837 (0.138 to 1.455) +, move 0.187 (0.014 to 0.359) +
lambda 10000: spread closing 0.949 (0.344 to 1.528) +, move 0.183 (0.061 to 0.305) + | total closing 1.217 (0.211 to 2.266) +, move 0.315 (0.043 to 0.588) +
lambda 30000: spread closing 1.527 (0.494 to 2.513) +, move 0.410 (0.206 to 0.616) + | total closing 1.978 (0.083 to 3.873) +, move 0.662 (0.179 to 1.156) +
lambda 100000: spread closing 2.926 (0.840 to 4.996) +, move 1.074 (0.584 to 1.520) + | total closing 1.013 (-2.519 to 4.433), move 1.396 (0.486 to 2.345) +
rolling 4-season window, lambda 10000: spread closing 1.064 (0.271 to 1.872) +, move 0.178 (-0.056 to 0.418) | total closing 1.219 (0.215 to 2.275) +, move 0.066 (-0.192 to 0.299)
only efficiency (+ intercept, line_level): spread closing 1.274 (0.527 to 2.049) +, move 0.309 (0.176 to 0.453) + | total closing 1.042 (-0.854 to 3.838), move 0.326 (-0.056 to 0.724)
only strength (+ intercept, line_level): spread closing 0.256 (-1.661 to 2.230), move 0.969 (0.487 to 1.474) + | total closing 2.931 (-0.316 to 6.278), move 0.383 (-0.084 to 0.824)
only rest (+ intercept, line_level): spread closing 1.026 (0.152 to 1.940) +, move 0.237 (-0.080 to 0.518) | total closing 1.772 (0.679 to 2.978) +, move 0.175 (-0.054 to 0.390)
only talent (+ intercept, line_level): spread closing 0.243 (-1.727 to 2.429), move 0.373 (-0.235 to 0.975) | total closing 1.899 (-0.448 to 4.827), move 0.791 (0.238 to 1.341) +
only context (+ intercept, line_level): spread closing 0.303 (-0.855 to 1.640), move 0.171 (-0.230 to 0.668) | total closing 1.646 (-0.186 to 3.500), move 0.151 (-0.276 to 0.597)
==== per-market lambda tuning (tune seasons 2015, 2016, ridge only) ====
spread: tuning MSE 10 265.7093, 100 265.0478, 1000 263.8426, 3000 263.4980, 10000 263.3871, 30000 263.4058, 100000 263.4630 -> lambda 10000
  test closing slope 0.949 (0.373 to 1.517) +, move slope 0.183 (0.066 to 0.299) +; bets at threshold 2: close 47 (24-23 vs the line), open 23 mean CLV -0.435
total: tuning MSE 10 288.1991, 100 288.0515, 1000 287.7046, 3000 287.7656, 10000 287.9466, 30000 288.0523, 100000 288.0996 -> lambda 1000
  test closing slope 0.659 (0.156 to 1.180) +, move slope 0.161 (0.010 to 0.305) +; bets at threshold 2.5: close 128 (70-57 vs the line), open 15 mean CLV 0.283
```

