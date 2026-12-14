# v6 Elo model backtest

The model uses only prior game results. Market lines are benchmarks and bet prices, never model inputs.

```text
=== NFL v6 2011-2025: 4096 completed scoring games ===
Assumptions: Elo and fitted-margin features use only games completed before kickoff. Betting lines and prices are never model inputs.
Moneylines use recorded odds; spreads cost -110; fee 0; flat 1-unit stakes; pushes return the stake. Totals are not modeled in v6.
Elo hyperparameters are chosen only in the pre-test tuning window. Each season's margin and calibration fits use strictly earlier seasons.
All bets use closing data. This is historical model evaluation, not live performance. CLV is not measurable from closing lines alone.
Chosen Elo: K=20, HFA=56, regress=0.400 (tuned 2002-2010, log loss 0.631, n=2401).
Margin training starts 2002; tests are walk-forward 2011-2025; 2026 is listed separately.

Win probability on same moneyline games (n=4082):
  Brier: model 0.220 vs market 0.210 vs v5 0.211
  Log loss: model 0.630 vs market 0.608 vs v5 0.609
Margin accuracy (n=4096): model MAE 10.33 vs closing spread MAE 10.01
Signal test: slope 0.055 (95% -0.071 to 0.180), correlation 0.013 — no proven information beyond the line

Calibration:
  bin          n    avg predicted   actual
  0-10%           1   6.1%            0.0%
  10-20%         45   16.3%           24.4%
  20-30%        202   25.8%           29.2%
  30-40%        407   35.9%           34.2%
  40-50%        695   45.3%           41.6%
  50-60%        883   55.3%           53.3%
  60-70%        873   64.9%           62.7%
  70-80%        641   74.5%           73.9%
  80-90%        297   84.0%           83.8%
  90-100%        39   91.9%           94.9%

Edge-first (edge >= 3 pts, EV > 0, price <= 70%; totals not modeled):
  All                          n= 1719  715-992-12    win 41.9%   model 49.9%   price 43.5%   units -85.524   ROI -5.0%    (95% -10.6% to +0.3%) drawdown 101.73  not proven
  Moneyline                    n= 1121  411-707-3     win 36.8%   model 44.4%   price 38.7%   units -76.887   ROI -6.9%    (95% -14.1% to +1.0%) drawdown 93.15  not proven
  Spread                       n=  598  304-285-9     win 51.6%   model 60.1%   price 52.4%   units -8.636    ROI -1.4%    (95% -9.1% to +6.2%) drawdown 35.18  not proven
  Total (not modeled)          n=    0  0-0-0         win n/a     model n/a     price n/a     units 0.000     ROI n/a      (95% n/a) drawdown 0.00
  Price under 20%              n=   70  7-63-0        win 10.0%   model 21.7%   price 15.9%   units -30.880   ROI -44.1%   (95% -81.7% to -2.0%) drawdown 36.58
  Price 20-30%                 n=  248  54-192-2      win 22.0%   model 31.3%   price 25.2%   units -29.600   ROI -11.9%   (95% -30.9% to +8.6%) drawdown 40.45  not proven
  Price 30-40%                 n=  308  106-201-1     win 34.5%   model 41.0%   price 35.2%   units -5.330    ROI -1.7%    (95% -17.5% to +12.3%) drawdown 30.86  not proven
  Price 40-70%                 n= 1093  548-536-9     win 50.6%   model 58.4%   price 51.7%   units -19.714   ROI -1.8%    (95% -7.5% to +3.7%) drawdown 48.42  not proven
  suspect moneyline price      n=  898  316-579-3     win 35.3%   model 52.1%   price 37.5%   units -55.264   ROI -6.2%    (95% -14.5% to +2.9%) drawdown 105.93  not proven
  suspect spread >10 points    n=    8  3-4-1         win 42.9%   model 82.4%   price 52.4%   units -1.273    ROI -15.9%   (95% -76.1% to +44.6%) drawdown 3.09  not proven
  2026 so far                  n=   82  41-40-1       win 50.6%   model 53.3%   price 46.4%   units +8.452    ROI +10.3%   (95% -14.4% to +35.7%) drawdown 9.00  not proven

Win-first 60%:
  All                          n=  817  548-267-2     win 67.2%   model 71.0%   price 69.0%   units -22.600   ROI -2.8%    (95% -7.7% to +1.7%) drawdown 32.69  not proven
  positive edge                n=  394  258-135-1     win 65.6%   model 72.1%   price 67.3%   units -11.815   ROI -3.0%    (95% -9.8% to +4.0%) drawdown 16.12  not proven
  0 to -2 pts                  n=  171  112-58-1      win 65.9%   model 70.8%   price 69.7%   units -9.744    ROI -5.7%    (95% -15.4% to +4.1%) drawdown 18.89  not proven; high hit rate / negative expected value
  -2 to -5 pts                 n=  252  178-74-0      win 70.6%   model 69.6%   price 71.2%   units -1.041    ROI -0.4%    (95% -8.4% to +7.5%) drawdown 8.80  not proven; high hit rate / negative expected value
  suspect moneyline price      n=  265  136-128-1     win 51.5%   model 72.2%   price 56.5%   units -22.984   ROI -8.7%    (95% -19.8% to +2.3%) drawdown 23.69  not proven
  2026 so far                  n=   40  27-13-0       win 67.5%   model 70.2%   price 68.3%   units -1.058    ROI -2.6%    (95% -25.8% to +17.0%) drawdown 3.53  not proven

Win-first 65%:
  All                          n=  572  399-171-2     win 70.0%   model 73.9%   price 71.7%   units -14.827   ROI -2.6%    (95% -8.2% to +2.6%) drawdown 23.87  not proven
  positive edge                n=  285  198-86-1      win 69.7%   model 74.9%   price 70.2%   units -3.432    ROI -1.2%    (95% -8.8% to +6.2%) drawdown 11.21  not proven
  0 to -2 pts                  n=  126  86-39-1       win 68.8%   model 73.1%   price 72.0%   units -5.446    ROI -4.3%    (95% -15.8% to +6.9%) drawdown 11.76  not proven; high hit rate / negative expected value
  -2 to -5 pts                 n=  161  115-46-0      win 71.4%   model 72.8%   price 74.3%   units -5.948    ROI -3.7%    (95% -12.9% to +5.5%) drawdown 10.92  not proven; high hit rate / negative expected value
  suspect moneyline price      n=  181  97-83-1       win 53.9%   model 75.8%   price 60.4%   units -20.305   ROI -11.2%   (95% -24.4% to +1.8%) drawdown 25.59  not proven
  2026 so far                  n=   23  18-5-0        win 78.3%   model 74.6%   price 72.2%   units +1.710    ROI +7.4%    (95% -17.4% to +28.2%) drawdown 2.44  not proven

Win-first 70%:
  All                          n=  356  261-93-2      win 73.7%   model 76.7%   price 74.4%   units -2.832    ROI -0.8%    (95% -6.4% to +5.7%) drawdown 14.94  not proven
  positive edge                n=  183  140-42-1      win 76.9%   model 78.0%   price 73.2%   units +9.220    ROI +5.0%    (95% -2.7% to +12.9%) drawdown 7.47  not proven
  0 to -2 pts                  n=   72  48-23-1       win 67.6%   model 75.9%   price 74.9%   units -6.926    ROI -9.6%    (95% -24.9% to +3.8%) drawdown 8.24  not proven; high hit rate / negative expected value
  -2 to -5 pts                 n=  101  73-28-0       win 72.3%   model 74.8%   price 76.3%   units -5.127    ROI -5.1%    (95% -17.0% to +6.5%) drawdown 9.05  not proven; high hit rate / negative expected value
  suspect moneyline price      n=  112  63-48-1       win 56.8%   model 79.8%   price 64.1%   units -12.201   ROI -10.9%   (95% -24.8% to +3.9%) drawdown 16.32  not proven
  2026 so far                  n=   15  13-2-0        win 86.7%   model 77.6%   price 75.7%   units +2.239    ROI +14.9%   (95% -12.0% to +33.4%) drawdown 1.00  not proven

By season:
  season  games  Brier model/market  MAE model/spread  edge n      ROI
  2011    267  0.213/0.204         10.72/10.51      126   -14.0%
  2012    267  0.220/0.209         11.13/10.72      117   -3.8%
  2013    267  0.212/0.203         9.80/9.81      108   -7.7%
  2014    267  0.208/0.207         11.32/11.28      121   -1.9%
  2015    267  0.226/0.229         10.19/10.12      110   +5.7%
  2016    267  0.220/0.217         9.38/9.04      112   -20.7%
  2017    267  0.219/0.203         10.70/10.08      110   -8.6%
  2018    267  0.218/0.212         10.12/9.87      105   -1.6%
  2019    267  0.225/0.214         10.54/10.18      105   -14.4%
  2020    269  0.217/0.202         10.06/9.79      112   +4.2%
  2021    285  0.236/0.218         11.23/10.67      118   -6.7%
  2022    284  0.223/0.209         9.10/8.78      115   -10.1%
  2023    285  0.231/0.219         10.46/9.98      122   +0.6%
  2024    285  0.213/0.201         10.09/9.70      115   +1.0%
  2025    285  0.220/0.211         10.13/9.67      123   +2.7%

Top 10 current Elo:
  BUF                             nfl     1696.01
  SF                              nfl     1694.94
  CHI                             nfl     1671.35
  SEA                             nfl     1641.61
  DET                             nfl     1627.60
  DEN                             nfl     1621.57
  MIN                             nfl     1616.88
  LA                              nfl     1608.38
  JAX                             nfl     1603.69
  KC                              nfl     1592.42
Bottom 5 current Elo:
  TEN                             nfl     1302.23
  MIA                             nfl     1310.57
  ARI                             nfl     1341.41
  LAC                             nfl     1341.58
  NO                              nfl     1348.00

CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (tools/live-odds.js) going forward.
```

