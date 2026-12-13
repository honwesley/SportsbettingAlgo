# Fifteen-game-per-league current-model baseline

Generated: 2026-12-13T10:08:25.535Z

## What this report does and does not test

This is a reproducible **small-sample smoke test of the current deterministic Sports Algo pregame model**, not a backtest of the proposed neural networks. Those networks have not been implemented or trained. The current model is heavily anchored to the DraftKings pregame market, so its moneyline result is close to a market-favorite baseline. Fifteen games cannot establish accuracy, calibration, profitability, or a betting edge.

Selection rule: the 15 most recent completed games/fights with retrievable ESPN/DraftKings pregame odds, searched backward from each league's fixed end date. No game was selected based on its result.

## Summary

| League | Games | Moneyline | Brier | Log loss | ATS | Totals |
|---|---:|---:|---:|---:|---:|---:|
| NBA | 15 | 8/15 (53.3%) | 0.2531 | 0.7035 | 12/15 | 10/15 |
| CBB | 15 | 13/15 (86.7%) | 0.1274 | 0.4107 | 5/15 | 6/15 |
| NFL | 15 | 10/15 (66.7%) | 0.2153 | 0.6171 | 6/15 | 8/15 |
| CFB | 15 | 10/15 (66.7%) | 0.2057 | 0.597 | 12/15 | 6/15 |
| NHL | 15 | 8/15 (53.3%) | 0.2372 | 0.6675 | 10/15 | 7/15 |
| MLB | 15 | 9/15 (60.0%) | 0.2517 | 0.6967 | 9/15 | 8/15 |
| MMA | 15 | 8/15 (53.3%) | 0.2578 | 0.7088 | 0/0 | 0/0 |

## Interpretation

- A league result above 50% in 15 games is not proof that the model is accurate; the binomial sampling interval is extremely wide.
- Moneyline accuracy is naturally boosted by selecting favorites and must be compared with average price and log loss, not read alone.
- ATS and total predictions at pregame are close to 50/50 by construction because the current model uses those market lines as its fair baseline.
- No ROI is reported because this smoke test does not reconstruct executable timestamped prices, fees, line shopping, or slippage.
- The future neural models must be evaluated on thousands of out-of-time games and timestamped live snapshots.

## NBA games

Coverage: selected 15; found 78 completed candidates and inspected up to 78 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-12-13 | Atlanta at Portland | 121-114 | 54.8% | home | loss | -1.5 | 227.5 |
| 2026-12-13 | Denver at Utah | 137-123 | 33.0% | away | win | 5.5 | 236.5 |
| 2026-12-13 | Minnesota at Phoenix | 131-119 | 45.2% | away | win | 1.5 | 214.5 |
| 2026-12-13 | New York at Miami | 98-104 | 54.8% | home | win | -1.5 | 220.5 |
| 2026-12-13 | Golden State at Cleveland | 116-106 | 61.0% | home | loss | -3.5 | 235.5 |
| 2026-12-13 | Orlando at Philadelphia | 118-100 | 54.8% | home | loss | -1.5 | 211.5 |
| 2026-12-13 | Charlotte at Washington | 96-90 | 45.2% | away | win | 1.5 | 216.5 |
| 2026-12-12 | Milwaukee at Memphis | 103-136 | 75.2% | home | win | -8.5 | 227.5 |
| 2026-12-12 | San Antonio at Boston | 84-94 | 42.1% | away | loss | 2.5 | 213.5 |
| 2026-12-11 | Houston at LA | 127-113 | 22.4% | away | win | 9.5 | 220.5 |
| 2026-12-11 | Denver at Golden State | 117-142 | 45.2% | away | loss | 1.5 | 234.5 |
| 2026-12-11 | Utah at Los Angeles | 120-119 | 69.8% | home | loss | -6.5 | 224.5 |
| 2026-12-11 | Minnesota at Sacramento | 106-109 | 20.1% | away | loss | 10.5 | 217.5 |
| 2026-12-11 | Oklahoma City at Phoenix | 123-104 | 39.0% | away | win | 3.5 | 222.5 |
| 2026-12-11 | Toronto at Milwaukee | 130-119 | 27.4% | away | win | 7.5 | 228.5 |

## CBB games

