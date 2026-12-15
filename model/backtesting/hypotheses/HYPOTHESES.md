# NBA hypotheses — the table

The NBA model is a stack of hypotheses. Each row: what we believe in plain words, the exact claim a backtest can verify or rebuke, and the verdict so far. Only **Confirmed** rows enter the model.

| ID | In plain words | Exact claim | Market | Verdict | Result |
|---|---|---|---|---|---|
| H-NBA-001 | Our totals formula spots when the opening total is wrong; the line moves our way by tip-off. | The unfitted prior-weight correction predicts opening-to-closing total movement (CLV > 0) on unseen games | total, pregame open | ✅ Confirmed | CLV +0.93 pts, n=261 |
| H-NBA-002 | A team that rested 2+ more days than its opponent covers the spread more often. | A team with 2+ more rest days than its opponent outperforms the closing spread | spread, pregame | ⏳ Draft — awaiting Wesley | — |
| H-NBA-003 | Teams playing their second game in two nights score less; games go under. | Teams on the second night of a back-to-back score below their team total / game total goes under more often | total, pregame | ⏳ Draft — awaiting Wesley | — |
| H-NBA-004 | How two teams' speeds combine predicts game pace better than just averaging them. | Game pace is better predicted by the interaction of both teams' paces than by their average | total, pregame | ⏳ Draft — awaiting Wesley | — |
| H-NBA-005 | Some arenas help the home team more than others; one league-wide home edge is too crude. | Per-team home-court adjustment beats a single league-wide home advantage out of sample | moneyline/spread, pregame | ⏳ Draft — awaiting Wesley | — |
| H-NBA-006 | Our live win % is too confident early in games, even after the calibration patch. | Live win % in Q1/Q2 is overconfident (calibration slope < 1) even after D-021 | live moneyline | ⏳ Draft — awaiting Wesley | — |
| H-NBA-007 | When a star is ruled out, the opening line does not move enough. | When a high-usage player is ruled out, the line move from open to close understates the true impact | spread, pregame open | ⏳ Draft — awaiting Wesley | — |
| H-NBA-008 | Teams shooting unusually hot from three cool off; bet against them. | Teams shooting far above their 3P% over the last 5 games regress, and the market under-adjusts | spread, pregame | ⏳ Draft — awaiting Wesley | — |
| H-NBA-009 | Teams that just blew someone out come out flat next game. | Teams that won by 20+ last game underperform the spread next game | spread, pregame | ⏳ Draft — awaiting Wesley | — |
| H-NBA-010 | Opening totals are set too low when both teams play fast. | Opening totals for top-quartile pace matchups move up to the close more than average | total, pregame open | ⏳ Draft — awaiting Wesley | — |

Reports: `model/backtesting/results/hypotheses/H-NBA-NNN.md` (one tiny report per hypothesis, every season shown). Registry: `model/backtesting/hypotheses/registry.json`.
