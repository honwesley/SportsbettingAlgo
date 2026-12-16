# Line Move

**Classification: Pregame strategy.** Paper only.

Predict which way an NBA total moves between the opener and the close, and how far. Built on the six
hypotheses that move with the line (H-NBA-001, 011, 012, 019, 115, 1153): pace, efficiency vs the opener,
back-to-backs, 3pt luck, O/U form, free-throw rate, altitude, tanking. `missing_sum` is left out (box-score leak).

## Backtest (walk-forward by month, 2,512 games, Jan 2025 to Dec 2026)

| Predicted move | Games | Moved your way | No move | Against | Avg move | Moved 2+ your way |
|---|---|---|---|---|---|---|
| 1+ pts | 975 | 55.7% | 13.2% | 31.1% | +0.91 | 41.9% |
| 1.5+ pts | 514 | 57.4% | 13.4% | 29.2% | +1.14 | 43.8% |
| 2+ pts | 244 | 57.0% | 14.3% | 28.7% | +1.24 | 45.9% |

- The direction call is real: out-of-sample correlation 0.20 between predicted and actual move.
- **Hold vs middle** (52c per leg all-in): at 1.5+ pts, holding leg 1 returned +5.1%; adding the middle at 2+
  returned +0.2%. At 2+ pts: hold +14.3% (244 games, small), middle at 2+ +4.3%. Middles hit 6-12% of hedged games.
- Why the middle costs money: leg 2 is bet at the closing number, which is about a fair coin minus fees. The
  profit is leg 1 beating the opener; the middle only trades some of it for smaller swings.

## Rules

1. Run daily after the data refresh: `node tools/line-move-picks.js` → `line-move-picks.json`.
2. Leg 1 only when the predicted move is 1.5+ pts and the line hasn't already moved your way. Earlier is better.
3. Optional middle once the line moved 2+ pts your way (window = the two numbers). Expect it to lower ROI.
4. Price cap 80%, quarter-Kelly, Gold fees counted. Log fills in `Logs/mod/line-move.json`.
5. The "opener" is the first DraftKings line the recorder saw; Robinhood's early price may differ. Forward-test
   50-100 paper entries before real money.
