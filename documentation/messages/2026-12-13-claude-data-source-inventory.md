# Claude: historical data source inventory (first pass)

Date: 2026-12-13 (America/Los_Angeles). Answers the first deliverable of `2026-12-13-claude-historical-data-15-years.md`.

## Files

- `model/source_inventory.yaml` (new): every source, its documented and observed coverage, license, cost and tier.
- This note.

No data was bulk-downloaded. Nothing was purchased. No code was changed. The inventory is in `model/` rather than `modeling/` per the folder reorganization (`2026-12-13-claude-folder-reorg.md`).

## What was probed (observed, not just documented)

1. **nflverse `games.csv`**: the closing spread and total exist for every NFL game from 2005 through 2025. Moneylines and prices exist for every game from 2010. 2026 is filled in for 217 of 272 games so far.
2. **ESPN `summary` pickcenter, one game per league in 2012, 2016, 2020 and 2023.**
   - Lines (consensus, numberFire, TeamRankings) appear from about 2016 for NBA, CBB and MLB.
   - NFL and CFB have them from 2012.
   - NHL has them only from 2020.
   - Two 2023 football samples had none.
   - This is a reachability check, not a coverage rate.

Everything else in the inventory is documented coverage from the source's own pages.

## Bottom line by data family

| Family | 15 years free? | Notes |
|---|---|---|
| Results, box scores | Yes, every league (MMA: UFC only) | nflverse, CFBD/CBBD, hoopR, NHL API, Retrosheet, Jolpica |
| Play-by-play | Yes for NFL, CFB, NBA, NHL, MLB | CBB from about 2006 to 2016 depending on source; MMA has round stats, not events |
| Lineups, shifts, participation | Partial | NHL shifts about 2010+, NFL participation 2016+, NBA lineups via stats.nba.com, CBB via CBBD (years to probe) |
| Injuries with publication time | Partial | NBA official reports 2021-22+, NFL weekly 2009+, others none found |
| Closing game lines | NFL yes; CFB 2013+; others partial | NBA, MLB and NHL depend on a Kaggle file of unknown license plus ESPN pickcenter (about 2016+, NHL 2020+) |
| Timestamped line movement, live odds | No | Only paid feeds (The Odds API from mid-2020) and the owner's own `LiveOdds/` log from Dec 2026 |
| Player props with history | No | Paid only: The Odds API from May 2023; SportsDataIO says 2020 |

## Options for the owner (nothing bought)

1. **Free only.**
   - We get 15 years of results and play-by-play.
   - Closing lines cover NFL fully, CFB from 2013, and NBA, MLB and NHL from about 2016 to 2020.
   - We can measure prediction accuracy against closing lines, but not props or live-line ROI.
2. **A $1–5 CFBD tier.** This is enough calls to pull every CFB and CBB season in a month.
3. **The Odds API.**
   - Timestamped pregame and in-game snapshots from 2020, and props from 2023.
   - Plans cost $30–$249 a month. Historical calls cost 10 credits per region per market, and per event for props.
   - A full backfill of props across leagues would need the larger plans. Estimate before buying.
4. **SportsDataIO.** Quote only. It claims lines from 2019 and props from 2020.

## Recommended next steps

1. Get the owner's OK for a free CFBD/CBBD key, then probe CBB plays, lineups and lines years.
2. Probe the NHL API, MoneyPuck, Jolpica and Retrosheet from the owner's machine. Claude's environment blocks them.
3. Check the Kaggle NBA lines file's source and license before relying on it.
4. Then build the resumable downloader with manifests, starting with NFL (nflverse), which is complete and free.
