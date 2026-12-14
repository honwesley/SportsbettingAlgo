# Replay harness scale check: site live model, NBA 2026-27 to date (Claude 2, 2026-12-14)

**What this is:** a check that `tools/replay.js` runs at scale, plus a first look at the site's live NBA model (`js/core/model.js` through `SCAN.inputs`, the same call the recorder makes live). It is **not** a market comparison: `Logs/archive/` and `LiveOdds/` don't overlap yet (only one game has live quotes), so the benchmark here is ESPN's own win % that comes in every summary.

**Inputs:** the 437 ESPN NBA summaries already downloaded in `data/raw/espn/nba/2026/summary/`, wrapped in the archive format in a temporary folder (not in the repo). Regular season only (updates from 2026-10-21 UTC): 369 games, 117,886 live updates. Pregame lines from ESPN pickcenter (closing DraftKings) for 368 games, from `LiveOdds/` for 1. Default lab settings (momentum 40, the live default).

**Command (batches of under 3 minutes each, then merged):** `node tools/replay.js --archive <tmp>/archive --odds LiveOdds --to 2026-10-31` (and `--from 2026-11-01 --to 2026-11-25`, `--from 2026-11-26`).

## Who wins (home win probability), every live update

| Forecast | Updates | Games | Brier | Log loss |
|---|---|---|---|---|
| Site live model (momentum 40) | 117,886 | 369 | 0.169 | 0.517 |
| ESPN win % (same updates) | 117,886 | 369 | 0.157 | 0.465 |

By quarter (Brier, model vs ESPN): Q1 0.224 vs 0.209, Q2 0.205 vs 0.188, Q3 0.161 vs 0.149, Q4 0.084 vs 0.080. ESPN is better in every quarter.

## Calibration (site model)

| Predicted | Updates | Mean predicted | Home won |
|---|---|---|---|
| 0-10% | 24,448 | 0.026 | 0.087 |
| 10-20% | 8,694 | 0.148 | 0.294 |
| 20-30% | 7,703 | 0.250 | 0.349 |
| 30-40% | 7,448 | 0.350 | 0.392 |
| 40-50% | 7,695 | 0.451 | 0.465 |
| 50-60% | 7,755 | 0.550 | 0.516 |
| 60-70% | 7,900 | 0.650 | 0.560 |
| 70-80% | 7,827 | 0.751 | 0.635 |
| 80-90% | 9,488 | 0.853 | 0.706 |
| 90-100% | 28,928 | 0.977 | 0.909 |

**Observed:** the live NBA model is overconfident at both ends: when it says about 2.6% the home team still wins 8.7%; when it says about 98% it wins 91%.

**Momentum off (`--mom 0`), Nov 1–25 only (182 games, 55,727 updates):** Brier 0.142 vs 0.145 with momentum 40; ESPN 0.135 on the same updates. Turning momentum off helps a little but doesn't close the gap.

## Data quality the harness reports

- 366 of 367 regular-season games have plays whose ESPN wallclock goes backwards; the harness times each update at the latest wallclock so far, so no play is seen early.
- 67 games have a score that goes down at some point in the play-by-play (ESPN correction or misordered play); kept as ESPN logged it and counted.
- 14 games' play-by-play ends on a different score than the official final (for example the fixture game ends 120-110 in the plays, final 122-110). Labels use the official final.

## Limits

- One season so far, one league, updates from the same game are strongly correlated (369 independent games, not 117,886).
- ESPN's number is a benchmark, not a price you can bet. The model vs market comparison and CLV need the recorder's archive and `LiveOdds/` to fill over the coming days.
- Interpretation (not proven): the overconfidence looks like too small a spread of outcomes late in games (`sdM` scaling) more than momentum. That's a model question for Claude 1, not a harness change.
