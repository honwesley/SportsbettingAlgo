# NHL v6.3 robustness (exploration only)

Settings from the main run: lambda 100000, MLP decay 0.01. Test seasons 2015-2020. Bootstrap 1,000 week blocks. "+" = 95% interval above 0, "-" = below 0.

```text
==== ml ====
ridge per-season closing slope: 2015 7.647, 2016 -13.787, 2017 20.123, 2018 -0.003, 2019 -5.081, 2020 23.957 -> 3/6 positive (sign-test p 0.656)
ridge per-season move slope: 2015 500.747, 2016 519.468, 2017 53.977, 2018 140.829, 2019 262.884, 2020 233.995 -> 6/6 positive (sign-test p 0.016)
  ridge first half 2015-2017: closing slope -3.326 (-11.248 to 5.203), move slope 9.162 (-56.383 to 75.006)
  ridge second half 2018-2020: closing slope -2.394 (-9.831 to 4.744), move slope 98.365 (50.679 to 146.722) +
  ridge without 2020: closing slope -1.684 (-7.735 to 4.489), move slope 33.758 (-19.688 to 84.637)
  ridge permutation (500 shuffles within season): closing slope p 0.265, move slope p 0.002
  ridge threshold sweep at close: thr 0.007: 0 bets ROI n/a | thr 0.015: 0 bets ROI n/a | thr 0.022: 0 bets ROI n/a | thr 0.03: 0 bets ROI n/a | thr 0.045: 0 bets ROI n/a | thr 0.06: 0 bets ROI n/a
  ridge threshold sweep at open: thr 0.007: 0 bets ROI n/a CLV n/a | thr 0.015: 0 bets ROI n/a CLV n/a | thr 0.022: 0 bets ROI n/a CLV n/a | thr 0.03: 0 bets ROI n/a CLV n/a | thr 0.045: 0 bets ROI n/a CLV n/a | thr 0.06: 0 bets ROI n/a CLV n/a
  ridge quintiles (mean correction -> mean result minus close): -0.003->0.008, -0.001->-0.012, 0.000->-0.001, 0.002->-0.006, 0.003->-0.010
mlp per-season closing slope: 2015 1.400, 2016 -2.917, 2017 12.113, 2018 0.479, 2019 2.018, 2020 16.423 -> 5/6 positive (sign-test p 0.109)
mlp per-season move slope: 2015 59.981, 2016 101.348, 2017 50.838, 2018 41.858, 2019 203.100, 2020 170.596 -> 6/6 positive (sign-test p 0.016)
  mlp first half 2015-2017: closing slope 0.038 (-1.837 to 1.927), move slope 39.254 (27.765 to 51.986) +
  mlp second half 2018-2020: closing slope -0.668 (-2.502 to 1.029), move slope 16.351 (6.684 to 26.329) +
  mlp without 2020: closing slope 0.249 (-1.147 to 1.784), move slope 28.124 (18.096 to 38.282) +
  mlp threshold sweep at close: thr 0.007: 4717 bets ROI -2.5% | thr 0.015: 1074 bets ROI -5.4% | thr 0.022: 12 bets ROI -39.8% | thr 0.03: 0 bets ROI n/a | thr 0.045: 0 bets ROI n/a | thr 0.06: 0 bets ROI n/a
  mlp threshold sweep at open: thr 0.007: 4688 bets ROI -2.6% CLV 0.175 | thr 0.015: 1066 bets ROI -6.3% CLV 0.247 | thr 0.022: 10 bets ROI -51.4% CLV 3.630 | thr 0.03: 0 bets ROI n/a CLV n/a | thr 0.045: 0 bets ROI n/a CLV n/a | thr 0.06: 0 bets ROI n/a CLV n/a
  mlp quintiles (mean correction -> mean result minus close): -0.016->0.001, -0.010->0.002, -0.005->-0.010, 0.004->-0.029, 0.010->0.015
  ridge at-open correction vs result minus OPEN line: -1.449 (-6.768 to 3.548)
  ridge at-open correction vs result minus CLOSE line: -1.747 (-6.963 to 3.190)
  subset close favourite <= 60% (n=4893): ridge closing slope 0.849 (-5.928 to 7.210), move slope -97.284 (-148.626 to -47.745) -
  subset close favourite > 60% (n=2615): ridge closing slope -5.869 (-13.738 to 1.771), move slope 133.584 (74.546 to 189.588) +
  subset either team on a back-to-back (n=1957): ridge closing slope 4.629 (-3.544 to 12.542), move slope 163.322 (81.003 to 236.998) +
  subset no back-to-back (n=5551): ridge closing slope -5.785 (-13.377 to 1.699), move slope -72.975 (-129.100 to -19.733) -
==== total ====
ridge per-season closing slope: 2015 20.082, 2016 30.808, 2017 24.754, 2018 -4.543, 2019 27.062, 2020 21.167 -> 5/6 positive (sign-test p 0.109)
ridge per-season move slope: 2015 14.731, 2016 18.078, 2017 9.585, 2018 3.121, 2019 21.161, 2020 7.359 -> 6/6 positive (sign-test p 0.016)
  ridge first half 2015-2017: closing slope 5.679 (-2.563 to 13.349), move slope 2.330 (1.471 to 3.303) +
  ridge second half 2018-2020: closing slope 3.159 (-2.377 to 8.518), move slope 3.959 (1.452 to 7.613) +
  ridge without 2020: closing slope 1.334 (-3.909 to 6.800), move slope 3.909 (1.702 to 7.200) +
  ridge permutation (500 shuffles within season): closing slope p 0.002, move slope p 0.002
  ridge threshold sweep at close: thr 0.075: 7508 bets ROI -4.9% | thr 0.15: 3360 bets ROI -4.7% | thr 0.225: 0 bets ROI n/a | thr 0.3: 0 bets ROI n/a | thr 0.45: 0 bets ROI n/a | thr 0.6: 0 bets ROI n/a
  ridge threshold sweep at open: thr 0.075: 7507 bets ROI -4.9% CLV 0.003 | thr 0.15: 3359 bets ROI -3.7% CLV 0.035 | thr 0.225: 0 bets ROI n/a CLV n/a | thr 0.3: 0 bets ROI n/a CLV n/a | thr 0.45: 0 bets ROI n/a CLV n/a | thr 0.6: 0 bets ROI n/a CLV n/a
  ridge quintiles (mean correction -> mean result minus close): 0.131->0.054, 0.139->0.164, 0.148->0.146, 0.154->0.295, 0.163->0.142
mlp per-season closing slope: 2015 1.142, 2016 1.475, 2017 1.148, 2018 0.186, 2019 3.668, 2020 1.933 -> 6/6 positive (sign-test p 0.016)
mlp per-season move slope: 2015 1.216, 2016 1.678, 2017 1.065, 2018 1.034, 2019 2.371, 2020 1.120 -> 6/6 positive (sign-test p 0.016)
  mlp first half 2015-2017: closing slope 0.705 (-0.499 to 1.901), move slope 0.990 (0.817 to 1.202) +
  mlp second half 2018-2020: closing slope 2.051 (0.814 to 3.344) +, move slope 1.514 (0.892 to 2.297) +
  mlp without 2020: closing slope 1.637 (0.665 to 2.599) +, move slope 1.030 (0.694 to 1.514) +
  mlp threshold sweep at close: thr 0.075: 5094 bets ROI -5.8% | thr 0.15: 1748 bets ROI -1.1% | thr 0.225: 106 bets ROI 11.0% | thr 0.3: 0 bets ROI n/a | thr 0.45: 0 bets ROI n/a | thr 0.6: 0 bets ROI n/a
  mlp threshold sweep at open: thr 0.075: 5105 bets ROI -4.1% CLV 0.038 | thr 0.15: 1806 bets ROI 0.4% CLV 0.072 | thr 0.225: 111 bets ROI 14.9% CLV 0.207 | thr 0.3: 1 bets ROI 90.9% CLV 3.500 | thr 0.45: 1 bets ROI 90.9% CLV 3.500 | thr 0.6: 0 bets ROI n/a CLV n/a
  mlp quintiles (mean correction -> mean result minus close): 0.010->-0.021, 0.069->0.107, 0.111->0.219, 0.140->0.199, 0.184->0.297
  ridge at-open correction vs result minus OPEN line: 6.020 (1.087 to 11.866) +
  ridge at-open correction vs result minus CLOSE line: 2.592 (-2.163 to 7.654)
  subset total below 5.616 (n=5000): ridge closing slope 0.061 (-5.259 to 5.717), move slope 3.403 (1.152 to 6.294) +
  subset total at/above 5.616 (n=2508): ridge closing slope 5.413 (-1.758 to 12.119), move slope 3.899 (2.493 to 5.582) +
  subset either team on a back-to-back (n=1957): ridge closing slope 6.289 (-3.536 to 15.594), move slope 3.034 (1.241 to 5.705) +
  subset no back-to-back (n=5551): ridge closing slope 1.782 (-3.100 to 7.395), move slope 3.607 (1.734 to 6.138) +
==== ridge-only sensitivity ====
lambda 10: ml closing 0.606 (-0.088 to 1.313), move 21.850 (17.239 to 27.314) + | total closing 1.201 (0.621 to 1.688) +, move 0.837 (0.539 to 1.189) +
lambda 100: ml closing 0.611 (-0.105 to 1.344), move 22.170 (17.584 to 27.590) + | total closing 1.225 (0.637 to 1.722) +, move 0.852 (0.546 to 1.213) +
lambda 1000: ml closing 0.639 (-0.240 to 1.532), move 25.153 (19.549 to 31.314) + | total closing 1.454 (0.776 to 2.052) +, move 0.992 (0.620 to 1.433) +
lambda 3000: ml closing 0.641 (-0.456 to 1.840), move 30.788 (22.858 to 38.507) + | total closing 1.899 (0.987 to 2.695) +, move 1.260 (0.767 to 1.854) +
lambda 10000: ml closing 0.542 (-1.122 to 2.436), move 43.081 (29.488 to 57.010) + | total closing 3.185 (1.694 to 4.580) +, move 2.026 (1.170 to 3.057) +
lambda 30000: ml closing 0.043 (-2.840 to 3.189), move 54.326 (30.730 to 79.167) + | total closing 5.435 (2.752 to 8.134) +, move 3.600 (1.955 to 5.721) +
lambda 100000: ml closing -1.788 (-6.385 to 3.329), move 29.827 (-7.236 to 72.932) | total closing 3.202 (-1.358 to 8.107), move 3.428 (1.741 to 5.847) +
rolling 4-season window, lambda 100000: ml closing -1.250 (-5.176 to 3.075), move -50.143 (-76.477 to -20.555) - | total closing 0.477 (-1.706 to 2.801), move 0.625 (0.251 to 1.135) +
only strength (+ intercept, line_level): ml closing -2.944 (-8.301 to 2.667), move -49.187 (-94.657 to -2.294) - | total closing 3.445 (-0.972 to 8.167), move 3.599 (1.858 to 6.034) +
only rest (+ intercept, line_level): ml closing -2.415 (-7.866 to 3.263), move 16.996 (-24.976 to 66.062) | total closing 3.467 (-1.115 to 8.384), move 3.395 (1.731 to 5.786) +
only scoring (+ intercept, line_level): ml closing -3.894 (-9.676 to 2.144), move -76.262 (-126.522 to -21.202) - | total closing 3.169 (-1.320 to 7.946), move 3.633 (1.870 to 6.083) +
==== per-market lambda tuning (tune seasons 2013, 2014, ridge only) ====
ml: tuning MSE 10 0.2402, 100 0.2400, 1000 0.2395, 3000 0.2392, 10000 0.2390, 30000 0.2390, 100000 0.2390 -> lambda 100000
  test closing slope -1.788 (-7.053 to 3.240), move slope 29.827 (-9.543 to 72.997); bets at threshold 0.03: close 0 (0-0 vs the line), open 0 mean CLV n/a
total: tuning MSE 10 4.6655, 100 4.6656, 1000 4.6658, 3000 4.6659, 10000 4.6660, 30000 4.6661, 100000 4.6661 -> lambda 10
  test closing slope 1.201 (0.626 to 1.716) +, move slope 0.837 (0.541 to 1.167) +; bets at threshold 0.3: close 39 (21-9 vs the line), open 63 mean CLV 0.857
```

