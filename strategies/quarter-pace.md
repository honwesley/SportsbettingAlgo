# Quarter Pace

**Classification: Live strategy.**

Paper only. Quarter Pace is a live NBA totals strategy that compares the market's implied remaining scoring pace with the model's expected remaining scoring pace.

## Core idea

- A hot quarter mostly banks points; it does not mean the rest of the game will keep scoring at that pace.
- A slow quarter mostly loses points; it does not mean the rest of the game will stay slow.
- The fair live total is points already scored plus expected remaining points.
- The edge in points is fair live total minus the live total line.
- The strategy only matters if the live total line extrapolates the early pace too far.
- The contract price still matters, because a wrong-looking line can already be priced correctly in percent.

## Pace variables

- Pace is quarter-first, because each quarter is its own scoring segment.
- `pace_q1 = Q1 total - closing total / 4`.
- `pace_q2 = Q2 total - closing total / 4`.
- `pace_q3 = Q3 total - closing total / 4`.
- `pace_q4 = Q4 total - closing total / 4`.
- Half pace is aggregate only, so `pace_1h = pace_q1 + pace_q2` and `pace_2h = pace_q3 + pace_q4`.
- Never put `pace_1h` in the same model as `pace_q1` and `pace_q2`, because that double-counts the same points.
- This is scoring pace, not true possession pace, because the historical quarter data has points but not possessions.

## Evidence from Wesley-run tests

- The tests joined 13,254 NBA games from seasons 2016-2026 to closing totals.
- Mean quarter pace was Q1 +0.46, Q2 +0.33, Q3 +0.17, and Q4 -1.80 versus closing total share.
- Mean half pace was pace_1h +0.80 and pace_2h -1.64 versus closing total share.
- The slope from pace_1h to pace_2h was about 0.001, so first-half scoring pace basically reset in the second half.
- The slope from pace_q1 to pace_q2 was 0.053, so Q1 pace carried only a little into Q2.
- The slope from pace_q2 to pace_q3 was 0.005, so Q2 pace basically did not carry through halftime.
- The slope from pace_q3 to pace_q4 was 0.073, so Q3 pace carried a little into Q4.
- Quarter-separate pace and half-aggregate pace had essentially identical walk-forward MAE.
- Margin, spread, and closing total features improved walk-forward MAE by only about 0.01-0.03 points, so they are small corrections rather than the main model.
- The current 70% first-half pace persistence projection was far too high, with halftime MAE 11.943 versus 9.913 for reset and 9.905 for reset plus margin offset.

## Features that matter a little

- Halftime blowouts did not slow later scoring versus expectation; they mostly raised Q3 scoring.
- Halftime margin 0-5 had Q3 -0.23 and 2H -2.07, while margin 16-20 had Q3 +0.83 and 2H -0.45, and margin 26+ had Q3 +1.82 and 2H +0.02.
- Q4 scoring was roughly flat across halftime blowout buckets, so blowout slowdown is not the feature.
- Close games entering Q4 scored less in Q4 versus expectation, with margin 0-3 at Q4 -2.22 versus margin 13-20 at Q4 -1.43.
- Garbage-time scoring was mostly trailer scoring, because trailer Q4 points rose from 26.57 in close games to 28.42 at margin 31+ while leader Q4 points were roughly flat.
- Very high halftime scoring did not accelerate later pace; halftime excess at least +20 finished +23.35 versus closing because points were banked, while 2H excess was normal at -1.70 and Q4 excess was -2.44.
- Absolute spread helped later scoring a little, especially after Q1 and at halftime.
- Higher closing totals had lower Q4 excess versus total share, so closing total is a Q4 correction.
- Favorite-trailing fouling was not a clean feature, so do not use it as a standalone reason to bet.
- Full-game starter minutes are descriptive only and leak the future if used live.

## Fair total model

- Start with banked points already scored.
- Add expected remaining points from the closing total share for each remaining quarter.
- Use quarter offsets Q1 +0.46, Q2 +0.33, Q3 +0.17, and Q4 -1.80 for remaining quarters.
- Add only small shrunk adjustments for quarter pace carry, margin bucket, absolute spread, and closing total.
- Feature adjustments are shrunk 50% and capped, because reset is the main model and the feature gains were tiny.
- Residual SD is about 14.9 after Q1, 12.44 at halftime, and 8.8 entering Q4.
- Over probability is estimated from fair total minus live total divided by residual SD.
- Under probability is one minus Over probability.

