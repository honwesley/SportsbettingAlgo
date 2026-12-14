# NFL live win probability: backtest

Generated 2026-12-14. Test seasons 2021-2026 (2026 through the latest week), 1631 games, 78753 game moments (every 3th play), 500 simulated finishes per moment. Settings were picked on 2015-2020 only.

How it works: from any moment, play the rest of the game out possession by possession many times. Each possession is drawn from real NFL possessions that started in the same spot (half, clock, score, field position, down) and tilted by how well this offense scores and this defense stops drives (points per drive above average, from games already played), plus how each offense has done so far today.

## Accuracy by model

| Model | Log loss | Brier |
|---|---|---|
| Team scoring ability only (no betting line) | 0.4787 | 0.1590 |
| Pregame betting line only **(main model)** | 0.4676 | 0.1544 |
| Both | 0.4711 | 0.1558 |
| nflverse WP, no line (reference) | 0.4944 | 0.1667 |
| nflverse WP with line (reference) | 0.4571 | 0.1512 |

Lower is better. The two nflverse rows were fit on data that includes the test seasons, so they have a small head start.

"Pregame betting line" only sets how good each team is before kickoff. After that, everything comes from the game itself (score, clock, ball, field position, down, timeouts) and how each offense has done today.

## When it says X%, how often does that team win? (every moment, main model)

| Confidence | Moments | Said | Won |
|---|---|---|---|
| 50-60% | 14875 | 55.0% | 55.3% |
| 60-70% | 14456 | 65.0% | 66.1% |
| 70-80% | 13299 | 74.9% | 75.2% |
| 80-90% | 12847 | 84.9% | 83.2% |
| 90-95% | 7042 | 92.6% | 90.6% |
| 95-99% | 7893 | 97.2% | 95.2% |
| 99%+ | 8093 | 99.7% | 99.5% |

## Same, 4th quarter only

| Confidence | Moments | Said | Won |
|---|---|---|---|
| 50-60% | 2123 | 55.0% | 55.1% |
| 60-70% | 2217 | 65.1% | 67.3% |
| 70-80% | 2367 | 75.0% | 73.8% |
| 80-90% | 2926 | 85.3% | 84.3% |
| 90-95% | 2192 | 92.7% | 91.1% |
| 95-99% | 3590 | 97.3% | 95.7% |
| 99%+ | 6139 | 99.8% | 99.7% |

## One call per game at fixed moments

| Moment | Games | Picked winner | Calls 70%+ (won) | Calls 80%+ (won) | Calls 90%+ (won) |
|---|---|---|---|---|---|
| Kickoff | 1631 | 66.4% | 336 (81.0%) | 96 (90.6%) | 4 (75.0%) |
| End of Q1 | 1631 | 70.0% | 846 (81.3%) | 501 (84.0%) | 173 (93.1%) |
| Halftime | 1631 | 76.5% | 1083 (85.5%) | 781 (88.9%) | 461 (93.7%) |
| Start of Q4 | 1631 | 82.0% | 1214 (88.6%) | 999 (92.7%) | 713 (95.4%) |
| 5 min left | 1631 | 86.2% | 1325 (92.3%) | 1174 (94.5%) | 964 (97.5%) |
| 2 min left | 1631 | 88.9% | 1397 (94.1%) | 1276 (96.5%) | 1132 (98.1%) |

## By season (main model)

| Season | Log loss | Calls 80%+ (won) |
|---|---|---|
| 2021 | 0.4390 | 6859 (92.4%) |
| 2022 | 0.5214 | 5849 (87.7%) |
| 2023 | 0.4599 | 6357 (91.1%) |
| 2024 | 0.4210 | 6203 (94.6%) |
| 2025 | 0.4832 | 6147 (89.7%) |
| 2026 | 0.4869 | 4460 (89.8%) |

## If you bet every call (stand-in prices)

No free archive of real live moneylines exists, so prices here come from nflverse's line-based win chance plus a 4.5% sportsbook cut. Treat this as a rough guide only.

| Bet when model is at least | Bets | Return per $1 |
|---|---|---|
| 70% | 49174 | -3.4% |
| 80% | 35875 | -3.6% |
| 90% | 23028 | -2.9% |

