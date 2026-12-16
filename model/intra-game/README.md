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

## Quarter Pace recorder data (audited 2026-12-16)
Two things run full time: the odds recorder (`run-live-odds-recorder.command` → `tools/record-picks.js`, writes
`LiveOdds/YYYY-MM-DD.jsonl`, packed to `.jsonl.gz` after midnight PT) and the Quarter Pace watcher
(`run-quarter-pace-watch.command` → `quarter-break-check.js --watch`, reads LiveOdds every 30s).
- **The dataset:** `model/intra-game/quarter-pace-data/YYYY-MM-DD.jsonl`, one line per game per break (endQ1,
  halftime, endQ3: score, banked points, quarter totals, live total and prices, closing total, spread, fair
  total, edge, verdict, `clean` flag) plus a `final` line per game. Human log: `forward-log-YYYY-MM-DD.md`.
- `.quarter-pace-watch-*.json` are only "already logged" flags (gitignored), not data.
- Rebuild everything from the archive at any time: `node model/intra-game/quarter-break-check.js --backfill`.
- A break counts only if the recorder was running across it (`clean:true`). Before the 2026-12-16 fix, a 63-minute
  recorder gap during SA@CLE made the watcher log a fake halftime (fair 280.8, OVER at 100%); unclean breaks now get
  no fair total or verdict. Model/forward test: `model/combined/` (see its README).