Coverage: selected 15; found 309 completed candidates and inspected up to 80 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-12-13 | Santa Clara at Murray State | 65-83 | 62.5% | home | win | -3.5 | 167.5 |
| 2026-12-13 | SE Louisiana at Hawai'i | 55-81 | 85.2% | home | win | -11.5 | 136.5 |
| 2026-12-13 | Gonzaga at Creighton | 69-73 | 55.4% | home | win | -1.5 | 160.5 |
| 2026-12-13 | Sam Houston at Nevada | 64-79 | 92.0% | home | win | -15.5 | 152.5 |
| 2026-12-13 | North Dakota at Cal State Northridge | 72-82 | 85.2% | home | win | -11.5 | 166.5 |
| 2026-12-13 | Winthrop at Utah State | 72-127 | 99.8% | home | win | -32.5 | 174.5 |
| 2026-12-13 | Central Arkansas at Colorado | 72-70 | 87.2% | home | loss | -12.5 | 149.5 |
| 2026-12-13 | Southern Utah at San José State | 71-82 | 87.2% | home | win | -12.5 | 150.5 |
| 2026-12-13 | Kansas at UConn | 77-84 | 69.1% | home | win | -5.5 | 147.5 |
| 2026-12-13 | Southern Illinois at Little Rock | 99-93 | 37.5% | away | win | 3.5 | 155.5 |
| 2026-12-13 | IU Indianapolis at Loyola Chicago | 66-69 | 87.2% | home | win | -12.5 | 155.5 |
| 2026-12-13 | Yale at UC Santa Barbara | 51-60 | 78.0% | home | win | -8.5 | 136.5 |
| 2026-12-13 | Canisius at Duquesne | 67-85 | 98.4% | home | win | -23.5 | 137.5 |
| 2026-12-13 | Massachusetts at Kent State | 71-75 | 69.1% | home | win | -5.5 | 148.5 |
| 2026-12-13 | South Florida at Dayton | 81-77 | 59.0% | home | loss | -2.5 | 154.5 |

## NFL games

Coverage: selected 15; found 87 completed candidates and inspected up to 80 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-12-11 | Minnesota at New England | 10-9 | 35.9% | away | win | 4.5 | 39.5 |
| 2026-12-08 | Dallas at Seattle | 10-36 | 68.7% | home | win | -6.5 | 50.5 |
| 2026-12-07 | Houston at Pittsburgh | 10-13 | 41.8% | away | loss | 2.5 | 36.5 |
| 2026-12-06 | Buffalo at New England | 24-26 | 25.6% | away | loss | 8.5 | 44.5 |
| 2026-12-06 | Carolina at Minnesota | 17-30 | 69.1% | home | win | -6.5 | 45.5 |
| 2026-12-06 | Miami at Denver | 10-41 | 91.0% | home | win | -16.5 | 36.5 |
| 2026-12-06 | Philadelphia at Arizona | 38-39 | 38.8% | away | loss | 3.5 | 38.5 |
| 2026-12-06 | San Francisco at New York | 33-23 | 29.8% | away | win | 7 | 47.5 |
| 2026-12-06 | Cincinnati at Cleveland | 10-27 | 28.8% | away | loss | 7 | 39.5 |
| 2026-12-06 | Detroit at Atlanta | 20-12 | 31.6% | away | win | 6.5 | 54.5 |
| 2026-12-06 | Green Bay at New Orleans | 33-20 | 30.8% | away | win | 6.5 | 44.5 |
| 2026-12-06 | Jacksonville at Chicago | 9-27 | 59.3% | home | win | -3 | 42.5 |
| 2026-12-06 | Los Angeles at Tampa Bay | 12-20 | 68.2% | home | win | -6 | 41.5 |
| 2026-12-06 | Washington at Tennessee | 20-27 | 39.1% | away | loss | 3.5 | 41.5 |
| 2026-12-04 | Kansas City at Los Angeles | 17-10 | 45.3% | away | win | 1.5 | 43.5 |

## CFB games

