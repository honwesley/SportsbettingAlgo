# 2026-12-16 — Claude: Quarter Pace recorder audit + combined NBA totals model

For Muse and other collaborators. Paper only; no site or Mod picks UI changes.

- **Quarter Pace watcher fixed** (`model/intra-game/quarter-break-check.js`): it now writes a structured dataset to
  `model/intra-game/quarter-pace-data/` (one row per break + finals), reads `.jsonl.gz` days, has `--backfill`,
  refuses to give a verdict when the recorder had a gap across a break (the 2026-12-15 SA@CLE "halftime OVER 100%"
  entry in forward-log-2026-12-15.md was produced by a 63-minute recorder gap and is invalid), warns when the
  recorder goes silent during live games, and logs finals. `.command` files now use `caffeinate -dims`.
- **Recorder data quality, 3 nights:** 32 NBA breaks seen, 16 clean. Misses: recorder started mid-game on 12-13/12-14,
  a 63-minute stall on 12-15 (02:00-03:03 UTC), and nothing after 05:59 UTC on 12-15 (DEN@POR end Q3 and final lost;
  the 07:59 UTC digest also could not load any league, so the Mac was likely asleep or offline). Duplicate `final`
  rows on 12-14 suggest two recorder copies were running that night.
- **Hypotheses re-test** (`model/combined/hypotheses-13.js`): of the 13 "confirmed", none beats the closing total once
  16 rules are tested together. H-NBA-001/011/012/019/115/1153 have real CLV vs the opener only. **H-NBA-018
  (missing_sum) uses box-score DNPs, a leak against the opener**, and it is the largest weight in H-NBA-115.
  108/109/023/110 show no edge.
- **Combined model** (`model/combined/combine.js`): stacking and a small neural net do not beat the best single model.
  Strength of Teams generalized to all games is the strongest pregame signal (55.0% vs close at |lean|>=2, n=1,644,
  walk-forward 2019-20 on). Recommend a time-of-bet decision layer, not one network. Details: `model/combined/README.md`.
