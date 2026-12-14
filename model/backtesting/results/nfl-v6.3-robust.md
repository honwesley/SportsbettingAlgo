# NFL v6.3 robustness (exploration)

```text
=== NFL v6.3 ROBUSTNESS (exploration only; champion rules unchanged) ===
PRIOR SHA-256: c45dfbc360cdff5b66cbdb9e329d60b949a5f63e89791f9c98b0bcecdebe5367 | frozen settings: half-life 8, lambda 3000 | bootstrap 1000 week-block resamples
Nothing below is a headline test. Many variants are tried, so a single "positive" line here proves nothing by itself.

--- 1. Ridge totals by season (base model) ---
season  games  close slope (95%)              bets@1.8  ROI     | openers  open bets  mean CLV  CLV>0
2016    267    0.196 (-0.779 to 1.209)          76        +11.8%  | 267      63         0.881     62%
2017    267    0.107 (-0.676 to 1.006)          61        +6.4%   | 0        0          n/a       n/a
2018    267    0.058 (-0.815 to 1.038)          44        -17.6%  | 0        0          n/a       n/a
2019    267    0.835 (-0.859 to 2.405)          36        +11.4%  | 0        0          n/a       n/a
2020    269    1.100 (-0.421 to 2.733)          25        +6.9%   | 0        0          n/a       n/a
2021    285    1.373 (0.246 to 2.537)           43        +26.6%  | 0        0          n/a       n/a
2022    284    -0.040 (-0.978 to 0.919)         36        +19.4%  | 0        0          n/a       n/a
2023    285    -0.352 (-1.202 to 0.493)         45        +4.0%   | 192      12         1.896     75%
2024    285    0.292 (-0.983 to 1.575)          34        -15.8%  | 284      9          0.500     56%
2025    285    1.423 (-0.010 to 2.854)          29        +11.9%  | 285      7          1.286     57%
2026    207    0.634 (-1.007 to 2.260)          16        +7.4%   | 203      6          3.667     100%  (holdout)
era 2016-2020: close slope 0.380 (-0.160 to 0.931), n=1337
era 2021-2025: close slope 0.477 (-0.026 to 0.962), n=1424

--- 2. Opening vs closing line, same games (seasons with openers: 2016, 2023, 2024, 2025) ---
close slope 0.519 (-0.091 to 1.126), n=1028, mean |correction| 1.02
open  slope 0.576 (-0.200 to 1.367), n=1028, mean |correction| 0.83
does the correction predict the line MOVE (close - open) on every game, bet or not? slope 0.368 (0.258 to 0.486), n=1028
threshold sweep at the open (fixed rule is 1.8; others shown only to see the shape):
  >= 0.5  bets 651   CLV 0.452 (0.291 to 0.623)     ROI at open +2.2% (-5.3% to +10.2%)
  >= 1    bets 325   CLV 0.709 (0.484 to 0.931)     ROI at open -7.7% (-19.0% to +2.5%)
  >= 1.5  bets 156   CLV 0.854 (0.612 to 1.103)     ROI at open -5.7% (-22.3% to +10.8%)
  >= 1.8  bets 91    CLV 1.008 (0.628 to 1.339)     ROI at open +0.8% (-18.2% to +22.0%)
  >= 2.5  bets 23    CLV 1.804 (1.206 to 2.333)     ROI at open -4.3% (-40.7% to +33.8%)
  >= 3    bets 9     CLV 1.278 (0.250 to 2.167)     ROI at open +6.1% (-52.3% to +90.9%)

--- 3. How much rides on the QB features (totals) ---
base (all features)                    slope 0.429 (0.087 to 0.782)    positive   | open CLV 1.008 (0.628 to 1.339)    n=91  positive   | close ROI +6.8% (-2.6% to +16.9%) n=429
drop all QB features                   slope 0.474 (0.027 to 0.905)    positive   | open CLV 0.820 (0.508 to 1.146)    n=71  positive   | close ROI -4.5% (-16.1% to +6.4%) n=276
QB features only (+ intercept)         slope 0.200 (-0.324 to 0.826)   not proven | open CLV 0.100 (-1.600 to 2.000)   n=5   not proven | close ROI +5.6% (-13.2% to +24.1%) n=85
drop qb_change_count                   slope 0.407 (0.024 to 0.792)    positive   | open CLV 1.033 (0.669 to 1.362)    n=99  positive   | close ROI +4.6% (-5.0% to +14.6%) n=386
drop qb_downgrade_sum                  slope 0.450 (0.097 to 0.814)    positive   | open CLV 0.987 (0.642 to 1.308)    n=95  positive   | close ROI +5.9% (-3.0% to +15.2%) n=442
drop qb_epa_sum                        slope 0.493 (0.106 to 0.869)    positive   | open CLV 0.913 (0.500 to 1.284)    n=66  positive   | close ROI +2.2% (-7.8% to +13.1%) n=357
drop qb_rookie_count                   slope 0.431 (0.076 to 0.781)    positive   | open CLV 1.122 (0.770 to 1.469)    n=88  positive   | close ROI +5.3% (-3.4% to +14.5%) n=428
zero priors (all starts 0, same fences) slope 1.190 (0.344 to 2.116)    positive   | open CLV n/a (n/a to n/a)          n=0   not proven | close ROI -36.4% (-100.0% to +90.9%) n=3
no fences (+/-100), same priors        slope 0.433 (0.086 to 0.786)    positive   | open CLV 0.971 (0.617 to 1.308)    n=94  positive   | close ROI +7.6% (-2.2% to +17.9%) n=426
QB change prior doubled (-1.6)         slope 0.430 (0.102 to 0.771)    positive   | open CLV 1.037 (0.663 to 1.430)    n=89  positive   | close ROI +5.1% (-3.1% to +13.6%) n=499
drop line_level                        slope 0.360 (0.025 to 0.702)    positive   | open CLV 0.856 (0.458 to 1.229)    n=94  positive   | close ROI +5.4% (-3.0% to +14.0%) n=513
at close, games WITH a QB change    : n=604   slope 0.425 (-0.288 to 1.132)    mean correction -1.03, bets 158, ROI +4.5% (-8.7% to +19.7%)
at close, games WITHOUT a QB change : n=2157  slope 0.377 (-0.056 to 0.847)    mean correction 0.06, bets 271, ROI +8.2% (-4.8% to +20.6%)

--- 3b. Drop one group at a time (totals) ---
drop efficiency_pace                   slope 0.759 (0.322 to 1.219)    positive   | open CLV 0.917 (-0.333 to 2.292)   n=12  not proven | close ROI +5.6% (-8.3% to +18.6%) n=180
drop streaks                           slope 0.432 (0.080 to 0.790)    positive   | open CLV 1.106 (0.713 to 1.461)    n=87  positive   | close ROI +5.4% (-3.6% to +15.5%) n=413
drop weather_context                   slope 0.282 (-0.089 to 0.676)   not proven | open CLV 1.047 (0.665 to 1.430)    n=69  positive   | close ROI +2.9% (-6.8% to +11.9%) n=324
drop injuries                          slope 0.279 (-0.083 to 0.657)   not proven | open CLV 1.026 (0.656 to 1.373)    n=88  positive   | close ROI +4.5% (-5.5% to +13.7%) n=381
drop dome_only                         slope 0.368 (0.011 to 0.734)    positive   | open CLV 0.716 (0.301 to 1.058)    n=82  positive   | close ROI +3.7% (-5.2% to +13.1%) n=418
drop division_only                     slope 0.435 (0.077 to 0.807)    positive   | open CLV 1.072 (0.703 to 1.392)    n=83  positive   | close ROI +5.9% (-3.4% to +14.7%) n=402
efficiency+pace only (+ intercept)     slope -0.122 (-0.670 to 0.422)  not proven | open CLV 1.020 (0.429 to 1.556)    n=50  positive   | close ROI -8.1% (-24.7% to +10.0%) n=108
weather/context only (+ intercept)     slope 0.862 (0.159 to 1.587)    positive   | open CLV n/a (n/a to n/a)          n=0   not proven | close ROI +6.1% (-20.9% to +33.2%) n=45
2014-2015 openers (tuning window, so only semi-fresh): bets 102, CLV 0.500 (0.274 to 0.753), line-move slope 0.171 (0.094 to 0.249)

--- 4. Tuning sensitivity (frozen: half-life 8, lambda 3000) ---
lambda 100, half-life 8                slope 0.530 (0.138 to 0.939)    positive   | open CLV 0.911 (0.309 to 1.511)    n=45  positive   | close ROI +0.4% (-10.0% to +10.8%) n=329
lambda 1000, half-life 8               slope 0.527 (0.134 to 0.923)    positive   | open CLV 0.915 (0.398 to 1.395)    n=59  positive   | close ROI +3.0% (-6.7% to +13.6%) n=356
lambda 3000, half-life 8               slope 0.429 (0.087 to 0.782)    positive   | open CLV 1.008 (0.628 to 1.339)    n=91  positive   | close ROI +6.8% (-2.6% to +16.9%) n=429
lambda 10000, half-life 8              slope 0.286 (-0.002 to 0.567)   not proven | open CLV 0.822 (0.581 to 1.082)    n=183 positive   | close ROI -0.2% (-6.9% to +6.4%) n=680
lambda 30000, half-life 8              slope 0.208 (-0.041 to 0.458)   not proven | open CLV 0.776 (0.541 to 1.008)    n=251 positive   | close ROI -0.9% (-6.5% to +5.1%) n=898
half-life 4, lambda 3000               slope 0.284 (-0.026 to 0.620)   not proven | open CLV 1.079 (0.715 to 1.441)    n=161 positive   | close ROI -0.1% (-6.5% to +6.2%) n=671
half-life 6, lambda 3000               slope 0.363 (0.028 to 0.707)    positive   | open CLV 1.052 (0.719 to 1.353)    n=111 positive   | close ROI +2.0% (-5.8% to +9.8%) n=517
half-life 12, lambda 3000              slope 0.520 (0.161 to 0.891)    positive   | open CLV 0.835 (0.506 to 1.161)    n=79  positive   | close ROI +3.7% (-5.7% to +14.1%) n=374

--- 5. Spreads (expected: nothing) ---
ridge spreads, base                    slope 0.252 (-0.219 to 0.733)   not proven | open CLV 0.030 (-0.500 to 0.600)   n=33  not proven | close ROI -0.1% (-10.6% to +10.1%) n=281

Runtime 21 s.
```