Coverage: selected 15; found 280 completed candidates and inspected up to 80 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-12-12 | Navy at Army | 24-27 | 41.2% | away | loss | 3 | 40.5 |
| 2026-12-06 | North Texas at UTSA | 38-39 | 61.9% | home | win | -4.5 | 57.5 |
| 2026-12-06 | UCLA at Indiana | 21-31 | 85.1% | home | win | -14 | 40.5 |
| 2026-12-05 | Texas at Georgia | 17-34 | 70.7% | home | win | -7.5 | 43.5 |
| 2026-12-05 | Wake Forest at Miami | 34-31 | 58.0% | home | loss | -3 | 58.5 |
| 2026-12-05 | Toledo at Buffalo | 17-16 | 27.7% | away | win | 8.5 | 49.5 |
| 2026-12-05 | North Dakota State at New Mexico | 27-30 | 76.6% | home | win | -9.5 | 37.5 |
| 2026-12-05 | Texas Tech at Utah | 33-34 | 53.9% | home | win | -1.5 | 62.5 |
| 2026-12-05 | San Diego State at Boise State | 17-28 | 88.1% | home | win | -17.5 | 55.5 |
| 2026-12-05 | Louisiana Tech at Georgia Southern | 17-41 | 59.6% | home | win | -3.5 | 50.5 |
| 2026-12-04 | Jacksonville State at Liberty | 20-17 | 82.5% | home | loss | -13.5 | 50.5 |
| 2026-11-29 | Sacramento State at Hawai'i | 13-16 | 84.5% | home | win | -13.5 | 39.5 |
| 2026-11-29 | Oregon State at Fresno State | 38-10 | 54.0% | home | loss | -1.5 | 60.5 |
| 2026-11-29 | Baylor at Houston | 27-30 | 59.3% | home | win | -3.5 | 57.5 |
| 2026-11-29 | Texas State at Utah State | 31-37 | 31.6% | away | loss | 7 | 53.5 |

## NHL games

Coverage: selected 15; found 99 completed candidates and inspected up to 80 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-12-13 | Vancouver at Los Angeles | 3-2 | 68.9% | home | loss | -1.5 | 6.5 |
| 2026-12-13 | Nashville at Seattle | 3-2 | 36.5% | away | win | 1.5 | 6.5 |
| 2026-12-13 | Washington at Colorado | 2-0 | 55.1% | home | loss | -1.5 | 6.5 |
| 2026-12-13 | St. Louis at Dallas | 4-8 | 62.9% | home | win | -1.5 | 5.5 |
| 2026-12-13 | Anaheim at Buffalo | 2-3 | 54.2% | home | win | -1.5 | 6.5 |
| 2026-12-13 | Vegas at Toronto | 3-4 | 44.9% | away | loss | 1.5 | 6.5 |
| 2026-12-13 | Edmonton at Ottawa | 1-0 | 57.1% | home | loss | -1.5 | 5.5 |
| 2026-12-13 | Florida at Detroit | 5-4 | 38.5% | away | win | 1.5 | 5.5 |
| 2026-12-13 | Utah at Chicago | 7-1 | 34.4% | away | win | 1.5 | 6.5 |
| 2026-12-12 | Pittsburgh at Tampa Bay | 2-1 | 56.3% | home | loss | -1.5 | 6.5 |
| 2026-12-12 | Winnipeg at Minnesota | 1-3 | 62.1% | home | win | -1.5 | 6.5 |
| 2026-12-12 | New Jersey at Boston | 5-3 | 40.8% | away | win | 1.5 | 6.5 |
| 2026-12-12 | Montreal at Columbus | 5-2 | 44.9% | away | win | 1.5 | 6.5 |
| 2026-12-12 | Los Angeles at San Jose | 2-5 | 47.9% | away | loss | 1.5 | 6.5 |
| 2026-12-12 | New York at Detroit | 5-4 | 55.1% | home | loss | -1.5 | 6.5 |

## MLB games

