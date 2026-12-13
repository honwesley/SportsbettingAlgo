# Claude: NFL historical data downloader (free sources)

Date: 2026-12-13 (America/Los_Angeles). Owner decision: **free sources only, never paid feeds.**

## Completed

- `model/ingest/fetch.js` (new): shared downloader.
  - Writes to a temporary file, then renames.
  - Records one sha256 manifest line per file in `data/manifests/<source>.jsonl`, with the fields from the 15-year task's manifest contract.
  - Skips files it already has with a matching checksum.
  - Refetches the current season. Unchanged files are not re-recorded; changed ones keep the old copy under `versions/`.
  - Retries 5xx/429 with exponential backoff and jitter, and records 404 as `missing`.
- `model/ingest/nflverse.js` (new): NFL 2011 through the current season.
  - Data: games.csv (results plus closing spread, total, moneylines and prices), play-by-play, injuries, weekly rosters, depth charts, snap counts and participation.
  - Each family starts at its first published season.
- `model/ingest/coverage-nfl.js` (new): writes `model/reports/nfl-coverage.md`.
- `model/reports/nfl-coverage.md` (new): generated from a full download made in Claude's environment. It is about 1 GB, and it was not copied to the owner's Mac. The owner should run the downloader once.
- `model/README.md` (new), `test/ingest.test.js` (new; 20 test files now), `.gitignore` (adds `data/`), `README.md` (file table).

## Observed coverage (full download, 2026-12-13)

- Every season 2011–2025: 100% of games have a closing spread, total, moneyline and prices, and every finished game has play-by-play.
- Play-by-play runs about 47–50k plays a season.
- 2026: 203 of 272 games are finished; lines cover 82% of the schedule (unplayed late-season games have none yet).
- Snap counts are documented from 2012, but the 2012 file is empty; data starts in 2013.
- Participation covers 2016–2025; 2026 is not published yet (404).
- Depth charts change format in 2025–2026 (550k–900k rows versus about 38k before). That needs handling at normalization.
- Lines are a single consensus closing number with no observation time. Fine for closing-line comparisons, but not for line movement.

## Not done

- No normalization or canonical tables yet; raw files only.
- Other leagues are next, in order:
  - CFB/CBB need the owner's free CFBD key.
  - NBA from hoopR/ESPN.
  - NHL API and MoneyPuck.
  - MLB from Retrosheet/MLB Stats API.