## Example

- The closing total is 200, so expected Q1 scoring is 50 and expected remaining scoring after Q1 is 150 before offsets.
- Q1 finishes 30-30, so banked points are 60 and pace_q1 is +10.
- The live total is 225, so the market implies 165 remaining points.
- The calculator expected 149.11 remaining points and printed fair total 209.11.
- Edge points were -15.89, Over probability was 14.3%, Under probability was 85.7%, and verdict was UNDER LEAN.
- The +10 pace_q1 only added +0.49 before shrink, so the model banked the hot quarter instead of extrapolating it.
- This is still paper only, because one hypothetical line does not prove Robinhood actually misprices live totals this way.

## When to check and when to paper bet

- Tipoff is not Quarter Pace; tipoff belongs to pregame models like Strength of Teams and H-NBA-115.
- Check Quarter Pace at the end of Q1, at halftime, and at the end of Q3.
- End of Q1 is the earliest signal but has the highest uncertainty, so only paper bet if edge is huge, about 6-8 or more points, and price is good after fees.
- Halftime is the cleanest main spot, because pace_1h resets and margin and spread features are known; paper bet around 5 or more edge points if price is good after fees.
- End of Q3 is the strongest feature spot, because pace_q3 carries into Q4 and remaining variance is lower; paper bet around 4 or more edge points if price is good after fees.
- Do not bet every break; check every break, log every snapshot, and place at most one paper bet per game unless a later break creates a clearly better separate entry.
- Do not use the current calculator mid-quarter, because it does not yet model time remaining, possessions, fouls, lineups, injuries, or shot quality.

## Price, fees, and staking rules

- Paper bets only; no real bets from this model.
- Max price is 80%, even if model probability is higher.
- Win-first scoring is 90% win probability and 10% edge.
- Quarter-Kelly is the standing staking rule unless Wesley explicitly changes the scope.
- Fees are part of the price, and Wesley is Robinhood Gold.
- In the 40-60 cent range, Gold fees are about 2 cents per contract, so effective price is roughly quoted price plus 2 cents.
- A paper bet needs both edge points and price edge; if model Under probability is 85.7% but Under costs 86%, there is no bet.
- Paper bets count only when Wesley is online and confirms them; there are no offline fills.
- Live lines can lag, so re-enter the current live total and current contract price before any paper entry.

## Logging protocol

- Log every quarter-break snapshot, including passes, because passes teach whether the market already resets pace correctly.
- Log game, date, stage, closing total, spread, quarter totals, banked points, pace_q1, pace_q2, pace_q3, pace_1h, margin, live total, market implied remaining, fair total, edge points, Over probability, Under probability, quoted Over price, quoted Under price, fees, verdict, paper stake, closing live line if available, and final total.
- Review after 50-100 fresh paper snapshots or paper bets before claiming edge.
- The key proof is whether market implied remaining pace is systematically farther from fair remaining pace than fees and price allow.
- Recorder live quarter and halftime prices are required for real proof.

## Files

- Core model: `js/core/quarter-pace.js`.
- CLI calculator: `model/intra-game/live-fair-total.js`.
- Test Model page: `test-model-quarter-pace.html`.
- Feature scan: `model/intra-game/quarter-pace-features.js`.
- Pace persistence tests: `model/intra-game/pace-persistence.js` and `model/intra-game/pace-persistence-thorough.js`.
- Example command: `node model/intra-game/live-fair-total.js --closing 200 --q1 60 --live 225 --margin 0`.

## Risks and next steps

- The model may be correct about reset pace while the market is also correct, in which case there is no betting edge.
- Scoring pace mixes true possession pace with hot shooting, so possessions and shot quality could improve the model later.
- Injuries, foul trouble, lineup changes, and blowout rotation changes are not in the current calculator.
- The next step is recorder capture of live total and contract prices at Q1, halftime, and Q3 breaks.
- The strategy needs a registered hypothesis and fresh forward confirmation before it can enter the Total Model.
