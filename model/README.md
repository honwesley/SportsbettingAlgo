# model/

Everything for the betting model that isn't the website. The site's live model stays in `js/core/model.js`.

- `backtesting/`: the model plans and specs, and the 15-game-per-league baseline (`run-15-game-baseline.js`).
- `source_inventory.yaml`: every historical data source checked so far, with coverage, license and cost. Free sources only.
- `ingest/`: downloaders. Each file goes to `data/raw/<source>/<sport>/<season>/` and is recorded in `data/manifests/<source>.jsonl` (URL, time, bytes, sha256). `data/` stays on this Mac and isn't uploaded.
  - `fetch.js`: the shared downloader. It's resumable, skips files it already has, retries with backoff, and never overwrites a raw file (old copies go to `versions/`).
  - `nflverse.js`: NFL from nflverse. Schedules with closing spread, total and moneyline; play-by-play, injuries, rosters, depth charts, snap counts, participation. 2011 to now, about 1 GB.
  - `coverage-nfl.js`: writes `reports/nfl-coverage.md`, what the download holds season by season.
- `reports/`: coverage reports.

```
node model/ingest/nflverse.js            # download (run again any time to pick up new weeks)
node model/ingest/coverage-nfl.js        # what you have
node test/ingest.test.js                 # tests
```
