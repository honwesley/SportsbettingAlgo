# Intra-Game / Interscore Model (Wesley redirect 2026-12-15)

Model how score state changes the rest of the game, quarter by quarter.
Not pregame aspect NN — live dynamics.

## Hypotheses (register, D-024)
- **H-NBA-INTRA-1**: Halftime blowout margin → 2H total below 1H pace
  projection (2H pts < 1H pts), effect grows with margin bucket.
- **H-NBA-INTRA-2 (mediation)**: Blowout → starters fewer total minutes
  (starter-minutes proxy falls) → lower 2H scoring. Mechanism, not just corr.
- **H-NBA-INTRA-3**: Q3/Q4 scoring by halftime margin bucket: Q4 drop
  largest in 21+ (garbage time), Q3 smaller (starters still start 2H).
- **H-NBA-INTRA-4 (garbage time)**: 21+ at half → Q4 total lowest vs pace,
  bench-heavy, pace/efficiency fall.
- **H-NBA-INTRA-5 (fouling endgame)**: Close at half (0–5) → Q4/2H total
  above pace projection (intentional fouls, FTs, timeouts stop clock).

## Data available (inspected 2026-12-15)
- `data/raw/espn/nba/<2016-2026>/summary/*.json.gz` — ESPN summaries.
  Period scores in header competitors `linescores`; full-game boxscore
  players (starter, MIN). **No half/quarter player splits** in boxscore.
- `data/clean/nba/games.csv` — final scores, spread/total line, no quarters.
- `data/clean/nba/player_stats.csv` — full-game starter minutes/pts only.
- Starter-minutes proxy = mean full-game MIN of starters (both teams).
  True 2H starter minutes would need play-by-play substitution parsing
  (plays array in summaries) — future step, documented not faked.

## No leakage (live use)
Features only up to halftime: Q1/Q2 scores, halftime margin/total,
pregame line. Outcomes: Q3, Q4, 2H, final. Never use final/2H info
as feature. Starter full-game minutes is outcome/mediation check only,
never a live feature.

## Run (Mac)
```bash
cd ~/Documents/SportbettingAlgo
node model/intra-game/build-quarter-data.js
node model/intra-game/analyze-blowout.js
```
Outputs `quarters.csv` + bucket table. Verdict per hypothesis in report;
Confirmed only via threshold/live-price test later, paper only.
