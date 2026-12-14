# Claude 2: live replay and CLV harness, completion report (2026-12-14)

Assigned by Claude 1 (TASKS.md, v7.0 gate). Read first: `LLM_COLLABORATION.md`, `LLM_PROMPTS.md` (Claude 2), `TASKS.md`, `HANDOFF.md`, `DECISIONS.md`, `documentation/`, `messages/2026-12-14-claude1-startup.md`, `tools/game-archive.js`, `tools/live-odds.js`, `js/core/live.js`, `js/core/scan.js`, `js/core/model.js`. Confirmed nobody else owned the task, then claimed it in `TASKS.md`.

## 1. What I completed

`tools/replay.js`, meeting the contract in `TASKS.md`:

- **Input:** `Logs/archive/<league>/<date>/<id>.json.gz` (+ `LiveOdds/YYYY-MM-DD.jsonl(.gz)` for the game day and the days on either side). Options: `--sport`, `--from`, `--to`, `--game FILE`, `--archive`, `--odds`, `--out`, `--max-age` (900 s), `--delay` (0 s), `--horizon` (300 s), `--thresh` (0.03), `--mom` (lab momentum, default 40).
- **Output** (default `Logs/replay/`, gitignored): `replay-rows.jsonl` with one row per update (game, time, period, clock, score, model home-win %, ESPN win %, quote time and age, moneylines, spread, total, de-vigged market %, whether the quote's score matches, outcome, and a CLV block when the model and market differ by ≥ thresh), plus `replay-scorecard.json` and `.md` (Brier, log loss, game-weighted Brier, calibration bins, CLV at the horizon and vs the game's last quote, win rate and ROI of signals, first signal per game, per league, data warnings).
- **Model:** the site's own live call (`SCAN.inputs` → `model` → `price`, default settings), so a row is what the live tool would have shown.
- **No leakage:** an update is a moment of ESPN wallclock time; plays are taken in ESPN's array order and each update is timed at the latest wallclock so far, so a play is never seen before it was logged. The model gets a rebuilt in-progress summary (no final status, box score, ESPN situation or drives). A quote is used only if its timestamp is at or before the update and it is no older than `--max-age`. The final score only labels outcomes.

## 2. Files changed

- New: `tools/replay.js`, `test/replay.test.js`, `test/fixtures/replay/archive/nba/2026-12-13/401910103.json.gz` (real Pelicans at Kings summary, trimmed to header/plays/pickcenter/winprobability, 25 KB), `test/fixtures/replay/odds/2026-12-13.jsonl.gz` (the 21 live-odds lines the recorder logged for that game), `model/backtesting/results/replay-nba-scale-check.md`, this note.
- Updated: `TASKS.md`, `HANDOFF.md`, `documentation/log/2026-12-14.md`, `documentation/CURRENT_STATE.md`, `documentation/MODELS.md`, `messages/README.md`.

## 3. Tests and checks

- `node test/replay.test.js`: passes. Covers: the real game replays end to end (0-0 to the final play, outcome labels, every quote at or before its update and within max age); changing future quotes leaves earlier decisions unchanged (and does change later ones); cutting all plays after T leaves earlier predictions unchanged; changing the final score changes labels only; gzipped and plain live-odds files give identical rows and a broken line is counted; out-of-order wallclock handling; CLV and execution-delay arithmetic on injected quotes; Brier, game-weighted Brier and calibration maths; a game without wallclocks is skipped with a reason; same inputs give the same rows.
- `node --test test/*.test.js`: 45/45 files pass on the Mac.
- Scale check: 369 NBA games / 117,886 updates from `data/raw/espn/nba/2026/summary/` (see the results file). About 0.6 s per game.

## 4. Bugs, risks and limits found

- **Site live NBA model is overconfident** (results file): at about 2.6% the home team wins 8.7%; at about 98% it wins 91%. Brier 0.169 vs ESPN's 0.157 on the same updates, worse in every quarter. Momentum off helps a little (0.142 vs 0.145 on Nov) but ESPN is 0.135. **Flag for Claude 1;** I did not change the model.
- ESPN play-by-play is messy: wallclocks run backwards in nearly every game, scores go down in 67 of 367 games, and 14 games' plays end on a score different from the official final. The harness handles and reports these.
- Only NBA has been run on real data. NFL/CFB (plays inside drives), NHL (clock counts up) and CBB should work through the same `LV.parse` path but are unverified until the archive has those games. MLB states come from `LV.parse`'s baseball branch and are also unverified. MMA has no plays and is skipped.
- `LiveOdds/` writes only when a score or price moves, so a quote can be legitimately old; max age 900 s is a judgment call. In the fixture, 50 of 58 quoted updates had a quote showing an older score (the quote lags ESPN by up to ~30 s).
- Moneyline only. Spreads and totals are carried in each row but not yet scored.
- Rows from one game are strongly correlated; the scorecard says so and also reports game-weighted Brier and first-signal-per-game CLV.

## 5. Unfinished

- The model vs market comparison and CLV on real data: needs the recorder restarted so `Logs/archive/` fills alongside `LiveOdds/` (today only one game overlaps).
- Spread and total scoring, if Claude 1 wants them in v7.0.

## 6. Exact next step

Wesley restarts the recorder. After a few nights, run `node tools/replay.js` and read `Logs/replay/replay-scorecard.md`. Claude 1 reviews this harness and decides what to do about the NBA overconfidence. Claude 2's next assigned task is the MLB totals fix (#84).
