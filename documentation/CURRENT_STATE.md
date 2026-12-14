# Current state of Sports Algo

_Last updated: 2026-12-14 (Pacific), after the finished-game archive work. Update this file whenever something structural changes._

## What it is
A betting website for college basketball (CBB), college football (CFB), NFL, NBA, NHL, MLB and MMA, plus Formula 1 (schedule and results only). It follows live games from ESPN, runs its own live model on them, compares that with DraftKings (via ESPN) and Kalshi prices, suggests bets, and tracks the bets Wesley logs. Alongside the site there is a model-research pipeline (historical data, backtests, paper tracking) in `model/`.

- **Stack:** plain HTML, CSS and vanilla JavaScript. No build step, no dependencies, no server. Hosted on GitHub Pages. All live data comes from ESPN's public APIs in the browser (Kalshi is blocked from browsers, so only the Node recorder reads it).
- **Live site:** https://honwesley.github.io/SportsbettingAlgo/index.html. Phone site: https://honwesley.github.io/SportsbettingAlgo/m/
- **Latest pushed tag:** `v4.2` (2026-12-13, commit `0029383`). The catch-up tags `v5.0` at `f68c8da` and `v6.0` at `925f6e0` now exist locally but still need to be pushed. The Christmas train is `v7.0` feature-complete on Fri 12/18, `v7.1` hardening on Sat 12/19 and final `v7.2` on Sun 12/20. Everything is done and pushed by Sunday; 12/23–12/24 are checks only. Full gates: [VERSIONS.md](VERSIONS.md).

## Pages (desktop, repo root)
| Page | What it is | Main JS |
|---|---|---|
| `index.html` | Home: today's games for every league, Now strip (best live edges, open bets, today), standings, F1. Phones are redirected to `m/`. | `js/pages/home.js`, `js/pages/now.js` |
| `lab.html` | The lab: one game live, the model, every bet priced, bet ticket, player stats, game by period | `js/pages/lab/*.js` (split from one file Dec 11) |
| `picks.html` | Live Picks: the model on every live game | `js/pages/picks.js`, `js/core/scan.js` |
| `profile.html` | Bet history, P&L, calendar, stats at a glance, paper picks (`?paper`) | `js/pages/profile.js` |
| `team.html` | Team schedule, splits, roster, depth chart | `js/pages/team.js` |
| `model.html` | Paper-tracked v6.2 model picks with CLV | `js/pages/model.js`, reads `model/reports/paper-v62.json` |
| `bracket.html` | College Football Playoff bracket | `js/pages/bracket.js` |
| `f1.html` | F1 season and driver pages (Jolpica) | `js/pages/f1.js`, `js/core/f1season.js` |
| `guides/` | Betting guides per league and a videos page | `guides/guide.css` (separate) |

## Phone site (`m/`, started early on Dec 13 night; its roadmap stage is now `v11.0` Go Anywhere)
Separate pages, not a responsive version of the desktop: `m/index.html` (tabs Now, Games, Picks, Bets, More), `m/game.html` (a small preview of a game: score, top 3 picks, Log bet box, lines grid), `m/team.html`. JS in `js/phone/` (`ui.js` = PH helpers, `phone.js`, `views.js`, `game.js`, `more.js`, `team.js`, `app.js` = gestures, offline, install card). CSS `css/phone.css`, every rule under `.ph`. Installable (`m/manifest.webmanifest`, service worker `m/sw.js`, icons in `img/`). It shares the desktop code (loader, model, bets). Wesley wants it minimal: everything on the phone, nothing too big. Not done yet: profile charts on the phone.

## Shared code
- `js/core/`: `loader.js` (GL: ESPN scoreboards, summaries, standings), `model.js` (the live model for every sport), `bets.js` (BT: bet tracker, settle, closing-line value, file formats), `live.js`, `scan.js` (Live Picks scan), `kalshi.js`, `paper.js`, `periods.js`, `players.js`, `athlete.js`, `playoffs.js`, `rankings.js`, `f1.js`, `f1season.js`.
- `js/shared/`: `netcache.js` (ESPN fetch cache, loaded FIRST on every page), `menu.js`, `profile-button.js` (login gate, Logs-folder profile), `game-picker.js`, `motion.js`, `standings.js`. `sync.js` is new and in progress (see below).
- `js/data/`: team data and slate.
- CSS: `css/styles.css` is only `@import`s of `css/00-tokens.css` … `css/20-sync.css` in order (split Dec 13, identical cascade). New work uses the design tokens in `00-tokens.css`. Don't reorder the parts.

## Login and bet data
- Per-visit login with a passkey file and password (`js/shared/profile-button.js`). In Chrome/Edge the profile is the `Logs/` folder (13 JSON files: account, password, bankroll, bets-open/settled/removed, bet-summary, settings, appearance, my-teams, following, views, cfp-picks). Safari, Firefox and iPhone use one `sports-algo-bets.json`.
- `Logs/` is gitignored (GitHub Pages would publish it). Format: `docs/BETS_FORMAT.md`.
- Bets record their closing line (`closing_line`) and show whether they beat the close.

