# Team Scoring

Season-to-date (pregame, no leakage, min 10 games each) avg points scored
(PPG) and allowed (PAPG) per team vs the listed/closing total.

- Expected home = (home PPG + away PAPG)/2, expected away likewise.
- `gap = expected total − listed total`.
- Possessions/pace: **not in `data/clean/nba/games.csv`** — skipped; pace
  proxy = (PPG+PAPG)/2 per team. Script auto-uses a pace/possessions column
  if one is ever added.
- Ridge regression walk-forward (test 2021+) predicts `total_diff`
  (actual − closing).

Run: `node wesley-tests/team-scoring/historical.js`
GUI: `test-model-team-scoring.html` (Building Site, Mod).
See ANALYSIS.md — headline: market already prices scoring averages.
