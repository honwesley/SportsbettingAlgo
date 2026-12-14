# MLB v6.3 robustness (exploration only)

Settings from the main run: lambda 10000, MLP decay 0.01. Test seasons 2015-2020. Bootstrap 1,000 week blocks. "+" = 95% interval above 0, "-" = below 0.

```text
==== ml ====
ridge per-season closing slope: 2015 2.092, 2016 0.347, 2017 -0.961, 2018 0.370, 2019 -2.124, 2020 -1.558 -> 3/6 positive (sign-test p 0.656)
ridge per-season move slope: 2015 14.761, 2016 -6.621, 2017 -5.611, 2018 -4.744, 2019 -35.609, 2020 -10.154 -> 1/6 positive (sign-test p 0.984)
  ridge first half 2015-2017: closing slope 0.420 (-1.392 to 2.297), move slope 3.575 (-6.867 to 13.169)
  ridge second half 2018-2020: closing slope -1.160 (-3.432 to 1.077), move slope -18.196 (-28.480 to -7.822) -
  ridge without 2020: closing slope -0.225 (-1.874 to 1.233), move slope -4.902 (-12.922 to 2.752)
  ridge permutation (500 shuffles within season): closing slope p 0.623, move slope p 0.988
  ridge threshold sweep at close: thr 0.007: 4820 bets ROI -3.0% | thr 0.015: 3571 bets ROI -2.4% | thr 0.022: 1212 bets ROI -6.8% | thr 0.03: 155 bets ROI 1.4% | thr 0.045: 0 bets ROI n/a | thr 0.06: 0 bets ROI n/a
  ridge threshold sweep at open: thr 0.007: 5392 bets ROI -3.6% CLV -0.215 | thr 0.015: 3950 bets ROI -3.7% CLV -0.303 | thr 0.022: 1200 bets ROI -10.0% CLV -0.256 | thr 0.03: 146 bets ROI 2.1% CLV -0.336 | thr 0.045: 1 bets ROI -100.0% CLV n/a | thr 0.06: 0 bets ROI n/a CLV n/a
  ridge quintiles (mean correction -> mean result minus close): -0.002->0.012, 0.013->0.005, 0.017->0.025, 0.021->0.039, 0.026->-0.012
mlp per-season closing slope: 2015 0.947, 2016 0.204, 2017 -0.813, 2018 0.174, 2019 -2.109, 2020 -1.552 -> 3/6 positive (sign-test p 0.656)
mlp per-season move slope: 2015 7.445, 2016 -4.549, 2017 -6.488, 2018 -4.232, 2019 -37.306, 2020 -10.123 -> 1/6 positive (sign-test p 0.984)
  mlp first half 2015-2017: closing slope 0.406 (-0.838 to 1.653), move slope 7.655 (1.221 to 13.880) +
  mlp second half 2018-2020: closing slope -1.393 (-2.864 to 0.022), move slope -6.041 (-15.681 to 3.164)
  mlp without 2020: closing slope -0.098 (-1.249 to 0.987), move slope 2.416 (-3.251 to 7.738)
  mlp threshold sweep at close: thr 0.007: 4679 bets ROI -3.2% | thr 0.015: 3125 bets ROI -3.4% | thr 0.022: 1708 bets ROI -7.1% | thr 0.03: 778 bets ROI -5.4% | thr 0.045: 49 bets ROI 7.5% | thr 0.06: 2 bets ROI -50.0%
  mlp threshold sweep at open: thr 0.007: 5191 bets ROI -4.1% CLV -0.193 | thr 0.015: 3362 bets ROI -3.7% CLV -0.203 | thr 0.022: 1827 bets ROI -6.2% CLV 0.003 | thr 0.03: 846 bets ROI -3.7% CLV 0.118 | thr 0.045: 46 bets ROI -4.6% CLV 0.684 | thr 0.06: 1 bets ROI 0.0% CLV -2.122
  mlp quintiles (mean correction -> mean result minus close): -0.009->0.024, 0.009->0.004, 0.015->0.023, 0.022->0.022, 0.034->-0.004
  ridge at-open correction vs result minus OPEN line: -0.580 (-1.970 to 0.707)
  ridge at-open correction vs result minus CLOSE line: -0.957 (-2.593 to 0.605)
  subset close favourite <= 60% (n=3906): ridge closing slope 0.374 (-1.340 to 1.841), move slope 17.536 (9.970 to 26.198) +
  subset close favourite > 60% (n=1075): ridge closing slope -2.176 (-4.821 to 0.641), move slope -41.706 (-55.326 to -26.149) -
==== total ====
ridge per-season closing slope: 2015 2.657, 2016 2.098, 2017 1.649, 2018 4.489, 2019 2.274, 2020 4.197 -> 6/6 positive (sign-test p 0.016)
ridge per-season move slope: 2015 0.306, 2016 0.152, 2017 0.225, 2018 0.084, 2019 1.816, 2020 0.505 -> 6/6 positive (sign-test p 0.016)
  ridge first half 2015-2017: closing slope 1.952 (1.645 to 2.299) +, move slope 0.172 (0.116 to 0.230) +
  ridge second half 2018-2020: closing slope 3.865 (2.567 to 5.574) +, move slope 0.627 (-0.113 to 1.777)
  ridge without 2020: closing slope 2.566 (1.986 to 3.212) +, move slope 0.313 (0.068 to 0.733) +
  ridge permutation (500 shuffles within season): closing slope p 0.002, move slope p 0.002
  ridge threshold sweep at close: thr 0.125: 9890 bets ROI 3.7% | thr 0.25: 6624 bets ROI 6.1% | thr 0.375: 3965 bets ROI 10.5% | thr 0.5: 1940 bets ROI 13.5% | thr 0.75: 237 bets ROI 18.9% | thr 1: 35 bets ROI 47.3%
  ridge threshold sweep at open: thr 0.125: 9757 bets ROI 2.4% CLV 0.047 | thr 0.25: 6323 bets ROI 5.6% CLV 0.083 | thr 0.375: 3554 bets ROI 9.9% CLV 0.090 | thr 0.5: 1609 bets ROI 14.4% CLV 0.160 | thr 0.75: 207 bets ROI 22.9% CLV 0.681 | thr 1: 16 bets ROI 13.6% CLV 6.094
  ridge quintiles (mean correction -> mean result minus close): -0.213->-0.472, 0.081->0.171, 0.212->0.541, 0.348->0.843, 0.554->1.244
mlp per-season closing slope: 2015 1.363, 2016 1.182, 2017 1.007, 2018 2.166, 2019 0.955, 2020 1.841 -> 6/6 positive (sign-test p 0.016)
mlp per-season move slope: 2015 0.149, 2016 0.092, 2017 0.133, 2018 0.039, 2019 0.310, 2020 0.200 -> 6/6 positive (sign-test p 0.016)
  mlp first half 2015-2017: closing slope 1.105 (0.923 to 1.297) +, move slope 0.094 (0.062 to 0.127) +
  mlp second half 2018-2020: closing slope 1.546 (1.134 to 2.080) +, move slope 0.194 (-0.016 to 0.483)
  mlp without 2020: closing slope 1.245 (1.030 to 1.466) +, move slope 0.119 (0.035 to 0.240) +
  mlp threshold sweep at close: thr 0.125: 10712 bets ROI 5.5% | thr 0.25: 8409 bets ROI 6.9% | thr 0.375: 6426 bets ROI 9.0% | thr 0.5: 4726 bets ROI 9.6% | thr 0.75: 2232 bets ROI 14.2% | thr 1: 794 bets ROI 18.0%
  mlp threshold sweep at open: thr 0.125: 10483 bets ROI 5.4% CLV 0.059 | thr 0.25: 8012 bets ROI 6.0% CLV 0.064 | thr 0.375: 5910 bets ROI 8.0% CLV 0.051 | thr 0.5: 4210 bets ROI 9.0% CLV 0.068 | thr 0.75: 1868 bets ROI 15.7% CLV 0.137 | thr 1: 693 bets ROI 18.8% CLV 0.257
  mlp quintiles (mean correction -> mean result minus close): -0.638->-0.448, -0.140->0.153, 0.128->0.491, 0.413->0.883, 0.818->1.249
  ridge at-open correction vs result minus OPEN line: 2.224 (1.857 to 2.674) +
  ridge at-open correction vs result minus CLOSE line: 1.904 (1.616 to 2.212) +
  subset total below 8.600 (n=7744): ridge closing slope 2.096 (1.485 to 2.708) +, move slope 1.634 (0.951 to 3.178) +
  subset total at/above 8.600 (n=5489): ridge closing slope 3.602 (2.111 to 5.338) +, move slope 0.881 (0.589 to 1.218) +
==== ridge-only sensitivity ====
lambda 10: ml closing -0.059 (-0.682 to 0.511), move 43.047 (22.258 to 63.709) + | total closing 1.351 (1.152 to 1.590) +, move 0.136 (0.033 to 0.265) +
lambda 100: ml closing -0.059 (-0.691 to 0.519), move 43.308 (22.124 to 64.493) + | total closing 1.362 (1.160 to 1.602) +, move 0.137 (0.033 to 0.268) +
lambda 1000: ml closing -0.076 (-0.799 to 0.581), move 46.606 (21.912 to 70.672) + | total closing 1.468 (1.245 to 1.735) +, move 0.151 (0.035 to 0.298) +
lambda 3000: ml closing -0.124 (-1.014 to 0.687), move 54.489 (23.668 to 83.673) + | total closing 1.710 (1.431 to 2.034) +, move 0.183 (0.042 to 0.375) +
lambda 10000: ml closing -0.312 (-1.784 to 1.053), move 80.713 (30.048 to 128.297) + | total closing 2.626 (2.087 to 3.239) +, move 0.319 (0.063 to 0.722) +
lambda 30000: ml closing -0.963 (-3.893 to 1.949), move 151.637 (44.699 to 259.386) + | total closing 5.728 (4.045 to 7.639) +, move 0.885 (0.127 to 2.207) +
lambda 100000: ml closing -3.900 (-11.183 to 2.907), move 334.586 (45.388 to 616.417) + | total closing 19.011 (11.657 to 25.248) +, move 4.596 (0.424 to 11.148) +
rolling 4-season window, lambda 10000: ml closing -0.367 (-1.919 to 0.985), move 92.376 (27.675 to 159.304) + | total closing 3.012 (2.322 to 3.815) +, move 0.405 (0.092 to 0.932) +
only strength (+ intercept, line_level): ml closing -1.234 (-3.752 to 0.983), move 305.325 (207.116 to 410.174) + | total closing 2.623 (2.048 to 3.286) +, move 0.352 (0.107 to 0.765) +
only rest (+ intercept, line_level): ml closing -0.006 (-1.454 to 1.421), move 93.876 (41.592 to 149.786) + | total closing 2.623 (2.048 to 3.286) +, move 0.352 (0.107 to 0.765) +
only scoring (+ intercept, line_level): ml closing -0.405 (-3.169 to 2.138), move 421.942 (307.530 to 537.292) + | total closing 2.626 (2.087 to 3.239) +, move 0.319 (0.063 to 0.722) +
==== per-market lambda tuning (tune seasons 2013, 2014, ridge only) ====
ml: tuning MSE 10 0.2483, 100 0.2481, 1000 0.2476, 3000 0.2474, 10000 0.2474, 30000 0.2474, 100000 0.2475 -> lambda 10000
  test closing slope -0.312 (-1.767 to 1.086), move slope 80.713 (25.252 to 135.859) +; bets at threshold 0.03: close 133 (54-79 vs the line), open 146 mean CLV -7.524
total: tuning MSE 10 16.7703, 100 16.7717, 1000 16.7872, 3000 16.8221, 10000 16.9015, 30000 16.9779, 100000 17.0255 -> lambda 10
  test closing slope 1.351 (1.137 to 1.589) +, move slope 0.136 (0.034 to 0.265) +; bets at threshold 0.5: close 4075 (2256-1627 vs the line), open 3602 mean CLV 0.069
```

