# model/

Everything for the betting model that isn't the website. The site's live model stays in `js/core/model.js`.

- `backtesting/`: the model plans and specs, the 15-game-per-league baseline (`run-15-game-baseline.js`), and the backtests on the clean game tables with their results in `backtesting/results/`:
  - `v5-current-model.js`: the site's current model against 15 seasons of closing lines. It matches the market exactly (it's built on the line), and its edge is not proven.
  - `v6-elo-model.js`: Elo ratings plus a fitted margin model that doesn't see the line. It's worse than the market, with no signal beyond the line.
  - `v6.1-market-plus.js`: the market line plus a feature correction. Two leads, NFL totals and college spreads, not yet confirmed.
  - `v6.2-confirm.js`: a pre-registered test of those two leads at opening lines. NFL totals confirmed (barely); college spreads not proven. Live paper tracking: `tools/paper-v62.js`, `tools/paper-daily.js`, `tools/install-paper.sh`.
- `ratings/elo.js`: team Elo ratings from earlier games only (v6).
- `features/` (v6.1): pregame feature tables `data/features/<sport>.csv` (efficiency, rest, QB, injuries, talent).
- `source_inventory.yaml`: every historical data source checked so far, with coverage, license and cost. Free sources only.
- `ingest/`: downloaders. Each file goes to `data/raw/<source>/<sport>/<season>/` and is recorded in `data/manifests/<source>.jsonl` (URL, time, bytes, sha256). `data/` stays on this Mac and isn't uploaded.
  - `fetch.js`: the shared downloader. It's resumable, skips files it already has, retries with backoff, and never overwrites a raw file (old copies go to `versions/`).
  - `nflverse.js`: NFL from nflverse. Schedules with closing spread, total and moneyline; play-by-play, injuries, rosters, depth charts, snap counts, participation. 2011 to now, about 1 GB.
  - `coverage-nfl.js`: writes `reports/nfl-coverage.md`, what the download holds season by season.
  - `hoopr.js`: NBA and men's college basketball from the sportsdataverse (hoopR) releases. Play-by-play, player and team box scores, schedules, one parquet file per season, 2012 to now. NBA is about 400 MB; college is about 100 MB a season.
  - `nhl.js`: NHL from the league's own API (schedule, play-by-play and shift charts per game, stored gzipped) plus MoneyPuck shot files. About 2,900 requests a season, so a full run takes hours.
  - `retrosheet.js`: MLB play-by-play (regular season and postseason) and game logs from Retrosheet, 2011 to now. Retrosheet's notice must travel with anything built from it (it's in the file).
  - `espn-odds.js`: ESPN game summaries for the pregame lines in them (spread, total, moneyline), any league. Lines start about 2016 (NHL about 2020). Thousands of requests a season.
  - `cfbd.js`: college football from CollegeFootballData with the free key. Per season: games, betting lines, advanced game stats, EPA by game, drives, pregame win probabilities, SP+/Elo/SRS/FPI (end-of-season, so they leak if used on that same season), recruiting, talent, FBS teams; then play-by-play week by week. 2011 to now is about 500 calls; it checks the free 1,000-a-month limit first and leaves the rest for next month.
  - `keys.js`: free API keys (CollegeFootballData so far). Keys live in `~/.sports-algo/<name>.key`, outside this project, so they never reach GitHub. `node model/ingest/keys.js check cfbd` tests one.
  - `espn-core-odds.js`: ESPN's per-game odds records, kept for OPENING lines (NFL about 2014–2016 and 2023 on; nflverse has none). `--sport nfl|cfb`.
  - `cli.js`: shared `--from --to --only --sport --dry --pause` handling.
- `build/`: turns raw downloads into one clean game table per league, `data/clean/<sport>/games.csv`, following `contracts/games.md` (every column is PREGAME or RESULT).
  - `common.js`: the column list, result columns, validation, CSV, coverage report.
  - `nfl.js`, `cfb.js`: the NFL and college football tables (scores plus closing lines). Each also writes `reports/<sport>-games.md`.
  - `features.js`: the first pregame features (each team's form so far), built only from games that finished before kickoff. `test/leakage.test.js` proves no later result can move them.
- `contracts/games.md`: the game-table rules and the known leakage traps in the raw data.
- `reports/`: coverage reports.

```
node model/ingest/nflverse.js            # download (run again any time to pick up new weeks)
node model/ingest/coverage-nfl.js        # what you have
node model/ingest/hoopr.js               # NBA + college basketball (--sport nba to skip college)
node model/ingest/retrosheet.js          # MLB
node model/ingest/nhl.js --only moneypuck  # NHL shot files (fast); then node model/ingest/nhl.js for the rest (hours)
node model/ingest/cfbd.js               # college football (needs the free key in ~/.sports-algo/cfbd.key)
node model/ingest/espn-odds.js --sport nba # betting lines; also nhl, mlb, nfl, cfb, cbb
node model/build/nfl.js && node model/build/cfb.js   # clean game tables (offline, from what's downloaded)
node model/backtesting/v5-current-model.js && node model/backtesting/v6-elo-model.js   # backtests (print a scorecard)
node test/ingest.test.js && node test/ingest-sources.test.js && node test/cfbd.test.js && node test/leakage.test.js   # tests
```

Where the model stands, with results and next steps: `documentation/messages/2026-12-14-claude-model-status.md`.