Coverage: selected 15; found 315 completed candidates and inspected up to 80 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-10-29 | Milwaukee at Tampa Bay | 4-1 | 43.7% | away | win | 1.5 | 6 |
| 2026-10-28 | Milwaukee at Tampa Bay | 3-4 | 47.3% | away | loss | 1.5 | 7.5 |
| 2026-10-27 | Milwaukee at Tampa Bay | 10-1 | 51.4% | home | loss | 1.5 | 7 |
| 2026-10-25 | Tampa Bay at Milwaukee | 4-5 | 52.0% | home | win | 1.5 | 6.5 |
| 2026-10-24 | Tampa Bay at Milwaukee | 2-3 | 63.6% | home | win | -1.5 | 6.5 |
| 2026-10-20 | Cleveland at Tampa Bay | 3-7 | 58.4% | home | win | -1.5 | 7 |
| 2026-10-18 | Tampa Bay at Cleveland | 3-1 | 46.9% | away | win | 1.5 | 6 |
| 2026-10-18 | Tampa Bay at Cleveland | 7-3 | 49.5% | away | win | 1.5 | 6.5 |
| 2026-10-16 | Milwaukee at Los Angeles | 6-4 | 58.5% | home | loss | -1.5 | 8 |
| 2026-10-15 | Tampa Bay at Cleveland | 2-3 | 55.5% | home | win | -1.5 | 6.5 |
| 2026-10-15 | Milwaukee at Los Angeles | 6-2 | 62.4% | home | loss | -1.5 | 7 |
| 2026-10-14 | Cleveland at Tampa Bay | 1-3 | 55.5% | home | win | -1.5 | 6.5 |
| 2026-10-13 | Cleveland at Tampa Bay | 7-3 | 60.8% | home | loss | -1.5 | 6.5 |
| 2026-10-12 | Los Angeles at Milwaukee | 4-7 | 45.0% | away | loss | 1.5 | 6.5 |
| 2026-10-12 | Los Angeles at Milwaukee | 1-2 | 51.0% | home | win | 1.5 | 6 |

## MMA games

Coverage: selected 15; found 1051 completed candidates and inspected up to 120 for odds.

| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |
|---|---|---:|---:|---|---|---:|---:|
| 2026-12-13 | Diego Lopes at Charles Oliveira | 1-0 | 60.4% | home | loss | -5.5 | 2.5 |
| 2026-12-13 | Charles Johnson at Brandon Moreno | 0-1 | 70.5% | home | win | -3.5 | 2.5 |
| 2026-12-13 | Sergei Pavlovich at Alex Pereira | 0-1 | 39.6% | away | loss | 5.5 | 1.5 |
| 2026-12-13 | Chris Ewert at Damian Pinas | 0-1 | 84.0% | home | win | -3.5 | 1.5 |
| 2026-12-13 | Jared Gordon at King Green | 1-0 | 65.8% | home | loss | -7.5 | 2.5 |
| 2026-12-13 | Junior Tafa at Quentin Pasley | 1-0 | 77.1% | home | loss | -3.5 | 1.5 |
| 2026-12-13 | Ethyn Ewing at Kyler Phillips | 1-0 | 30.4% | away | win | 3.5 | 2.5 |
| 2026-12-13 | Chris Padilla at Chase Hooper | 0-0 | 41.7% | away | win | 3.5 | 1.5 |
| 2026-12-13 | Cody Haddon at Chris Gutierrez | 1-0 | 22.9% | away | win | 3.5 | 2.5 |
| 2026-12-12 | Nilson Rojas at Roque Conceição | 0-1 | 65.8% | home | win | -7.5 | 1.5 |
| 2026-12-12 | Michelle Montague at Jacqueline Cavalcanti | 1-0 | 40.7% | away | win | 3.5 | 2.5 |
| 2026-12-12 | John Yannis at Malcolm Wellmaker | 1-0 | 59.3% | home | loss | -3.5 | 2.5 |
| 2026-12-12 | Shanelle Dyer at Angela Hill | 0-1 | 29.0% | away | loss | 3.5 | 2.5 |
| 2026-12-05 | Yaroslav Amosov at Ian Machado Garry | 0-1 | 55.1% | home | win | -5.5 | 4.5 |
| 2026-12-05 | Islam Dulatov at Levan Chokheli | 0-1 | 41.7% | away | loss | 7.5 | 1.5 |

## Accuracy conclusion

This run is useful only as a pipeline and sanity check. It is **not sufficient to call the model accurate or inaccurate**. The decisive evaluation must use rolling season splits, thousands of games/snapshots, calibration curves, Brier/log-loss comparison with the no-vig market, and realistic delayed execution. See `../MODEL_BACKTESTING_PLAN.md` and the sport specifications.
