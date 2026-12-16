# The three models, and the combined one

Run 2026-12-16T10:43Z by `model/combined/combine.js`. Graded seasons 2019-20 to 2026-27, every model fit only on earlier seasons.

## Pregame (tip-off): 9288 games

| Model | MAE final total | Leans 2+ pts: bets, win %, ROI RH 50c | Leans 3+ pts: bets, win %, ROI RH 50c |
|---|---|---|---|
| closing total | 14.336 | 0, -, - | 0, -, - |
| HYP (hypotheses ML) | 14.336 | 1000, 51.7%, -0.6% | 214, 53.7%, 3.3% |
| SOT (Strength of Teams) | 14.319 | 1644, 55.0%, 5.7% | 296, 58.4%, 12.4% |
| STACK (linear) | 14.337 | 1262, 53.9%, 3.6% | 132, 61.4%, 18.0% |
| NN (6-unit net) | 14.334 | 1303, 53.4%, 2.7% | 216, 52.8%, 1.5% |

Linear stack weights on all graded games (Pregame (tip-off)): pace 0.000, hyp 0.362, sot 0.584, close -0.0095, intercept 2.38

## End of Q1: 9288 games

| Model | MAE final total | Leans 2+ pts: bets, win %, ROI RH 50c | Leans 3+ pts: bets, win %, ROI RH 50c |
|---|---|---|---|
| closing total | 14.336 | n/a (no historical live lines) | n/a (no historical live lines) |
| pace resets (banked + close share) | 12.546 | n/a (no historical live lines) | n/a (no historical live lines) |
| Quarter Pace now (js/core) | 12.537 | n/a (no historical live lines) | n/a (no historical live lines) |
| PACE refit | 12.531 | n/a (no historical live lines) | n/a (no historical live lines) |
| HYP (hypotheses ML) | 14.336 | n/a (no historical live lines) | n/a (no historical live lines) |
| SOT (Strength of Teams) | 14.319 | n/a (no historical live lines) | n/a (no historical live lines) |
| STACK (linear) | 12.577 | n/a (no historical live lines) | n/a (no historical live lines) |
| NN (6-unit net) | 12.595 | n/a (no historical live lines) | n/a (no historical live lines) |

Linear stack weights on all graded games (End of Q1): pace 0.991, hyp 0.031, sot 0.308, close 0.0209, intercept -4.65

## Halftime: 9288 games

| Model | MAE final total | Leans 2+ pts: bets, win %, ROI RH 50c | Leans 3+ pts: bets, win %, ROI RH 50c |
|---|---|---|---|
| closing total | 14.336 | n/a (no historical live lines) | n/a (no historical live lines) |
| pace resets (banked + close share) | 10.619 | n/a (no historical live lines) | n/a (no historical live lines) |
| Quarter Pace now (js/core) | 10.614 | n/a (no historical live lines) | n/a (no historical live lines) |
| PACE refit | 10.601 | n/a (no historical live lines) | n/a (no historical live lines) |
| HYP (hypotheses ML) | 14.336 | n/a (no historical live lines) | n/a (no historical live lines) |
| SOT (Strength of Teams) | 14.319 | n/a (no historical live lines) | n/a (no historical live lines) |
| STACK (linear) | 10.630 | n/a (no historical live lines) | n/a (no historical live lines) |
| NN (6-unit net) | 10.649 | n/a (no historical live lines) | n/a (no historical live lines) |

Linear stack weights on all graded games (Halftime): pace 0.988, hyp 0.135, sot 0.101, close 0.0306, intercept -6.44

## End of Q3: 9288 games

| Model | MAE final total | Leans 2+ pts: bets, win %, ROI RH 50c | Leans 3+ pts: bets, win %, ROI RH 50c |
|---|---|---|---|
| closing total | 14.336 | n/a (no historical live lines) | n/a (no historical live lines) |
| pace resets (banked + close share) | 7.922 | n/a (no historical live lines) | n/a (no historical live lines) |
| Quarter Pace now (js/core) | 7.816 | n/a (no historical live lines) | n/a (no historical live lines) |
| PACE refit | 7.850 | n/a (no historical live lines) | n/a (no historical live lines) |
| HYP (hypotheses ML) | 14.336 | n/a (no historical live lines) | n/a (no historical live lines) |
| SOT (Strength of Teams) | 14.319 | n/a (no historical live lines) | n/a (no historical live lines) |
| STACK (linear) | 7.883 | n/a (no historical live lines) | n/a (no historical live lines) |
| NN (6-unit net) | 7.904 | n/a (no historical live lines) | n/a (no historical live lines) |

Linear stack weights on all graded games (End of Q3): pace 0.988, hyp 0.113, sot -0.003, close 0.0235, intercept -5.30

## Forward test on recorded live lines (model/intra-game/quarter-pace-data)

Only clean breaks count (the recorder was running across the break). Fair total = current Quarter Pace calculator (js/core/quarter-pace.js).

