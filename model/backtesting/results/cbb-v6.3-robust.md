# CBB v6.3 robustness (exploration only)

Settings from the main run: lambda 30000, MLP decay 0.0001. Test seasons 2017-2021. Bootstrap 1,000 week blocks. "+" = 95% interval above 0, "-" = below 0.

```text
==== spread ====
ridge per-season closing slope: 2017 1.907, 2018 2.099, 2019 1.672, 2020 0.664, 2021 0.838 -> 5/5 positive (sign-test p 0.031)
  ridge first half 2017-2019: closing slope 1.825 (0.795 to 2.915) +
  ridge second half 2020-2021: closing slope 0.723 (-0.113 to 1.563)
  ridge without 2020: closing slope 1.558 (0.734 to 2.405) +
  ridge permutation (500 shuffles within season): closing slope p 0.002
  ridge threshold sweep at close: thr 0.5: 3045 bets ROI 0.1% | thr 1: 152 bets ROI 16.3% | thr 1.5: 2 bets ROI 90.9% | thr 2: 0 bets ROI n/a | thr 3: 0 bets ROI n/a | thr 4: 0 bets ROI n/a
  ridge quintiles (mean correction -> mean result minus close): -0.180->-0.201, 0.043->-0.048, 0.185->0.269, 0.330->-0.048, 0.608->0.781
mlp per-season closing slope: 2017 1.507, 2018 0.813, 2019 0.327, 2020 0.614, 2021 0.576 -> 5/5 positive (sign-test p 0.031)
  mlp first half 2017-2019: closing slope 0.556 (0.216 to 0.949) +
  mlp second half 2020-2021: closing slope 0.564 (0.028 to 1.080) +
  mlp without 2020: closing slope 0.555 (0.266 to 0.863) +
  mlp threshold sweep at close: thr 0.5: 8613 bets ROI -2.2% | thr 1: 3104 bets ROI 1.3% | thr 1.5: 1133 bets ROI 1.4% | thr 2: 470 bets ROI 6.1% | thr 3: 112 bets ROI 8.3% | thr 4: 42 bets ROI 18.2%
  mlp quintiles (mean correction -> mean result minus close): -0.737->-0.221, -0.098->-0.173, 0.173->0.244, 0.474->0.102, 1.197->0.801
  subset |spread| <= 7 (n=12465): ridge closing slope 0.460 (-0.434 to 1.388)
  subset |spread| > 7 (n=9049): ridge closing slope 1.935 (0.905 to 2.940) +
==== ridge-only sensitivity ====
lambda 10: spread closing 0.417 (0.148 to 0.660) +
lambda 100: spread closing 0.434 (0.156 to 0.681) +
lambda 1000: spread closing 0.505 (0.191 to 0.779) +
lambda 3000: spread closing 0.630 (0.251 to 0.971) +
lambda 10000: spread closing 0.908 (0.423 to 1.405) +
lambda 30000: spread closing 1.316 (0.653 to 2.051) +
lambda 100000: spread closing 2.161 (1.027 to 3.401) +
rolling 4-season window, lambda 30000: spread closing 1.898 (0.931 to 2.932) +
only strength (+ intercept, line_level): spread closing 1.566 (0.740 to 2.407) +
only efficiency (+ intercept, line_level): spread closing 1.704 (0.745 to 2.677) +
only rest (+ intercept, line_level): spread closing 0.768 (-0.420 to 1.902)
```

