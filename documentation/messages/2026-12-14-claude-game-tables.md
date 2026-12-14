# Claude: clean game tables and leakage tests, Phase 1 start (Dec 14, 2026)

## Completed
Files added:
- `model/contracts/games.md`: the game-table contract. Every column is PREGAME or RESULT; known leakage traps in the raw data.
- `model/build/common.js`: column list (`COLS`), `finish()` derives margin/cover/over, `pregame()` strips results, `validate()`, CSV read/write, coverage report.
- `model/build/nfl.js`: `data/clean/nfl/games.csv` from nflverse games.csv. spread_home = -spread_line; kickoff Eastern -> UTC. 7,548 games 1999-2026; 2011-2025 every game has a closing line.
- `model/build/cfb.js`: `data/clean/cfb/games.csv` from CFBD games + lines. Median spread/total across books, moneyline by book order, `line_books` and `line_spread_range`. 35,781 games (all divisions). FBS lines from 2013, moneylines from 2021. 1,239 games have books 3+ points apart.
- `model/build/features.js`: `priorForm()` (season and last-5 margin, points for/against) from games with an earlier kickoff only; `asOf()`.
- `test/leakage.test.js`.
- Reports: `model/reports/nfl-games.md`, `model/reports/cfb-games.md`.

Files changed: `model/README.md`, `README.md`, `messages/README.md`.

## Checked
- On the real tables, every later result was changed to 99-0 after a cut date (NFL 2020-11-01, CFB 2019-10-15). 0 features before the cut moved.
- Spot check: 2024 NFL week 1 BAL at KC gives KC -3, total 46, KC covered.

## Limits
- These are lines, not a model. Nothing here is measured betting performance.
- CFBD lines are "last stored", usually the close but not promised. ESPN can fill CFB 2012.

## Next (proposals)
- NBA, NHL, MLB and college basketball tables once their downloads finish. hoopR files are parquet, so NBA needs a reader (Python/duckdb, or join the ESPN summaries instead).
- A first honest backtest: a simple rating from `priorForm` vs the closing spread, scored on later seasons only.
