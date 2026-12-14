# v5 current-model backtest

Current market-anchored model in `js/core/model.js`, priced from the closing spread, total and moneyline before kickoff. This is not measured performance of a future fitted model.

Assumptions: spread and total priced at -110 both sides (free data has no spread or total prices); moneylines use the recorded odds; fee 0; flat 1-unit stakes; a push returns the stake; ROI = units / bets (pushes included); a win at odds o pays (o<0 ? 100/-o : o/100); a tie (margin 0) pushes the moneyline and is left out of calibration; every bet is at the closing price.
Win-first is moneyline only. For each season, fit p' = sigmoid(a + b*logit(p)) on decided games from earlier seasons only, and skip a season with fewer than 200 earlier games. floor = p' - 0.02 (away uses p' of 1 - home win probability). Eligible when floor >= minP, floor - cost >= -0.05 and cost <= 0.80. One bet per game: highest floor, then highest floor - cost. minP is 60%, 65% and 70%. Buckets: positive edge, 0 to -2 pts, -2 to -5 pts. A negative-edge bucket with ROI below 0 is labeled high hit rate / negative expected value.
A moneyline bet is reported as suspect price (check data) when model probability differs from the market de-vigged probability by more than 10 points. Suspect-price bets are excluded from headline, by-season and SUMMARY results.
Win rate = wins/(wins+losses). Average price is the break-even win rate. Bootstrap: 1,000 resamples, seed 20261214, 2.5th and 97.5th percentiles. A result whose 95% ROI range includes zero is labeled not proven. Drawdown is the worst peak-to-trough drop in units, in kickoff order. This tests the current market-anchored model only. It is not measured performance of a future fitted model. Closing prices are not the prices you would have been offered earlier, and a small bet count means a wide ROI range.

## NFL 2011-2025: 4,096 games with a spread

Win probability: model Brier 0.211, log loss 0.609 (n=4,083).

Same games with moneylines (n=4,082): model Brier 0.211 vs market 0.210; log loss 0.609 vs 0.608.

| bin | n | avg predicted | actual home win rate |
|---|---:|---:|---:|
| 0-10% | 2 | 8.7% | 0.0% |
| 10-20% | 51 | 15.7% | 17.6% |
| 20-30% | 242 | 26.5% | 21.5% |
| 30-40% | 508 | 35.8% | 32.1% |
| 40-50% | 692 | 43.2% | 44.2% |
| 50-60% | 820 | 57.0% | 53.3% |
| 60-70% | 879 | 64.5% | 66.9% |
| 70-80% | 659 | 74.1% | 77.4% |
| 80-90% | 209 | 84.6% | 92.3% |
| 90-100% | 21 | 92.1% | 85.7% |

### Edge-first

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 373 | 107-264-2 | 28.8% | 29.7% | 25.9% | +43.716 | +11.7% | -5.5% to +29.7% | 18.78 | not proven |
| Moneyline | 373 | 107-264-2 | 28.8% | 29.7% | 25.9% | +43.716 | +11.7% | -5.5% to +29.7% | 18.78 | not proven |
| Spread | 0 | 0-0-0 | n/a | n/a | n/a | 0.000 | n/a | n/a | 0.00 |  |
| Total | 0 | 0-0-0 | n/a | n/a | n/a | 0.000 | n/a | n/a | 0.00 |  |
| Price under 20% | 54 | 9-45-0 | 16.7% | 20.6% | 16.8% | -0.990 | -1.8% | -56.6% to +62.7% | 26.00 | not proven |
| Price 20-30% | 234 | 65-167-2 | 28.0% | 28.5% | 24.6% | +35.940 | +15.4% | -8.1% to +39.6% | 21.22 | not proven |
| Price 30-40% | 80 | 30-50-0 | 37.5% | 38.1% | 34.6% | +7.290 | +9.1% | -21.3% to +38.8% | 12.06 | not proven |
| Price 40-70% | 5 | 3-2-0 | 60.0% | 51.2% | 47.7% | +1.476 | +29.5% | -63.9% to +122.9% | 1.00 | not proven |
| suspect price (check data) | 0 | 0-0-0 | n/a | n/a | n/a | 0.000 | n/a | n/a | 0.00 |  |

Walk-forward skipped seasons with fewer than 200 earlier games: 2011.

### Win-first 60%

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 1311 | 929-376-6 | 71.2% | 70.3% | 71.5% | -6.582 | -0.5% | -3.7% to +2.9% | 33.15 | not proven |
| positive edge | 30 | 24-6-0 | 80.0% | 78.9% | 76.2% | +1.517 | +5.1% | -14.3% to +23.1% | 2.79 | not proven |
| 0 to -2 pts | 201 | 146-54-1 | 73.0% | 73.5% | 72.8% | +0.066 | +0.0% | -8.7% to +8.3% | 10.51 | not proven |
| -2 to -5 pts | 1080 | 759-316-5 | 70.6% | 69.5% | 71.1% | -8.165 | -0.8% | -4.3% to +3.5% | 33.53 | not proven; high hit rate / negative expected value |
| suspect price (check data) | 0 | 0-0-0 | n/a | n/a | n/a | 0.000 | n/a | n/a | 0.00 |  |

### Win-first 65%

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 936 | 693-238-5 | 74.4% | 72.9% | 73.8% | +8.046 | +0.9% | -2.8% to +4.5% | 14.99 | not proven |
| positive edge | 28 | 22-6-0 | 78.6% | 80.0% | 77.3% | +0.227 | +0.8% | -17.9% to +18.7% | 2.79 | not proven |
| 0 to -2 pts | 189 | 139-49-1 | 73.9% | 74.2% | 73.5% | +0.847 | +0.4% | -7.9% to +8.9% | 11.00 | not proven |
| -2 to -5 pts | 719 | 532-183-4 | 74.4% | 72.3% | 73.7% | +6.971 | +1.0% | -3.2% to +5.2% | 16.03 | not proven |
| suspect price (check data) | 0 | 0-0-0 | n/a | n/a | n/a | 0.000 | n/a | n/a | 0.00 |  |

### Win-first 70%

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 519 | 397-119-3 | 76.9% | 75.4% | 76.1% | +5.976 | +1.2% | -3.7% to +6.2% | 8.01 | not proven |
| positive edge | 26 | 21-5-0 | 80.8% | 80.7% | 77.8% | +0.792 | +3.0% | -17.1% to +22.0% | 3.00 | not proven |
| 0 to -2 pts | 125 | 96-28-1 | 77.4% | 76.0% | 75.3% | +3.365 | +2.7% | -7.7% to +12.0% | 4.71 | not proven |
| -2 to -5 pts | 368 | 280-86-2 | 76.5% | 74.8% | 76.2% | +1.819 | +0.5% | -5.1% to +6.3% | 9.06 | not proven |
| suspect price (check data) | 0 | 0-0-0 | n/a | n/a | n/a | 0.000 | n/a | n/a | 0.00 |  |

### By season

| season | games | model Brier | edge-first n | ROI |
|---|---:|---:|---:|---:|
| 2011 | 267 | 0.206 | 55 | -23.3% |
| 2012 | 267 | 0.208 | 30 | +6.8% |
| 2013 | 267 | 0.204 | 19 | +10.3% |
| 2014 | 267 | 0.208 | 37 | +4.7% |
| 2015 | 267 | 0.227 | 24 | +4.9% |
| 2016 | 267 | 0.217 | 15 | -73.5% |
| 2017 | 267 | 0.204 | 17 | +83.7% |
| 2018 | 267 | 0.213 | 22 | -4.0% |
| 2019 | 267 | 0.213 | 20 | +44.3% |
| 2020 | 269 | 0.203 | 22 | -27.6% |
| 2021 | 285 | 0.217 | 20 | -35.7% |
| 2022 | 284 | 0.210 | 8 | +62.1% |
| 2023 | 285 | 0.217 | 12 | +97.5% |
| 2024 | 285 | 0.203 | 21 | +47.1% |
| 2025 | 285 | 0.211 | 51 | +49.2% |

CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (`tools/live-odds.js`) going forward.

## CFB 2011-2025: 11,125 games with a spread

Win probability: model Brier 0.157, log loss 0.471 (n=11,125).

Same games with moneylines (n=3,854): model Brier 0.178 vs market 0.178; log loss 0.529 vs 0.529.

| bin | n | avg predicted | actual home win rate |
|---|---:|---:|---:|
| 0-10% | 401 | 5.2% | 7.5% |
| 10-20% | 655 | 15.5% | 14.0% |
| 20-30% | 634 | 25.2% | 22.1% |
| 30-40% | 1011 | 34.4% | 35.8% |
| 40-50% | 1136 | 43.3% | 43.8% |
| 50-60% | 1237 | 56.8% | 53.3% |
| 60-70% | 1346 | 65.8% | 68.4% |
| 70-80% | 953 | 75.1% | 75.4% |
| 80-90% | 1319 | 85.0% | 86.1% |
| 90-100% | 2433 | 96.7% | 96.3% |

### Edge-first

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 146 | 58-88-0 | 39.7% | 40.4% | 35.9% | +11.165 | +7.6% | -14.9% to +32.3% | 20.92 | not proven |
| Moneyline | 136 | 52-84-0 | 38.2% | 39.1% | 34.6% | +9.710 | +7.1% | -17.5% to +31.0% | 20.92 | not proven |
| Spread | 9 | 5-4-0 | 55.6% | 58.5% | 52.4% | +0.545 | +6.1% | -57.6% to +69.7% | 1.27 | not proven |
| Total | 1 | 1-0-0 | 100.0% | 56.4% | 52.4% | +0.909 | +90.9% | +90.9% to +90.9% | 0.00 |  |
| Price under 20% | 1 | 1-0-0 | 100.0% | 25.3% | 18.0% | +4.550 | +455.0% | +455.0% to +455.0% | 0.00 |  |
| Price 20-30% | 61 | 13-48-0 | 21.3% | 30.7% | 26.2% | -12.550 | -20.6% | -57.0% to +17.7% | 20.30 | not proven |
| Price 30-40% | 42 | 18-24-0 | 42.9% | 39.1% | 34.7% | +9.900 | +23.6% | -16.4% to +71.1% | 11.00 | not proven |
| Price 40-70% | 42 | 26-16-0 | 61.9% | 56.3% | 51.4% | +9.265 | +22.1% | -6.8% to +52.2% | 3.23 | not proven |
| suspect price (check data) | 5 | 3-2-0 | 60.0% | 46.2% | 35.1% | +3.820 | +76.4% | -62.6% to +215.4% | 1.13 | not proven |

Walk-forward skipped seasons with fewer than 200 earlier games: 2013.

### Win-first 60%

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 254 | 173-81-0 | 68.1% | 70.3% | 71.8% | -12.643 | -5.0% | -12.6% to +3.0% | 20.96 | not proven |
| positive edge | 11 | 9-2-0 | 81.8% | 73.4% | 69.9% | +1.821 | +16.6% | -22.8% to +45.2% | 2.00 | not proven |
| 0 to -2 pts | 22 | 15-7-0 | 68.2% | 70.8% | 70.0% | -0.387 | -1.8% | -31.7% to +24.8% | 2.91 | not proven; high hit rate / negative expected value |
| -2 to -5 pts | 221 | 149-72-0 | 67.4% | 70.0% | 72.1% | -14.077 | -6.4% | -15.4% to +2.3% | 19.15 | not proven; high hit rate / negative expected value |
| suspect price (check data) | 2 | 2-0-0 | 100.0% | 73.2% | 63.8% | +1.220 | +61.0% | +35.1% to +87.0% | 0.00 |  |

### Win-first 65%

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 160 | 113-47-0 | 70.6% | 73.3% | 74.9% | -8.808 | -5.5% | -14.8% to +3.2% | 18.28 | not proven |
| positive edge | 8 | 7-1-0 | 87.5% | 76.6% | 73.1% | +1.496 | +18.7% | -17.9% to +42.2% | 1.00 | not proven |
| 0 to -2 pts | 13 | 9-4-0 | 69.2% | 75.2% | 74.5% | -0.836 | -6.4% | -41.3% to +26.8% | 3.15 | not proven; high hit rate / negative expected value |
| -2 to -5 pts | 139 | 97-42-0 | 69.8% | 72.9% | 75.0% | -9.468 | -6.8% | -16.9% to +3.6% | 16.30 | not proven; high hit rate / negative expected value |
| suspect price (check data) | 1 | 1-0-0 | 100.0% | 82.2% | 74.0% | +0.351 | +35.1% | +35.1% to +35.1% | 0.00 |  |

### Win-first 70%

| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |
|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|
| All | 102 | 73-29-0 | 71.6% | 76.0% | 77.5% | -7.886 | -7.7% | -20.4% to +2.8% | 14.19 | not proven |
| positive edge | 5 | 5-0-0 | 100.0% | 81.8% | 78.2% | +1.400 | +28.0% | +25.5% to +31.5% | 0.00 |  |
| 0 to -2 pts | 9 | 6-3-0 | 66.7% | 77.7% | 77.1% | -1.231 | -13.7% | -56.6% to +27.9% | 2.66 | not proven; high hit rate / negative expected value |
| -2 to -5 pts | 88 | 62-26-0 | 70.5% | 75.4% | 77.5% | -8.055 | -9.2% | -21.1% to +2.2% | 12.56 | not proven; high hit rate / negative expected value |
| suspect price (check data) | 1 | 1-0-0 | 100.0% | 82.2% | 74.0% | +0.351 | +35.1% | +35.1% to +35.1% | 0.00 |  |

### By season

| season | games | model Brier | edge-first n | ROI |
|---|---:|---:|---:|---:|
| 2013 | 848 | 0.143 | 1 | -100.0% |
| 2014 | 865 | 0.157 | 2 | -4.5% |
| 2015 | 832 | 0.147 | 1 | +90.9% |
| 2016 | 866 | 0.166 | 2 | -4.5% |
| 2017 | 873 | 0.154 | 2 | -4.5% |
| 2018 | 869 | 0.153 | 2 | +90.9% |
| 2019 | 881 | 0.147 | 0 | n/a |
| 2020 | 567 | 0.168 | 0 | n/a |
| 2021 | 887 | 0.163 | 22 | +23.8% |
| 2022 | 892 | 0.168 | 59 | -3.7% |
| 2023 | 907 | 0.153 | 35 | +0.1% |
| 2024 | 904 | 0.165 | 4 | -25.0% |
| 2025 | 934 | 0.156 | 16 | +47.8% |

CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (`tools/live-odds.js`) going forward.

## Summary

SUMMARY nfl: model Brier 0.211 vs market 0.210; edge-first 373 bets ROI +11.7% (range -5.5% to +29.7%) not proven; win-first-65 936 bets win 74.4% at avg price 73.8%, ROI +0.9% not proven
SUMMARY cfb: model Brier 0.178 vs market 0.178; edge-first 146 bets ROI +7.6% (range -14.9% to +32.3%) not proven; win-first-65 160 bets win 70.6% at avg price 74.9%, ROI -5.5% not proven