## Tools that run on the Mac (`tools/`, Node)
- `record-picks.js` (start with `tools/record-picks.command` or `caffeinate -i node tools/record-picks.js`): paper-pick recorder, alerts (Mac notification, ntfy push, iMessage), snapshots, live odds log (`LiveOdds/`, via `live-odds.js`), pregame lines (`PregameOdds/`, via `pregame-lines.js`) including NFL and CFB lines up to 8 days ahead every 30 min, and one compressed finished-game feed per game in `Logs/archive/` (via `game-archive.js`; restart the recorder to pick up changes).
- `paper-daily.js` (scheduled 9 AM by `install-paper.sh`, log `Logs/paper.log`): refreshes NFL/CFB data and runs every paper tracker: `paper-v62.js` (NFL totals + CFB spreads, writes `model/reports/paper-v62.json` for the Model page; commit it to publish), `paper-nfl.js` (v6.3 shadow), `paper-league.js --league cfb|nhl`, `paper-nba.js`, and `model/backtesting/v6.4-prereg.js --live`. If its log says "Operation not permitted", give node Full Disk Access.
- `daily-digest.js` + `install-digest.sh`: 11:59 PM text of tomorrow's games.
- `alerts.js`, `bet-stats.js`, `apply-guards.js`.

## Model research (`model/`, `data/`)
- `model/ingest/`: free-data downloaders (nflverse, CollegeFootballData with a free key in `~/.sports-algo/cfbd.key`, hoopR, NHL API + MoneyPuck, Retrosheet, ESPN summaries `espn-odds.js`, ESPN core odds `espn-core-odds.js` for opening lines). Raw files go to `data/raw/<source>/` (gitignored). Also on disk: `data/raw/sbr` (NHL/MLB lines 2011-21) and `data/raw/ufc` (UFC odds 2014-23), both from public GitHub datasets.
- `model/build/`: clean game tables `data/clean/<sport>/games.csv` (contract `model/contracts/games.md`, leakage tests `test/leakage.test.js`).
- `model/features/`: pregame feature builders per league. `model/ml/`: `ridge-prior.js` (ridge shrunk toward starting weights) and `mlp.js` (small neural net in plain JS). `model/ratings/elo.js`.
- `model/backtesting/`: every backtest script and its prior/spec JSON; results in `model/backtesting/results/`.
- Full model history and verdicts: [MODELS.md](MODELS.md).

## Model status in one paragraph (Dec 14)
Nothing has a proven betting edge (no ROI is proven). The closing line is very hard to beat. **College football spreads are the only lead confirmed on unseen data** (v6.4 stage 1: line-move slope 0.385, Holm p 0.001). **NFL totals' v6.4 stage 1 is void**, because ESPN's stored 2026 NFL "opening" lines are season-long lookahead lines; don't use 2026 ESPN core NFL openers as openers. NFL totals go to live stage 2 with no claim. NBA, NHL, CBB, MMA and MLB show no proven edge (an NBA totals opening-line lead and an NHL totals line-move lead are only leads; MLB totals data failed). Everything is paper-tracked only; no real bets from the model. Wesley wants the focus on predicting wins: since Dec 14 the **power score is built around winning** (70% chance to hit + 30% edge, bad bets capped at 5; see MODELS.md and `model/backtesting/results/power-v7.md`). The **NFL live win-probability model** files (drive simulation, calibration backtest and live tool) are now present in `model/live/`, `model/backtesting/nfl-live-wp.js` and `tools/live-wp-nfl.js`; desktop/phone integration and Claude 1 acceptance review remain open.

## Active work after Dec 14
- **Finished-game archive** is implemented in `tools/game-archive.js` and the recorder, with focused and integration tests. It begins collecting replay data after the recorder is restarted; it cannot recreate games the recorder did not see unless a historical downloader is run.
- **Bet sync between phone and Mac**, the **NBA opening-line holdout**, and the latest **phone polish** are implemented and committed in `925f6e0`; their old “uncommitted” handoff notes are closed.
- The v5 critical path still needs the remaining league coverage/clean tables, a normalized events table, and the live replay runner that consumes `Logs/archive/` plus `LiveOdds/`.
- **Power score v7** is in `js/core/model.js`; next: run its backtest for NFL and NBA and feed the NFL live win model into it.
- **v6.4 stage 2** runs live by itself (recorder + daily pass) until each market reaches its N or fails at N/2.

## Plan to the release
Everything is done and pushed by **Sun 12/20**. `v7.0` is feature-complete Friday 12/18, `v7.1` is the tested hardening build Saturday 12/19, and `v7.2` is the final Sunday release. No feature, integration, known fix, release test or documentation task is intentionally carried past Sunday. The 12/23 slate check and 12/24 recorder/go-no-go check are operational verification only. Christmas games are 12/25 and the review is 12/26. Spreadsheet `Release plan 12-13 to 12-20.xlsx` (Mac only); Apple Calendar events "SA: <task>" in his "Self Learn/Research" calendar mirror it.

After Christmas, `v8.0` is the Idea Lab: raw ideas get permanent IDs, feasibility/leakage checks and a Promote/Park/Merge/Reject/Needs-data disposition. `v9.0` is the Hypothesis Lab, where promoted ideas are registered, tested in isolated families and classified Confirmed/Rejected/Inconclusive. `v10.0` compiles only confirmed candidates into the total model, fits and calibrates them jointly, then opens a separate final holdout once. See `model/backtesting/IDEA_LAB.md` and `model/backtesting/HYPOTHESIS_TESTING_PLAN.md`.
