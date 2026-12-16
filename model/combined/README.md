# Combined NBA totals model (Quarter Pace + hypotheses ML + Strength of Teams)

Paper only. Built 2026-12-16 by Claude for Wesley. Nothing here changes the site or Mod picks; the three
individual models stay as they are. Every number below is walk-forward: each season is predicted by a model
fit only on earlier seasons, and graded against the closing total (or the opener where it says so).

## Run (Mac, from the repo folder)

```bash
cd ~/Documents/SportbettingAlgo
node model/intra-game/quarter-break-check.js --backfill   # rebuild the Quarter Pace dataset from every LiveOdds day (seconds)
node model/combined/hypotheses-13.js                      # Muse's 13 hypotheses, one at a time (seconds)
node model/combined/weights-ml.js                         # ML factor weights, ridge + small neural net (under a minute)
node model/combined/combine.js                            # the three models, stacking + neural net, forward test (under a minute)
```

Outputs: `results/hypotheses-13.md`, `results/weights-ml.md`, `results/combine.md` (plus `.json`), and model
weights in `models/` (`hypotheses-ml.json`, `strength-of-teams-all-games.json`, `combined.json`).
Re-run all four after each new night of games; the live forward test grows with the recorder data.

## Files

- `lib.js` — loads `data/clean/nba/games.csv`, `open_lines.csv`, `data/features/nba.csv` and
  `model/intra-game/quarters.csv`; adds pregame record, rank, tier, streaks and rest from earlier games only.
  Ridge regression, a tiny tanh neural net, Robinhood Gold fee math (50c contract costs 52c all-in).
- `hypotheses-13.js` — one bet rule per hypothesis, graded at the close, at the open, and by CLV.
- `weights-ml.js` — lets the data set the factor weights (closing-line and opening-line versions).
- `combine.js` — PACE / HYP / SOT base models, linear stack and 6-unit neural net on their out-of-fold
  predictions, MAE at tip / end Q1 / half / end Q3, and the forward test on recorded live lines.

## Leakage guards

- Features come from games before the tip only (records, ranks and streaks update after each day's games).
- `missing_sum` is built from who actually sat in the box score. It is a leak against the opening line and is
  left out of the opening-line model.
- `eff_total_gap` is stored against the closing total; for the opener it is re-based so it never sees the close.
- Stacking uses only out-of-fold base predictions; the stacker itself is also walk-forward.
- Historical data has no live lines, so live stages are judged on MAE; the only bettable live test is the
  recorder forward test (`model/intra-game/quarter-pace-data/`).

## What the first run found (2026-12-16)

- **Muse's 13 hypotheses:** none beats the closing total by enough to survive testing 16 rules at once.
  Six of them (H-NBA-001, 011, 012, 019, 115, 1153) do move with the line from open to close (real CLV),
  so they are only worth anything if you can bet at or near the opener. H-NBA-018 (missing players) is a
  box-score leak. Streaks (108, 109), playoff rest (023) and altitude (110) show no edge.
- **ML weights:** against the close, the factor model is noise (out-of-sample correlation 0.03). Against the
  opener it is weak but positive: 55.8% at |lean| >= 2 (405 bets, 2025-26 on), CLV +0.92 pts.
- **Strength of Teams, all games:** the strongest single model. 55.0% vs the close at |lean| >= 2
  (1,644 bets, 2019-20 to 2026-27), above 50% every season; 53.7% in 2023-24 on. That is a thin edge:
  the 95% interval reaches down to about 52.5%, right at breakeven.
- **Combining:** the linear stack and the 6-unit neural net did not beat the best single model at any stage.
  Pregame, SOT alone wins; in-game, the current Quarter Pace calculator is already as good as a refit, and
  adding the pregame models makes it slightly worse. So the "combined model" is a decision by time of bet,
  not one network: opener -> hypotheses ML (open version), tip -> Strength of Teams, in-game -> Quarter Pace.
- **Live forward test:** 16 clean recorded breaks so far, 2 bets (both won). Far too few; it needs a few
  hundred clean breaks before it can say anything.
