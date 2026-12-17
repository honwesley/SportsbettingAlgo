# Quarter Pace signals vs real Kalshi prices

Generated 2026-12-17T14:55:30.316Z by model/intra-game/kalshi-backtest.js.

1787 Kalshi games downloaded; 1523 matched to box scores with quarter-end clock times (2025-10-21 to 2026-12-14). Unmatched: 83 no game (preseason/exhibition), 0 not regular/postseason, 14 no quarters, 0 no ESPN clock; 1173 breaks skipped for no tradeable quote (spread > 6c or nothing near 50c).

Price = Kalshi order book ~90 s after the quarter ended (5 min at half). Main line = the strike closest to 50¢. Cost includes the Robinhood fee (about 2¢). Breakeven ≈ cost.

## Where Kalshi's live line sits vs the reset line

| break | n | avg gap | sd of gap | Kalshi mid Brier | reset-curve Brier |
|---|---|---|---|---|---|
| endQ1 | 1394 | -0.34 | 2.27 | 0.2490 | 0.2517 |
| halftime | 1347 | -0.09 | 4.52 | 0.2473 | 0.2602 |
| endQ3 | 1156 | 0.03 | 2.03 | 0.2464 | 0.2509 |

If the reset-curve Brier is not lower than Kalshi's own price, the curve knows less than the market.

## D: reset-line gap, bet at the real main line

| break | rule | bets | won | win % | avg cost | ROI |
|---|---|---|---|---|---|---|
| after Q1 | |gap| ≥ 2 | 453 | 242 | 53.4% | 56.3% | -5.1% |
| after Q1 | |gap| ≥ 3 | 174 | 95 | 54.6% | 58.6% | -6.8% |
| after Q1 | |gap| ≥ 4 (live rule) | 61 | 38 | 62.3% | 62.6% | -0.4% |
| after Q1 | |gap| ≥ 6 | 23 | 14 | 60.9% | 64.5% | -5.7% |
| halftime | |gap| ≥ 2 | 1038 | 493 | 47.5% | 54.6% | -13.1% |
| halftime | |gap| ≥ 3 (live rule) | 690 | 349 | 50.6% | 55.7% | -9.3% |
| halftime | |gap| ≥ 4 | 333 | 183 | 55.0% | 57.7% | -4.8% |
| halftime | |gap| ≥ 6 | 62 | 40 | 64.5% | 65.0% | -0.8% |
| after Q3 | |gap| ≥ 2 | 382 | 214 | 56.0% | 58.3% | -4.0% |
| after Q3 | |gap| ≥ 3 (live rule) | 142 | 99 | 69.7% | 61.4% | +13.6% |
| after Q3 | |gap| ≥ 4 | 52 | 42 | 80.8% | 66.0% | +22.3% |
| after Q3 | |gap| ≥ 6 | 7 | 6 | 85.7% | 72.3% | +18.6% |

### D on the whole ladder: best strike where the reset curve beats the ask by 2¢+ after the fee

| break | bets | won | win % | avg cost | ROI |
|---|---|---|---|---|---|
| after Q1 | 1006 | 182 | 18.1% | 20.8% | -13.0% |
| halftime | 1268 | 453 | 35.7% | 39.9% | -10.4% |
| after Q3 | 793 | 354 | 44.6% | 44.8% | -0.2% |

### After Q3, |gap| ≥ 3, split

| split | bets | won | win % | avg cost | ROI |
|---|---|---|---|---|---|
| Under (line above reset) | 92 | 59 | 64.1% | 60.1% | +6.7% |
| Over (line below reset) | 50 | 40 | 80.0% | 63.7% | +25.6% |
| 2025-26 season | 117 | 85 | 72.6% | 62.6% | +16.1% |
| 2026-27 season | 25 | 14 | 56.0% | 55.9% | +0.2% |

## C: Q3 blowout Under at the real main line

20 bets, 9 won (45.0%), average cost 55.1%, ROI -18.3%.

- 2026-01-01 POR@OKC: Under 231.5 at 61¢, final 219 WON
- 2025-11-01 ORL@WSH: Under 233.5 at 56¢, final 219 WON
- 2025-11-08 UTAH@MIN: Under 229.5 at 55¢, final 234 lost
- 2025-11-09 LAL@ATL: Under 225.5 at 61¢, final 224 WON
- 2026-04-03 LAL@OKC: Under 233.5 at 49¢, final 235 lost
- 2026-04-08 OKC@LAL: Under 209.5 at 49¢, final 210 lost
- 2026-04-29 POR@SA: Under 202.5 at 45¢, final 209 lost
- 2026-02-26 GS@MEM: Under 229.5 at 59¢, final 245 lost
- 2026-01-19 BKN@CHI: Under 219.5 at 58¢, final 226 lost
- 2026-01-19 DAL@NY: Under 220.5 at 52¢, final 211 WON
- 2026-03-04 SA@PHI: Under 231.5 at 55¢, final 222 WON
- 2026-04-01 DAL@MIL: Under 215.5 at 51¢, final 222 lost
- 2026-05-29 OKC@SA: Under 212.5 at 52¢, final 209 WON
- 2026-11-07 BOS@CHA: Under 204.5 at 53¢, final 199 WON
- 2026-11-11 MIA@UTAH: Under 218.5 at 51¢, final 224 lost
- 2026-11-22 MEM@MIN: Under 198.5 at 53¢, final 199 lost
- 2026-10-22 SAC@LAC: Under 216.5 at 49¢, final 217 lost
- 2026-10-23 ATL@CHA: Under 211.5 at 47¢, final 209 WON
- 2026-10-24 MIA@CHA: Under 226.5 at 53¢, final 225 WON
- 2026-10-30 CHI@BOS: Under 232.5 at 53¢, final 236 lost

Small samples: with n bets the win % is uncertain by about ±22 points for C.


## Robustness of the after-Q3 gap rule (|gap| ≥ 3): when you read the price, and how tight the book must be

| price read at | max spread | bets | win % | avg cost | ROI | 2025-26 ROI | 2026-27 ROI |
|---|---|---|---|---|---|---|---|
| 30 s after Q3 ends | 6¢ | 134 | 62.7% | 60.2% | +4.1% | +3.5% | +6.1% |
| 30 s | 3¢ | 129 | 60.5% | 60.7% | −0.4% | −1.2% | +2.4% |
| 90 s | 6¢ | 142 | 69.7% | 61.4% | +13.6% | +16.1% | +0.2% |
| 90 s | 3¢ | 125 | 66.4% | 61.0% | +8.9% | +10.3% | +3.0% |
| 150 s | 6¢ | 165 | 66.1% | 60.8% | +8.6% | +15.7% | −21.6% |
| 150 s | 3¢ | 135 | 63.7% | 61.3% | +4.0% | +10.4% | −12.8% |
| 240 s (Q4 under way) | 6¢ | 289 | 57.1% | 58.0% | −1.5% | −3.8% | +4.5% |
| 240 s | 3¢ | 203 | 60.6% | 59.1% | +2.5% | −4.3% | +13.9% |

Verdict: the after-Q3 result swings from +14% to −2% depending on the minute you read the price and on the season. The best cell is about 2 standard errors from zero and it was picked from 12+ variants, so it is not a proven edge. Q1 and halftime gap bets lose after fees in every variant; C (Q3 blowout Under) won 9 of 20 at real prices.
