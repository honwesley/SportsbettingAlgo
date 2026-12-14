# MMA v6.3 robustness (exploration only)

Settings from the main run: lambda 1000, MLP decay 0.01. Test seasons 2018-2022. Bootstrap 1,000 week blocks. "+" = 95% interval above 0, "-" = below 0.

```text
==== ml ====
ridge per-season closing slope: 2018 0.499, 2019 0.354, 2020 -0.278, 2021 0.713, 2022 0.491 -> 4/5 positive (sign-test p 0.188)
  ridge first half 2018-2020: closing slope 0.169 (-1.000 to 1.298)
  ridge second half 2021-2022: closing slope 0.633 (-0.447 to 1.716)
  ridge without 2020: closing slope 0.556 (-0.193 to 1.370)
  ridge permutation (500 shuffles within season): closing slope p 0.166
  ridge threshold sweep at close: thr 0.01: 1218 bets ROI -0.5% | thr 0.02: 874 bets ROI -3.0% | thr 0.03: 549 bets ROI -1.2% | thr 0.04: 333 bets ROI -1.5% | thr 0.06: 111 bets ROI -5.3% | thr 0.08: 19 bets ROI -15.6%
  ridge quintiles (mean correction -> mean result minus close): -0.054->0.007, -0.028->0.030, -0.014->-0.030, 0.002->0.015, 0.028->0.045
mlp per-season closing slope: 2018 0.417, 2019 0.219, 2020 -0.340, 2021 0.656, 2022 0.497 -> 4/5 positive (sign-test p 0.188)
  mlp first half 2018-2020: closing slope 0.070 (-0.771 to 0.908)
  mlp second half 2021-2022: closing slope 0.608 (-0.379 to 1.577)
  mlp without 2020: closing slope 0.418 (-0.224 to 1.088)
  mlp threshold sweep at close: thr 0.01: 1275 bets ROI -0.9% | thr 0.02: 941 bets ROI -2.4% | thr 0.03: 662 bets ROI -2.3% | thr 0.04: 452 bets ROI 2.5% | thr 0.06: 195 bets ROI -1.9% | thr 0.08: 66 bets ROI -16.1%
  mlp quintiles (mean correction -> mean result minus close): -0.064->-0.005, -0.030->0.041, -0.012->-0.032, 0.006->0.025, 0.037->0.038
  subset close favourite <= 60% (n=552): ridge closing slope 0.112 (-1.612 to 2.052)
  subset close favourite > 60% (n=1031): ridge closing slope 0.251 (-0.629 to 1.172)
==== ridge-only sensitivity ====
lambda 10: ml closing 0.219 (-0.250 to 0.758)
lambda 100: ml closing 0.226 (-0.278 to 0.795)
lambda 1000: ml closing 0.377 (-0.388 to 1.162)
lambda 3000: ml closing 0.722 (-0.505 to 1.961)
lambda 10000: ml closing 1.753 (-0.689 to 3.999)
lambda 30000: ml closing 2.833 (-0.804 to 6.148)
lambda 100000: ml closing 2.751 (-1.139 to 6.555)
rolling 4-season window, lambda 1000: ml closing 0.455 (-0.372 to 1.274)
only rating (+ intercept, line_level): ml closing 0.678 (-0.582 to 1.906)
only experience (+ intercept, line_level): ml closing 0.612 (-0.388 to 1.710)
only physical (+ intercept, line_level): ml closing 0.604 (-0.204 to 1.491)
```