| Day | Game | Break | Clean | Live total | Fair | Edge | Verdict | Final | Result |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-13 | Pelicans @ Kings | endQ1 | no | 220.5 | - | - | MISSED (recorder was not running) | 232 | - |
| 2026-12-13 | Pelicans @ Kings | halftime | no | 220.5 | - | - | MISSED (recorder was not running) | 232 | - |
| 2026-12-13 | Pelicans @ Kings | endQ3 | no | 220.5 | - | - | MISSED (recorder was not running) | 232 | - |
| 2026-12-14 | Wizards @ Celtics | endQ1 | no | 234.5 | - | - | MISSED (recorder was not running) | 237 | - |
| 2026-12-14 | Wizards @ Celtics | halftime | no | 234.5 | - | - | MISSED (recorder was not running) | 237 | - |
| 2026-12-14 | Wizards @ Celtics | endQ3 | no | 234.5 | - | - | MISSED (recorder was not running) | 237 | - |
| 2026-12-14 | Bucks @ Mavericks | endQ1 | no | 216.5 | - | - | MISSED (recorder was not running) | 223 | - |
| 2026-12-14 | Bucks @ Mavericks | halftime | no | 216.5 | - | - | MISSED (recorder was not running) | 223 | - |
| 2026-12-14 | Bucks @ Mavericks | endQ3 | yes | 216.5 | 220.08 | +3.58 | PASS | 223 | - |
| 2026-12-14 | Heat @ Bulls | endQ1 | no | 239.5 | - | - | MISSED (recorder was not running) | 245 | - |
| 2026-12-14 | Heat @ Bulls | halftime | no | 239.5 | - | - | MISSED (recorder was not running) | 245 | - |
| 2026-12-14 | Heat @ Bulls | endQ3 | yes | 247.5 | 248.85 | +1.35 | PASS | 245 | - |
| 2026-12-14 | Warriors @ Grizzlies | endQ1 | no | 248.5 | - | - | MISSED (recorder was not running) | 264 | - |
| 2026-12-14 | Warriors @ Grizzlies | halftime | no | 248.5 | - | - | MISSED (recorder was not running) | 264 | - |
| 2026-12-14 | Warriors @ Grizzlies | endQ3 | yes | 256.5 | 253.26 | -3.24 | PASS | 264 | - |
| 2026-12-14 | Knicks @ Rockets | endQ1 | no | 215.5 | - | - | MISSED (recorder was not running) | 220 | - |
| 2026-12-14 | Knicks @ Rockets | halftime | yes | 217.5 | 216.22 | -1.28 | PASS | 220 | - |
| 2026-12-14 | Knicks @ Rockets | endQ3 | yes | 218.5 | 223.37 | +4.87 | OVER PAPER | 220 | WIN |
| 2026-12-14 | Hawks @ Suns | endQ1 | no | 224.5 | - | - | MISSED (recorder was not running) | 230 | - |
| 2026-12-14 | Hawks @ Suns | halftime | yes | 230.5 | 231.25 | +0.75 | PASS | 230 | - |
| 2026-12-14 | Hawks @ Suns | endQ3 | yes | 234.5 | 236.23 | +1.73 | PASS | 230 | - |
| 2026-12-14 | Timberwolves @ Jazz | endQ1 | no | 230.5 | - | - | MISSED (recorder was not running) | 234 | - |
| 2026-12-14 | Timberwolves @ Jazz | halftime | yes | 219.5 | 216.11 | -3.39 | PASS | 234 | - |
| 2026-12-14 | Timberwolves @ Jazz | endQ3 | yes | 219.5 | 222.25 | +2.75 | PASS | 234 | - |
| 2026-12-14 | Pelicans @ Lakers | endQ1 | yes | 230.5 | 225.83 | -4.67 | PASS | 214 | - |
| 2026-12-14 | Pelicans @ Lakers | halftime | yes | 222.5 | 222.99 | +0.49 | PASS | 214 | - |
| 2026-12-14 | Pelicans @ Lakers | endQ3 | yes | 219.5 | 214.02 | -5.48 | UNDER PAPER | 214 | WIN |
| 2026-12-15 | Spurs @ Cavaliers | endQ1 | yes | 230.5 | 234.15 | +3.65 | PASS | 230 | - |
| 2026-12-15 | Spurs @ Cavaliers | halftime | no | 228.5 | - | - | MISSED (recorder gap 63 min) | 230 | - |
| 2026-12-15 | Spurs @ Cavaliers | endQ3 | yes | 230.5 | 229.98 | -0.52 | PASS | 230 | - |
| 2026-12-15 | Nuggets @ Trail Blazers | endQ1 | yes | 225.5 | 223.58 | -1.92 | PASS | missing | - |
| 2026-12-15 | Nuggets @ Trail Blazers | halftime | yes | 220.5 | 216.21 | -4.29 | PASS | missing | - |

Clean breaks with a final score: 14. Direction of the model's lean (any size) won 6/14. Breaks past the bet threshold: 2. This is far too few to say anything yet; about 300+ clean breaks are needed to see a 3-point edge.