```text
=== CFB v6 2015-2025: 9503 completed scoring games ===
Assumptions: Elo and fitted-margin features use only games completed before kickoff. Betting lines and prices are never model inputs.
Moneylines use recorded odds; spreads cost -110; fee 0; flat 1-unit stakes; pushes return the stake. Totals are not modeled in v6.
Elo hyperparameters are chosen only in the pre-test tuning window. Each season's margin and calibration fits use strictly earlier seasons.
All bets use closing data. This is historical model evaluation, not live performance. CLV is not measurable from closing lines alone.
Chosen Elo: K=30, HFA=55, regress=0.300 (tuned 2012-2014, log loss 0.497, n=2556).
Margin training starts 2012; tests are walk-forward 2015-2025; 2026 is listed separately.

Win probability on same moneyline games (n=3854):
  Brier: model 0.191 vs market 0.178 vs v5 0.178
  Log loss: model 0.561 vs market 0.529 vs v5 0.529
Margin accuracy (n=9412): model MAE 13.45 vs closing spread MAE 12.31
Signal test: slope -0.010 (95% -0.059 to 0.039), correlation -0.004 — no proven information beyond the line

Calibration:
  bin          n    avg predicted   actual
  0-10%         239   6.4%            9.2%
  10-20%        498   15.4%           14.3%
  20-30%        702   25.1%           28.3%
  30-40%        806   35.2%           36.1%
  40-50%        961   45.1%           49.2%
  50-60%       1077   55.1%           56.1%
  60-70%       1077   65.0%           64.1%
  70-80%       1147   74.8%           75.2%
  80-90%       1177   85.1%           83.4%
  90-100%      1819   95.8%           95.6%

Edge-first (edge >= 3 pts, EV > 0, price <= 70%; totals not modeled):
  All                          n= 4851  2227-2550-74  win 46.6%   model 59.6%   price 50.5%   units -364.735  ROI -7.5%    (95% -10.3% to -4.7%) drawdown 401.63
  Moneyline                    n=  550  194-356-0     win 35.3%   model 41.5%   price 35.8%   units -18.917   ROI -3.4%    (95% -15.2% to +9.2%) drawdown 57.21  not proven
  Spread                       n= 4301  2033-2194-74  win 48.1%   model 61.9%   price 52.4%   units -345.818  ROI -8.0%    (95% -10.7% to -5.3%) drawdown 364.00
  Total (not modeled)          n=    0  0-0-0         win n/a     model n/a     price n/a     units 0.000     ROI n/a      (95% n/a) drawdown 0.00
  Price under 20%              n=   66  7-59-0        win 10.6%   model 22.6%   price 16.5%   units -26.300   ROI -39.8%   (95% -76.1% to +8.0%) drawdown 27.85  not proven
  Price 20-30%                 n=  150  41-109-0      win 27.3%   model 31.5%   price 25.5%   units +9.550    ROI +6.4%    (95% -19.8% to +33.6%) drawdown 30.25  not proven
  Price 30-40%                 n=  122  39-83-0       win 32.0%   model 40.1%   price 34.3%   units -9.880    ROI -8.1%    (95% -30.5% to +14.9%) drawdown 16.81  not proven
  Price 40-70%                 n= 4513  2140-2299-74  win 48.2%   model 61.6%   price 52.3%   units -338.105  ROI -7.5%    (95% -10.2% to -4.8%) drawdown 359.51
  suspect moneyline price      n=  814  288-526-0     win 35.4%   model 53.3%   price 35.6%   units -20.957   ROI -2.6%    (95% -12.1% to +6.9%) drawdown 47.81  not proven
  suspect spread >10 points    n=  891  450-430-11    win 51.1%   model 78.2%   price 52.4%   units -20.909   ROI -2.3%    (95% -8.4% to +4.0%) drawdown 45.73  not proven
  2026 so far                  n=  397  164-227-6     win 41.9%   model 56.4%   price 47.8%   units -57.310   ROI -14.4%   (95% -24.1% to -4.5%) drawdown 65.84

Win-first 60%:
  All                          n=  493  322-171-0     win 65.3%   model 71.9%   price 69.7%   units -33.138   ROI -6.7%    (95% -12.8% to -0.7%) drawdown 39.13
  positive edge                n=  250  156-94-0      win 62.4%   model 72.2%   price 67.6%   units -20.758   ROI -8.3%    (95% -16.5% to +0.9%) drawdown 25.55  not proven
  0 to -2 pts                  n=  112  73-39-0       win 65.2%   model 72.3%   price 71.3%   units -10.195   ROI -9.1%    (95% -21.7% to +2.8%) drawdown 12.48  not proven; high hit rate / negative expected value
  -2 to -5 pts                 n=  131  93-38-0       win 71.0%   model 71.1%   price 72.5%   units -2.185    ROI -1.7%    (95% -12.9% to +9.9%) drawdown 11.41  not proven; high hit rate / negative expected value
  suspect moneyline price      n=  429  248-181-0     win 57.8%   model 74.7%   price 57.8%   units +3.189    ROI +0.7%    (95% -8.0% to +9.4%) drawdown 30.25  not proven
  2026 so far                  n=  121  89-32-0       win 73.6%   model 72.4%   price 70.5%   units +4.841    ROI +4.0%    (95% -7.8% to +14.7%) drawdown 5.17  not proven

Win-first 65%:
  All                          n=  364  251-113-0     win 69.0%   model 74.5%   price 72.4%   units -17.895   ROI -4.9%    (95% -11.8% to +1.9%) drawdown 19.23  not proven
  positive edge                n=  175  118-57-0      win 67.4%   model 75.3%   price 70.8%   units -8.899    ROI -5.1%    (95% -14.7% to +4.5%) drawdown 13.03  not proven
  0 to -2 pts                  n=   93  65-28-0       win 69.9%   model 73.9%   price 72.9%   units -3.706    ROI -4.0%    (95% -17.1% to +8.5%) drawdown 5.75  not proven; high hit rate / negative expected value
  -2 to -5 pts                 n=   96  68-28-0       win 70.8%   model 73.6%   price 75.0%   units -5.289    ROI -5.5%    (95% -18.1% to +6.8%) drawdown 10.43  not proven; high hit rate / negative expected value
  suspect moneyline price      n=  347  207-140-0     win 59.7%   model 77.2%   price 60.5%   units -6.626    ROI -1.9%    (95% -10.7% to +7.2%) drawdown 34.39  not proven
  2026 so far                  n=   96  73-23-0       win 76.0%   model 74.5%   price 72.4%   units +4.767    ROI +5.0%    (95% -6.9% to +16.6%) drawdown 3.93  not proven

Win-first 70%:
  All                          n=  238  177-61-0      win 74.4%   model 77.2%   price 75.0%   units -1.265    ROI -0.5%    (95% -8.2% to +6.7%) drawdown 9.63  not proven
  positive edge                n=  120  90-30-0       win 75.0%   model 78.1%   price 73.6%   units +2.668    ROI +2.2%    (95% -8.6% to +12.7%) drawdown 7.47  not proven
  0 to -2 pts                  n=   56  42-14-0       win 75.0%   model 76.9%   price 75.8%   units -0.353    ROI -0.6%    (95% -17.0% to +12.4%) drawdown 3.79  not proven; high hit rate / negative expected value
  -2 to -5 pts                 n=   62  45-17-0       win 72.6%   model 75.7%   price 77.0%   units -3.580    ROI -5.8%    (95% -20.5% to +8.3%) drawdown 8.99  not proven; high hit rate / negative expected value
  suspect moneyline price      n=  241  152-89-0      win 63.1%   model 80.5%   price 64.4%   units -4.724    ROI -2.0%    (95% -11.8% to +7.9%) drawdown 22.74  not proven
  2026 so far                  n=   65  51-14-0       win 78.5%   model 76.9%   price 75.0%   units +2.929    ROI +4.5%    (95% -9.6% to +17.0%) drawdown 2.12  not proven

By season:
  season  games  Brier model/market  MAE model/spread  edge n      ROI
  2015    870  n/a/n/a         13.73/12.62      460   -10.1%
  2016    873  n/a/n/a         13.72/12.72      481   -7.6%
  2017    874  n/a/n/a         13.88/12.40      512   -13.8%
  2018    884  n/a/n/a         13.49/12.51      476   -10.5%
  2019    888  n/a/n/a         13.09/12.00      484   -10.0%
  2020    568  n/a/n/a         13.70/12.75      312   -10.2%
  2021    887  0.195/0.181         13.66/12.58      417   +0.7%
  2022    896  0.210/0.195         13.20/12.18      442   -11.6%
  2023    910  0.180/0.170         13.10/12.07      421   -6.7%
  2024    919  0.195/0.179         13.47/11.96      404   -3.3%
  2025    934  0.177/0.169         13.03/11.89      442   +2.1%

Top 10 current Elo:
  Georgia                         fbs     1964.42
  Indiana                         fbs     1891.58
  Utah                            fbs     1882.92
  Notre Dame                      fbs     1877.66
  Miami                           fbs     1838.52
  Wake Forest                     fbs     1832.31
  Texas                           fbs     1817.58
  Iowa                            fbs     1815.06
  Texas Tech                      fbs     1810.52
  Tennessee                       fbs     1806.47
Bottom 5 current Elo:
  Eureka                          other   547.28
  Hilbert                         other   549.71
  Oberlin                         other   565.91
  Maine Maritime                  other   569.04
  Manchester                      other   573.64

CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (tools/live-odds.js) going forward.
```

## Summary

SUMMARY nfl v6: Brier model 0.220 vs market 0.210; MAE model 10.33 vs spread 10.01; signal slope 0.055 (-0.071 to 0.180) no proven information beyond line; edge-first 1719 bets ROI -5.0% (-10.6% to +0.3%) not proven; spread bets 598 ROI -1.4% (-9.1% to +6.2%) not proven
SUMMARY cfb v6: Brier model 0.191 vs market 0.178; MAE model 13.45 vs spread 12.31; signal slope -0.010 (-0.059 to 0.039) no proven information beyond line; edge-first 4851 bets ROI -7.5% (-10.3% to -4.7%); spread bets 4301 ROI -8.0% (-10.7% to -5.3%)
