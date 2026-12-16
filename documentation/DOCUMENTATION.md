# Sports Algo: full documentation and changelog

One file with everything about the project that is not a message, a task or a decision. It joins what used to be `documentation/CURRENT_STATE.md`, `documentation/WORKFLOW.md`, `documentation/MODELS.md`, `documentation/VERSIONS.md` and `docs/CHANGELOG.md` (merged 2026-12-14 by Claude 1; the originals are kept locally in `_archive/2026-12-14-docs-consolidation/`). Update the part that your change touches, in the same change.

| Part | What it holds | Update it when |
|---|---|---|
| [1. Current state](#current-state) | What the site and model are now, every page, tool and folder | Anything structural changes |
| [2. How Wesley works](#workflow) | Git, versions, data rules, how model work runs | Wesley sets a new rule |
| [3. Models and verdicts](#models) | Every model tried, what is proven and what is not | A model result comes in |
| [4. Every version](#versions) | Each tag with date and commit, and the release plan | Wesley names or tags a version |
| [5. Changelog](#changelog) | Full feature detail of every version, newest first | Anything user-facing ships |


---

<a id="current-state"></a>

# Part 1: Current state

## Current state of Sports Algo

_Last updated: 2026-12-14 (Pacific), after the documentation consolidation. Update this part whenever something structural changes._

**Documentation (since 2026-12-14, D-020):** all project records live in `documentation/`: `README.md` (start here), this file, `messages/` (a dated note from every model for every change; handoffs too), `tasks/TASKS.md` (task board, Muse assigns; D-022), `DECISIONS.md`, `ROADMAP.md`, `LLM_COLLABORATION.md`, `LLM_PROMPTS.md`, `BETS_FORMAT.md`, `bets.schema.json`, `reports/`. There is no `docs/` or root `messages/`, `TASKS.md` or `HANDOFF.md` any more.

### What it is
A betting website for college basketball (CBB), college football (CFB), NFL, NBA, NHL, MLB and MMA, plus Formula 1 (schedule and results only). It follows live games from ESPN, runs its own live model on them, compares that with DraftKings (via ESPN) and Kalshi prices, suggests bets, and tracks the bets Wesley logs. Alongside the site there is a model-research pipeline (historical data, backtests, paper tracking) in `model/`.

- **Stack:** plain HTML, CSS and vanilla JavaScript. No build step, no dependencies, no server. Hosted on GitHub Pages. All live data comes from ESPN's public APIs in the browser (Kalshi is blocked from browsers, so only the Node recorder reads it).
- **Live site:** https://honwesley.github.io/SportsbettingAlgo/index.html. Phone site: https://honwesley.github.io/SportsbettingAlgo/m/
- **Latest pushed tag:** `v4.2` (2026-12-13, commit `0029383`). The catch-up tags `v5.0` at `f68c8da` and `v6.0` at `925f6e0` now exist locally but still need to be pushed. The Christmas train is `v7.0` feature-complete on Fri 12/18, `v7.1` hardening on Sat 12/19 and final `v7.2` on Sun 12/20. Everything is done and pushed by Sunday; 12/23–12/24 are checks only. Full gates: [VERSIONS.md](#versions).

### Pages (desktop, repo root)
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

### Phone site (`m/`, started early on Dec 13 night; its roadmap stage is now `v11.0` Go Anywhere)
Separate pages, not a responsive version of the desktop: `m/index.html` (tabs Now, Games, Picks, Bets, More), `m/game.html` (a small preview of a game: score, top 3 picks, Log bet box, lines grid), `m/team.html`. JS in `js/phone/` (`ui.js` = PH helpers, `phone.js`, `views.js`, `game.js`, `more.js`, `team.js`, `app.js` = gestures, offline, install card). CSS `css/phone.css`, every rule under `.ph`. Installable (`m/manifest.webmanifest`, service worker `m/sw.js`, icons in `img/`). It shares the desktop code (loader, model, bets). Wesley wants it minimal: everything on the phone, nothing too big. Not done yet: profile charts on the phone.

### Shared code
- `js/core/`: `loader.js` (GL: ESPN scoreboards, summaries, standings), `model.js` (the live model for every sport), `bets.js` (BT: bet tracker, settle, closing-line value, file formats), `live.js`, `scan.js` (Live Picks scan), `kalshi.js`, `paper.js`, `periods.js`, `players.js`, `athlete.js`, `playoffs.js`, `rankings.js`, `f1.js`, `f1season.js`.
- `js/shared/`: `netcache.js` (ESPN fetch cache, loaded FIRST on every page), `menu.js`, `profile-button.js` (login gate, Logs-folder profile), `game-picker.js`, `motion.js`, `standings.js`. `sync.js` is new and in progress (see below).
- `js/data/`: team data and slate.
- CSS: `css/styles.css` is only `@import`s of `css/00-tokens.css` … `css/20-sync.css` in order (split Dec 13, identical cascade). New work uses the design tokens in `00-tokens.css`. Don't reorder the parts.

### Login and bet data
- Per-visit login with a passkey file and password (`js/shared/profile-button.js`). In Chrome/Edge the profile is the `Logs/` folder (13 JSON files: account, password, bankroll, bets-open/settled/removed, bet-summary, settings, appearance, my-teams, following, views, cfp-picks). Safari, Firefox and iPhone use one `sports-algo-bets.json`.
- `Logs/` is gitignored (GitHub Pages would publish it). Format: `documentation/BETS_FORMAT.md`.
- Bets record their closing line (`closing_line`) and show whether they beat the close.

### Tools that run on the Mac (`tools/`, Node)
- `record-picks.js` (start with `tools/record-picks.command` or `caffeinate -i node tools/record-picks.js`): paper-pick recorder, alerts (Mac notification, ntfy push, iMessage), snapshots, live odds log (`LiveOdds/`, via `live-odds.js`), pregame lines (`PregameOdds/`, via `pregame-lines.js`) including NFL and CFB lines up to 8 days ahead every 30 min, and one compressed finished-game feed per game in `Logs/archive/` (via `game-archive.js`; restart the recorder to pick up changes).
- `paper-daily.js` (scheduled 9 AM by `install-paper.sh`, log `Logs/paper.log`): refreshes NFL/CFB data and runs every paper tracker: `paper-v62.js` (NFL totals + CFB spreads, writes `model/reports/paper-v62.json` for the Model page; commit it to publish), `paper-nfl.js` (v6.3 shadow), `paper-league.js --league cfb|nhl`, `paper-nba.js`, and `model/backtesting/v6.4-prereg.js --live`. If its log says "Operation not permitted", give node Full Disk Access.
- `daily-digest.js` + `install-digest.sh`: 11:59 PM text of tomorrow's games.
- `alerts.js`, `bet-stats.js`, `apply-guards.js`.

### Model research (`model/`, `data/`)
- `model/ingest/`: free-data downloaders (nflverse, CollegeFootballData with a free key in `~/.sports-algo/cfbd.key`, hoopR, NHL API + MoneyPuck, Retrosheet, ESPN summaries `espn-odds.js`, ESPN core odds `espn-core-odds.js` for opening lines). Raw files go to `data/raw/<source>/` (gitignored). Also on disk: `data/raw/sbr` (NHL/MLB lines 2011-21) and `data/raw/ufc` (UFC odds 2014-23), both from public GitHub datasets.
- `model/build/`: clean game tables `data/clean/<sport>/games.csv` (contract `model/contracts/games.md`, leakage tests `test/leakage.test.js`).
- `model/features/`: pregame feature builders per league. `model/ml/`: `ridge-prior.js` (ridge shrunk toward starting weights) and `mlp.js` (small neural net in plain JS). `model/ratings/elo.js`.
- `model/backtesting/`: every backtest script and its prior/spec JSON; results in `model/backtesting/results/`.
- Full model history and verdicts: [MODELS.md](#models).

### Model status in one paragraph (Dec 14)
Nothing has a proven betting edge (no ROI is proven). The closing line is very hard to beat. **College football spreads are the only lead confirmed on unseen data** (v6.4 stage 1: line-move slope 0.385, Holm p 0.001). **NFL totals' v6.4 stage 1 is void**, because ESPN's stored 2026 NFL "opening" lines are season-long lookahead lines; don't use 2026 ESPN core NFL openers as openers. NFL totals go to live stage 2 with no claim. NBA, NHL, CBB, MMA and MLB show no proven edge (an NBA totals opening-line lead and an NHL totals line-move lead are only leads; MLB totals data failed). Everything is paper-tracked only; no real bets from the model. Wesley wants the focus on predicting wins: since Dec 14 the **power score is built around winning** (70% chance to hit + 30% edge, bad bets capped at 5; see MODELS.md and `model/backtesting/results/power-v7.md`). The **NFL live win-probability model** files (drive simulation, calibration backtest and live tool) are now present in `model/live/`, `model/backtesting/nfl-live-wp.js` and `tools/live-wp-nfl.js`; desktop/phone integration and Claude 1 acceptance review remain open.

### Active work after Dec 14
- **Finished-game archive** is implemented in `tools/game-archive.js` and the recorder, with focused and integration tests. It begins collecting replay data after the recorder is restarted; it cannot recreate games the recorder did not see unless a historical downloader is run.
- **Bet sync between phone and Mac**, the **NBA opening-line holdout**, and the latest **phone polish** are implemented and committed in `925f6e0`; their old “uncommitted” handoff notes are closed.
- The v5 critical path still needs the remaining league coverage/clean tables and a normalized events table. The **live replay runner** exists: `tools/replay.js` (Claude 2, Dec 14) replays `Logs/archive/` against `LiveOdds/` and writes rows and a scorecard to `Logs/replay/`; it waits on the recorder restart for market/CLV data. Its NBA scale check found the live NBA model overconfident (`model/backtesting/results/replay-nba-scale-check.md`).
- **Power score v7** is in `js/core/model.js`; next: run its backtest for NFL and NBA and feed the NFL live win model into it.
- **v6.4 stage 2** runs live by itself (recorder + daily pass) until each market reaches its N or fails at N/2.

### Plan to the release
Everything is done and pushed by **Sun 12/20**. `v7.0` is feature-complete Friday 12/18, `v7.1` is the tested hardening build Saturday 12/19, and `v7.2` is the final Sunday release. No feature, integration, known fix, release test or documentation task is intentionally carried past Sunday. The 12/23 slate check and 12/24 recorder/go-no-go check are operational verification only. Christmas games are 12/25 and the review is 12/26. Spreadsheet `Release plan 12-13 to 12-20.xlsx` (Mac only); Apple Calendar events "SA: <task>" in his "Self Learn/Research" calendar mirror it.

After Christmas the pipeline is **Idea → Hypothesis → Backtest → Total Model** (D-024): `v8.0` Idea Lab gives raw ideas permanent IDs, feasibility/leakage checks and a Promote/Park/Merge/Reject/Needs-data disposition; `v9.0` Hypothesis Lab writes each promoted idea as a falsifiable hypothesis and backtests it to verify or rebuke it (Confirmed/Rejected/Inconclusive) — backtesting comes after the hypothesis, and a backtest with no registered hypothesis is exploration, not evidence; `v10.0` compiles only confirmed candidates into the total model, fits and calibrates them jointly, then opens a separate final holdout once. That order is how we know what belongs in the Total Model. See `model/backtesting/IDEA_LAB.md` and `model/backtesting/HYPOTHESIS_TESTING_PLAN.md`.


---

<a id="workflow"></a>

# Part 2: How Wesley works

## How Wesley works (rules for any AI on this project)

### The repo and the folder
- GitHub repo: `honwesley/SportsbettingAlgo` (with an **s**). Live site on GitHub Pages: https://honwesley.github.io/SportsbettingAlgo/index.html (phone site: `/SportsbettingAlgo/m/`).
- Local folder on Wesley's Mac: `~/Documents/SportbettingAlgo` (**no s** after "Sport"). Both spellings are correct where they appear; don't "fix" either.

### Git
- **Wesley commits and pushes himself.** Don't commit or push for him.
- **Always `git add .`**, never a list of files.
- After every change, give him ready-to-paste commands with a specific message:
  ```
  cd ~/Documents/SportbettingAlgo && git add . && git commit -m "<specific message>" && git push
  ```
- **Versions are git tags** `vMAJOR.MINOR` (renumbered on 2026-12-12; a new major = a significant update). When Wesley names a version, update `documentation/DOCUMENTATION.md#changelog` (move the "Next (not tagged yet)" items under the new version) and `documentation/DOCUMENTATION.md#versions`, and give the tag commands:
  ```
  cd ~/Documents/SportbettingAlgo && git tag vX.Y && git push origin vX.Y
  ```

### How he wants to work
- One item at a time, from a checklist he picks.
- **Free data only.** He won't pay for any data source or API.
- Desktop site first; the separate phone site (`m/`) started early on Dec 14 and he wants everything on the phone as a small, minimal version that never needs the desktop.
- **Focus (Dec 14): predicting who wins**, not only beating the odds. Edge-only betting was recommended by Claude (win-first picks lose money in backtests); keep both views visible and say which one a result is about.
- **Release goal:** everything done and pushed by **Sunday 2026-12-20**, ready to bet the **Christmas games (12/25)**. Plan spreadsheet: `Release plan 12-13 to 12-20.xlsx` in the repo folder (gitignored, on his Mac only).
- After every change: write a message in `documentation/messages/`, update the part of this file it touches, and keep your row in `documentation/tasks/TASKS.md` current (rules in `documentation/README.md`).
- **Apple Calendar completion rule:** never delete a completed Sports Algo event. Rename it to `SA: COMPLETED — <task>` and add `Status: Completed YYYY-MM-DD` plus the verifying commit/result to its description. Leave unfinished events unchanged; do not mark them complete merely because work started.

### How model work is run
- Dec 13 to early Dec 14: Claude wrote a brief in `documentation/messages/`; Wesley gave it to another AI (Codex, ChatGPT, Grok) to write the script; he ran it in Terminal and pasted the output back for Claude to review.
- From Dec 14: Claude also writes, runs and tests scripts itself on his Mac (Node is available there). Both ways are fine.
- Rules for every model result: state limitations and missing data; never present an untrained or in-sample result as measured performance; correct for multiple tests (Holm); pre-register confirmation tests (rules fixed in a file with a SHA-256 before the data is looked at); treat any big ROI as a data bug until proven otherwise.

### Environment notes (for AIs with tool access)
- ESPN and Jolpica are blocked from Claude's cloud container and from the shell on the Mac's sandbox; ESPN downloads have to run in Wesley's own Terminal (or be checked in a real browser). GitHub is reachable from the cloud container, so GitHub-hosted datasets can be fetched there and copied over.
- `data/`, `Logs/`, `LiveOdds/`, `PregameOdds/`, `_archive/`, `Claude outputs/` are gitignored and exist only on the Mac. `data/` is about 1 GB+.
- Tests: `node test/<name>.test.js` (one file per area, no test framework, no dependencies). Whole suite in one command: `node --test test/*.test.js` (45 files, about 8 s on the Mac, Dec 14). Run it at every release gate.


---

<a id="models"></a>

# Part 3: Models and verdicts

## Model history and verdicts

Everything is backtested against real sportsbook lines and, where possible, paper-tracked live. **Paper only: no model bets are placed.** Detail for each step is in `documentation/messages/` (briefs, reviews, results) and `model/backtesting/results/`. The best single summary is `documentation/messages/2026-12-14-claude-model-status.md`.

Terms: **CLV** = closing-line value, how far the line moved toward the pick after it was made. **Line-move slope** = how much of the model's correction the market later moves (above 0 = the model sees where the line is going). **Holm** = correction for running several tests at once.

### Required path for future ideas, hypotheses and the total model
Starting with `v8.0`, every raw idea gets a permanent idea ID, duplicate/mechanism review and free-data, timestamp and leakage checks. Only ideas promoted from `model/backtesting/IDEA_LAB.md` become formal hypotheses. In `v9.0`, each gets an isolated, pre-registered confirmation test. Discovery, hypothesis confirmation, total-model building and the total-model final holdout use separate data zones. Related hypotheses are Holm-corrected as one family. Only Confirmed hypotheses may enter the candidate library; Rejected and Inconclusive hypotheses stay documented and cannot be silently added. In `v10.0`, confirmed candidates are fit jointly, redundant signals are shrunk, the total model is calibrated and locked, and that complete model is tested once on another untouched holdout before live paper tracking. Full protocol: `model/backtesting/HYPOTHESIS_TESTING_PLAN.md`.

### The site's live model (v1 to v4, `js/core/model.js`)
Starts from the pregame line, leans toward the live line, and projects the rest of the game: a time-scaled margin/total model for basketball and football (football drive by drive), Poisson goals with power plays and pulled goalie for hockey, a base-out Markov chain for baseball, a round-by-round finish model for MMA. Live Picks adds stale-feed guards (confirm over two updates, skip the last minute, cap edge at 25 pts, no flip-flops, max price 70%). It is market-anchored; nothing yet shows its live edges win.

**Replay check, NBA (Dec 14, Claude 2, `tools/replay.js`):** on 369 games of 2026-27 (117,886 live updates) the live NBA model is overconfident: at about 2.6% the home team wins 8.7%, at about 98% it wins 91%. Brier 0.169 vs ESPN win % 0.157 on the same updates, worse in every quarter; momentum off helps a little (0.142 vs 0.145 on Nov games, ESPN 0.135). Not yet compared with the live market (needs the archive). Detail: `model/backtesting/results/replay-nba-scale-check.md`. **Calibration fix (Claude 1, proposed D-021):** a per-period shrink toward 50% fitted on 2025-26 only brings 2026-27 Brier from 0.170 to 0.161 (ESPN 0.157) with calibration bins lining up; **applied 2026-12-14 after Wesley approved** (`WIN_CAL`/`calW` in `js/core/model.js`; live periods only, pregame stays on the market line; moneyline win % only, spreads/totals unchanged). Detail: `model/backtesting/results/nba-live-calibration.md`.

**Power score v7 (Dec 14, `power()` in `js/core/model.js`):** 70% the model's chance the bet hits (from projected margin/points) + 30% edge; negative-EV bets capped at 5. Recommendations need positive EV and either 70%+ to hit or the minimum edge. Backtest `model/backtesting/power-v7.js` → `results/power-v7.md`: chances are calibrated; higher tiers hit much more often than the old edge-ranked tiers (MMA Strong/Lean 86-89%, NHL/MLB favorites ~70%), ROI near the bookmaker's cut (MMA Lean +13% on 141 bets, not proven). Pregame spreads/totals stay low (near coin flips).

### Pregame model research (Dec 13 to 14, NFL 2011-2025, CFB FBS 2013-2025)
| Step | What | Result |
|---|---|---|
| v5 | The current model vs 15 seasons of closing lines | Exactly as accurate as the market (Brier NFL 0.211 vs 0.210, CFB 0.178 vs 0.178). Edge-first ROI NFL +11.7%, CFB +7.6%, both intervals include 0: **not proven**. Win-first picks break even (NFL) or lose ~5% (CFB). |
| v6 | Elo + team form without the line | **Worse than the market**, no signal beyond the line, picks lose 5-7.5%. |
| v6.1 | Market line + feature correction (EPA, rest, QB, injuries, talent, weather) | Same accuracy as the market. Two leads from ~14 tests: NFL totals (QB group) and CFB spreads (efficiency, rest). Not proven. |
| v6.2 | Pre-registered confirmation at opening lines | NFL totals **confirmed barely** (mean CLV 0.797 pts, 0.009 to 1.599, 53 bets). CFB spreads not proven overall (2026 holdout positive). Frozen as the paper champion (`tools/paper-v62.js`, Model page). |
| v6.3 NFL | Prior-ridge (weights shrunk toward starting guesses inside fences) vs a small MLP on top; 8 Holm tests | Totals pass (ridge open CLV +1.01, 91 bets); spreads fail; MLP no better. v6.2 stays champion; v6.3 ridge totals shadow-logged (`tools/paper-nfl.js`). Robustness: positive in every opener season and setting, line-move slope 0.37. Edge at the open looks like efficiency/pace, not QB. ROI never proven. |
| v6.3 leagues | Same engine for CFB, NHL, MLB, CBB, MMA (`model/backtesting/league-v6.3.js`) | **CFB** spreads and totals pass Holm (small corrections). **NHL** totals pass on line move only; moneyline no edge. **MLB** totals data failed (SBR lines misaligned); moneyline no edge. **CBB** passes history but fails the 2022 holdout: don't trust. **MMA** no edge. Paper: `tools/paper-league.js --league cfb|nhl`. |
| NBA v1 | 25 features, ridge vs MLP, walk-forward 2016-17 on | No model beats the closing line; MLP worse than ridge. Opening-line lead: unfitted starting weights on totals, mean CLV +0.74 (2023-26, 225 bets), 2026-27 holdout +1.35 on 20 bets (Holm p 0.038, barely). **Not proven.** Paper: `tools/paper-nba.js` (model `start`). Missing lines 2023-24 and 2024-25 until `espn-core-odds.js --sport nba` is run. |
| v6.4 | Pre-registered locked test (spec `model/backtesting/v6.4-prereg.json`, SHA 44031ad7…) of exactly the v6.3 ridge NFL totals and CFB spreads; statistic = line-move slope | **Stage 1 (2026 holdout, never seen):** CFB spreads **PASS**, slope 0.385 (0.114 to 0.508), 902 games, Holm p 0.001. NFL totals **VOID**: ESPN/DraftKings 2026 NFL "open" totals are season-long lookahead lines, so in-season features are hindsight (this also inflates v6.3's 2026 NFL open CLV). **Stage 2 (live):** start line = line at log time, ≥24 h before kickoff, after 2026-12-14T20:30Z; N = 750 NFL, 12,375 CFB (CFB not reachable live in practice); runs indefinitely (Wesley, Dec 14) until N or futility at N/2. Results: `model/backtesting/results/v6.4-stage1.md`. |

### Lessons (keep these)
- The closing line is very hard to beat. A model that ignores it is worse; a model that copies it can't beat it.
- A big ROI is a data bug until proven otherwise (the first v5 run showed a fake +29% in CFB from swapped moneylines; fixed in `model/build/cfb.js`).
- Leads found by looking at results must be confirmed on unseen data under rules fixed in advance.
- Check that "opening" lines really are openers (2026 ESPN NFL ones aren't).
- Wesley's goal (Dec 14) is predicting wins, not only beating the odds; edge-only was the recommendation for betting.

### NFL live win probability (Dec 14, 2026)
- Purpose: who wins from any game moment, with a calibrated %, not edge. Drive simulator in `model/live/`; backtest `model/backtesting/nfl-live-wp.js`; live tool `tools/live-wp-nfl.js`.
- Verdict: calibrated on untouched 2021-2026 (95-99% calls win ~95%, slightly overconfident at the very top). Main settings = pregame line + in-game form (k 1.5, sigma 1.2, form 0.5). Not an edge model: stand-in betting return ~ -3% (the cut).


---

<a id="versions"></a>

# Part 4: Every version

## Every version since the start

Versions are git tags `vMAJOR.MINOR` (renumbered 2026-12-12 at Wesley's request; a new major = a significant update). `git tag -l` lists them; `git show vX.Y` shows the commit. Full feature detail for each version is in `documentation/DOCUMENTATION.md#changelog`; day-by-day commits are in [log/](messages/). Dates are Pacific.

| Version | Date | Commit | What it was |
|---|---|---|---|
| v1.0 | 2026-11-28 | `16fb832` | The original live betting calculator (CBB, CFB, NFL, NBA): type score, clock and lines; pregame lines, football down and distance, blowout slowdown, halftime, dark mode, save to .txt. |
| v1.1 | 2026-12-08 | `84f61ef` | NHL added, with a Kings vs Sharks sample game. |
| v2.0 | 2026-12-09 | `f347402` | Renamed **Sports Algo**: live game feed and Load Pregame from ESPN, team colors, header menu, home page with league sidebar, YouTube Videos page. |
| v2.1 | 2026-12-09 | `a9dc9e7` | Kalshi live prices with fees, the bet tracker and bet file format, profile page, phone layout, live DraftKings lines on cards and in the lab, My Teams and Comp, bets settle when games go final. |
| v2.2 | 2026-12-10 | `8bd2bfa` | Bet ticket with contracts, bet links, autosave to the bet file in `Logs/`, model pick, player stats and props, parlays, calendar view, League Standings, Pacific time. |
| v3.0 | 2026-12-10 | `62ce558` | Game of the Day, CFP bracket page, Live Picks page, paper picks at ¼ Kelly, the Terminal paper-pick recorder with alerts (Mac notification, push, iMessage). |
| v3.1 | 2026-12-10 | `870f489` | Robinhood and Polymarket links, chart hover odds, Rate a Line ranges, P&L calendar weeks, **MMA**, stale-feed guards, Bets tab for paper picks. |
| v3.2 | 2026-12-11 | `9ed8d1b` | Lab layout (Line tab, chapters, sticky headers), 32 learning videos, recorder snapshots, team pages, page transitions, profile P&L by month. |
| v3.3 | 2026-12-12 | `636c84d` | Sortable player stats with hover cards and MLB tables, profile Open bets and running P&L, nightly 11:59 PM text, password login, NCAA logos. |
| v3.4 | 2026-12-12 | `e2a7155` | Profile becomes the `Logs/` folder split into files; MMA fight bets (method, round, distance); F1 on the home page. |
| v3.5 | 2026-12-12 | `ea7eadb` | F1 standings (drivers and constructors). |
| v3.6 | 2026-12-12 | `0436c46` | Standings rows expand into team cards on hover; F1 hover cards (Jolpica + OpenF1); fixes for stuck standings and the lab opening the wrong game. |
| v3.7 | 2026-12-12 | `c4c9928` | Game by period card, hover-open menu, CSV import, ESPN call cache (`netcache.js`), F1 tab in standings. |
| v4.0 | 2026-12-12 | `0ec362f` | **Live odds log** for the model (`LiveOdds/`), Stats at a Glance, playoff brackets, college rankings, the changelog. Roadmap (v5 to v10) written right after (`c60623c`). |
| v4.1 | 2026-12-13 | `173c42b` (+ `b5c4491`) | F1 season and driver pages (`f1.html`), folder reorganization (`docs/`, `model/backtesting/`, `messages/`, `img/`, `_archive/`; docs and messages moved into `documentation/` on 2026-12-14). |
| v4.2 | 2026-12-13 | `0029383` | Tagged after the Dec 13 model and data day: historical data downloaders, clean NFL/CFB game tables with leakage tests, backtests v5 to v6.2, team rosters by depth chart, lab final-game projection fix, first-touchdown stat and bet. (`documentation/DOCUMENTATION.md#changelog` still lists these under "Next"; move them under a v4.2 heading when convenient.) |
| v5.0 | 2026-12-13 | `f68c8da` | **Measure.** Cumulative release through the first Model page: historical backtests and paper tracking, closing-line value in the tracker, paper-model record/CLV on the site, plus the design-token and Now-strip groundwork that landed in parallel. Retrospective tag target defined 2026-12-14. |
| v6.0 | 2026-12-14 | `925f6e0` | **Learn.** Cumulative research release: NFL/CFB market-plus models, per-league v6.3 runs, NBA v1, robustness checks, the pre-registered v6.4 holdout, live paper tracking, and the NBA opening-line holdout. Research remains paper-only; no ROI edge is proven. Retrospective tag target defined 2026-12-14. |
| Next (toward v7.0) | 2026-12-14 onward | after `925f6e0` | Documentation handoff, phone/Mac bet sync, finished-game archive, live replay/CLV harness, final UI/accessibility/performance work, and release QA. See [log/2026-12-14.md](messages/2026-12-14-daily-log.md). |

### Tag and release plan (defined 2026-12-14)

| Tag | Target | State | Gate |
|---|---|---|---|
| `v5.0` | `f68c8da` | Created locally; push pending | First Measure release and Model page are present. |
| `v6.0` | `925f6e0` | Created locally; push pending | Frozen research results and paper tracking are documented; no real-money claim. |
| `v7.0` | Fri 2026-12-18 | Planned feature-complete candidate | Live replay slice and every intended Christmas feature are present; feature freeze begins. |
| `v7.1` | Sat 2026-12-19 | Planned hardening build | Full automated suite and desktop/phone QA complete; only verified release fixes. |
| `v7.2` | Sun 2026-12-20 | Final deadline | All code, fixes, tests, documentation and pushes complete; Christmas configuration and recorder checklist ready. No development is planned after Sunday. |

After `v7.2`, the roadmap continues with `v8.0` Idea Lab, `v9.0` Hypothesis Lab, `v10.0` Total Model, `v11.0` Go Anywhere (phone/cloud), and `v12.0` Scale. The phone app started early; the numbering reflects the required idea-triage, hypothesis and combined-model evidence gates.


---

<a id="changelog"></a>

# Part 5: Changelog

## Changelog

Versions follow `vMAJOR.MINOR`. A new major number marks a significant update to the site, and a minor number marks a smaller release in between. Each version is a git tag on the commit shown (`git tag -l` lists them). Newest first. Dates are Pacific time.

What's planned for v5 and later is in [ROADMAP.md](ROADMAP.md).

- **v7**: final UI, replay/QA and Christmas hardening (in progress; target 12/20, then 12/23 and 12/24 patches)
- **v6**: frozen model research and live paper tracking (tag target `925f6e0`)
- **v5**: measurement, CLV and the first Model page (tag target `f68c8da`)
- **v4**: live odds data for the model, playoff brackets, college rankings and the F1 season page
- **v3**: Live Picks, the paper-pick recorder, MMA, profiles as a Logs folder, F1 and the standings work
- **v2**: Sports Algo, a betting site on ESPN data, with Kalshi and DraftKings prices, a bet tracker and a profile
- **v1**: the original live betting calculator

### v7: See, replay and release hardening

Target `v7.0` is Sunday 2026-12-20 after the replay slice, full tests, desktop/phone QA, accessibility/performance work and test-run-1 disposition. `v7.1` is the 12/23 verified-fixes release; `v7.2` is the 12/24 Christmas lock. Neither patch accepts unrelated new features.

#### Changes toward v7.0
- **NBA standings: whole league by record (Claude 1, 12/15).** League Standings for NBA now has a **By conference | Whole league** toggle. Whole league puts all 30 teams in one table ranked by win % (then wins), with games behind the league leader and an E/W tag; hover cards, team links and ★ marks still work, and the choice is remembered. Replaces the desktop use of `js/shared/whole-league-standings.js`, which broke the season and view buttons after toggling back (`js/shared/standings.js`, `css/16-standings-f1.css`; note `documentation/messages/2026-12-15-claude1-nba-whole-league-standings.md`).
- **Building Site matches the main site (Claude 1, 12/15).** The Mod-only Building Site pages (Test Models, Information, Strategies, The Straddle, In-Range, Strength of Teams, Team Scoring, Quarter Pace, Robinhood Fees) now use the main site's cards, Barlow Condensed headings and numbers, grey labels and colors through a new `css/building.css` (v7 tokens; main site untouched). Fonts cleaned up: only Inter + Barlow Condensed, both actually loaded (no system-ui/Arial or faux-bold weights, 10px minimum on the compact Straddle). Light mode follows the site setting, the oversized header logo on Strength of Teams / Team Scoring is fixed, and Robinhood Fees has normal checkboxes and main-site chips. The teal Mod header and background are unchanged. Note: `documentation/messages/2026-12-15-claude1-building-site-restyle.md`
- **Research pipeline reordered: hypotheses before backtesting (D-024).** Idea → Hypothesis → Backtest (verify or rebuke) → Total Model built only from confirmed hypotheses. Existing leads re-enter as registered hypotheses; the Sun 12/20 Total Lab kickoff is a hypothesis inventory, not a model design.
- **Live stats under your bets (phone).** On the phone Bets tab, each live open bet now shows live stats chips under it: period/clock, the recent run, possession and down (football), power play (hockey) or inning/outs/bases (baseball), the model's win chance for your side, your bet's current model chance against the live price when the same line is still offered, and the live spread/total. It reuses the live feed the phone already loads every 20 seconds, so there are no extra requests. (`js/phone/livestats.js`, `js/phone/views.js`, `css/phone.css`; test `test/phone-live-stats.test.js`.)
- **Team roles changed (D-022).** Muse is now the boss/lead architect and assigns tasks; Claude 1 (report author/auditor) and ChatGPT/Codex (project manager) are on a break and own no active tasks, Muse covers their duties, Claude 2 keeps implementing.
- **Daily P&L calendar cards show amount staked.** Each populated day now has a compact `$…` amount directly above its P&L, without a visible label. The amount is the sum of settled stakes for that day; hover text and screen-reader labels identify both stake and P&L. (`js/pages/profile.js`, `css/10-lab-extras.css`; test `test/profile-calendar.test.js`.)
- **Player bets before the game (lab).** For a game less than 7 days away, the lab's Player Stats panel and the Other tab now list both teams' players from ESPN's rosters (starters first by ESPN's depth chart; football shows QB/RB/WR/TE; practice squad and season-ending injuries left out; injury status shown) until the box score has players. A roster pick stores the same ESPN athlete id, so it settles from the box score like any player bet. Pregame player bets are saved with `pre:true` even before the first feed poll. Phone site has no player bets, so no change there. (`js/core/players.js` `PS.rosterPlayers`, `js/pages/lab/games.js`, `feed.js`, `bets.js`; test `test/pregame-roster.test.js`.)
- **Live NBA win % calibrated.** Replays showed the live NBA chance to win was overconfident (a 98% call won about 91% of the time). It is now pulled toward 50% by quarter, fitted on 2025-26 games and checked on 2026-27 (Brier 0.170 → 0.161; ESPN's own 0.157). Changes the win % in the lab and phone, the NBA moneyline prices and the power score of NBA moneyline picks; pregame numbers, spreads and totals are unchanged (D-021).
- **All documentation in one folder.** `docs/`, the root `messages/`, `TASKS.md`, `HANDOFF.md`, `DECISIONS.md`, `LLM_COLLABORATION.md`, `LLM_PROMPTS.md` and the old `documentation/` files now live together in `documentation/`: `README.md` (start here), `messages/` (every AI writes a dated note for every change; handoffs too; old daily logs kept as `*-daily-log.md`), `tasks/` (the task board Muse assigns from, D-022) and `DOCUMENTATION.md` (current state, rules, models, versions and this changelog in one file). The bet file now names `documentation/BETS_FORMAT.md` as its spec.
- **Power score built around winning.** The 0-10 power score is now 70% the model's chance the bet hits (50% = 0, 70% = 5, 90%+ = 10) and 30% edge (5 = fair). A bet priced worse than the model's chance is capped at 5 (Fair). Suggested bets need positive EV and either a 70%+ chance to hit or the minimum edge, ranked by power. Labels: Strong, Lean, Fair, Weak, Avoid. Backtest by tier: `model/backtesting/power-v7.js` (`results/power-v7.md`).

### v6: Learn (tag target `925f6e0`)

The cumulative Learn checkpoint contains the NFL/CFB market-plus work, NFL and per-league v6.3 comparisons, NBA v1, robustness checks, the pre-registered v6.4 test and live paper tracking. It is research only: no model has proven positive ROI.

### v5: Measure (tag target `f68c8da`)

The cumulative Measure checkpoint contains historical backtests, closing-line value in the bet tracker, daily paper tracking and the first Model page with record and CLV.

### v4: data for the model, playoff brackets and rankings

#### Changes after v4.2
- **Finished-game archive for replay backtests.** The Terminal recorder now saves each completed ESPN game feed once in `Logs/archive/<league>/<date>/<id>.json.gz`. Each atomic gzip contains the raw summary (play-by-play, period scores, box score and closing-line records) plus the final scoreboard row. Existing games are skipped before any network request. `--no-game-archive` disables it and `--archive-dir` changes the local destination. New tests: `test/game-archive.test.js` and the recorder integration test.
- **Bet sync between phone and computer (free, no iCloud).** Bets now live in a secret GitHub Gist as well as each browser: connect a device once with a GitHub token that only has the *gist* scope, and every bet you log, settle or remove shows up on the others within about a minute (the newest edit of each bet wins, removed bets stay removed, someone else's gist is never mixed in). `js/shared/sync.js` runs on every page: it syncs on open, a few seconds after any bet change, every minute while the page shows, and when you come back to the tab. The Sync box is in the phone's More tab and at the bottom of the desktop profile page (status, last sync, Sync now, View gist, Disconnect). The token stays in that browser only; the gist has your bets but not your password or settings.
  - **Mac files follow the phone:** `tools/sync-bets.js` copies the gist into `Logs/sports-algo-bets.json` (keeping its owner, password and settings) and the profile folder's `bets-open`, `bets-settled`, `bets-removed` and `bet-summary` files, and sends anything new back. Set up once with `node tools/sync-bets.js --setup` (token saved in `Logs/sync.json`, git-ignored); the first run backs the files up to `Logs/backups/before-sync/`. Also `--dry` and `--watch`. The paper-pick recorder runs it every minute by itself once it's set up (`--no-sync` turns that off). Chrome/Edge with the Logs folder connected also write synced bets straight into it.
  - New test: `test/sync.test.js` (fake GitHub gist API). Phone service worker cache bumped to `sa-m-3`.
- **Phone site feels like an app.** Add it to your home screen and it opens full screen with its own icon, and works offline (`m/sw.js` keeps the site's files and the last ESPN answers; the site's own files are always fetched fresh first, so a push shows up on the next open).
  - **Gestures:** swipe left or right to move between tabs (each tab keeps its scroll spot); swipe right on a game or team page to go back; pull down at the top of any page to refresh it; tap the tab you're on to glide to the top.
  - **Motion and feel:** tabs and days slide in from their side, pages glide into each other (Safari 18.2+, Chrome), gray shimmer rows while data loads, everything tappable sinks a little when pressed, a small buzz on phones that allow it, a short toast after logging a bet, and an offline notice.
  - **Glass tab bar:** the tab bar floats above the page as frosted glass, and the open tab sits on a glass pill that slides (with a little bounce) to whichever tab you tap.
  - **Get the app card:** on the second visit, a one-time card shows how to add it to the home screen (one-tap Install on Android). Also under More › Settings › App.
  - **Phone team page** (`m/team.html`, `js/phone/team.js`): team colors, record and standing, streak / last 10 / home / away, next game, results and games still to play. Opens from a team on the game page or a standings row.
  - **Game page is now a preview, not the lab:** smaller scoreboard, the model's top 3 picks only (*Log* opens a box with the line, your odds and the stake, filled in from the model and all changeable; a changed line is logged at your number with no model edge claimed), the lines as one small spread / total / moneyline grid (live once the game starts), no venue, no *Every live line* list, and no model card before or after the game.
  - New icons for the home screen (`img/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-apple-180.png`). New file `js/phone/app.js` (gestures, offline, install card, toast).
- **NBA model v1 (paper only).** A new NBA game table from ESPN game summaries (2016-17 to now, `model/build/nba.js`), 25 pregame features (`model/features/nba.js`), and a walk-forward backtest of the closing line plus a learned correction, comparing ridge regression with a small neural network written in plain JS (`model/backtesting/nba-v1.js`, results in `model/backtesting/results/nba-v1.md`). Result: no model beats the NBA line yet; the neural net did worse than ridge. `tools/paper-nba.js` logs every upcoming NBA game at the first line seen, with each model's correction, and grades it on closing-line value; it runs in the 9 AM paper pass. `model/ingest/espn-core-odds.js` now takes `--sport nba` (lines for 2023-24 and 2024-25, and opening lines), and the NBA downloader now covers October to September (the 2020 bubble playoffs and the July 2021 Finals). New test: `test/nba.test.js`. Extra backtests (`model/backtesting/nba-v1-explore.js`): no single feature, group, threshold, subset or simple home/favorite/over bias beats the line either. With opening lines (2023-24 on), one lead turned up: NBA totals picked by the starting weights (pace and an efficiency projection) beat the closing line by +0.74 points on average, and the 2026-27 holdout confirmed it only barely (+1.35 on 20 bets). It's paper-tracked as model `start`, not proven. Holdout check: `model/backtesting/nba-v1-holdout.js`.
- **Phone site stands on its own.** Nothing on the phone site sends you to the desktop pages any more (one small *Open the full desktop site* link stays at the bottom of More).
  - **Log bets from the phone:** every line on the game page (the model's picks, and *Every live line* under them) has a stake box (filled with the model's Kelly stake) and *Log bet*. It goes into the bet tracker exactly like the lab's ticket (rule, price, model %, edge, power, game state), marked `src: phone`. The page doesn't redraw while you're typing a stake.
  - **Paper model on the Picks tab:** the v6.2 paper record from `model/reports/paper-v62.json` (each market's record, ROI, CLV and verdict, then open and settled paper picks with their CLV), so the desktop Model page isn't needed.
  - **More tab** (fifth tab): who's logged in with record and profit, **Save my bet file** (a phone can't write into the passkey file by itself; logging out saves a copy first when it can't), log in or out; settings for odds format, market style and light/dark; and standings for every league (logos, W-L, GB, streak; college conferences fold open one at a time).
  - The game page drops *Open in the full lab*; the Now strip's bets without a game go to the Bets tab.
- **Phone site: game page, Picks and Bets tabs.** The tab bar is now Now, Games, Picks and Bets; *Full site* moved to the monitor icon in the header.
  - **Game page** (`m/game.html?sp=&id=&d=`): tap any game (Games tab, Now strip, Picks, an open bet) for the minimal lab: the scoreboard with logos, the model's chance to win for each side as a bar, the model's picks right now (price, model %, edge, power, stake; one look, so it says to check the price), the DraftKings lines pregame and live (spread with juice, total, moneylines), your bets on that game, a follow star, and *Open in the full lab*. Refreshes every 20 seconds while live.
  - **Picks tab:** every line the model likes right now, grouped by game (logos, score, clock), strongest first; lines still confirming show faded. The tab shows a green count. Links to the model page and the full Live Picks.
  - **Bets tab:** record, profit, ROI and money at risk, every open bet (live ones with the score and *Winning* / *Losing* / *Needs 3*), and the last 20 settled with W/L and profit. Log in button when nobody is logged in.
  - The Jump to dropdown works on every tab (games on Picks, Open and Settled on Bets). The Now strip's *All Live Picks* and *All bets* go to these tabs, and its Today list drops the color chips.
  - Shared phone pieces moved to `js/phone/ui.js` (PH); new `js/phone/views.js`, `js/phone/game.js`, `m/game.html`. `js/pages/now.js` takes `data-game`, `data-picks` and `data-bets` and shares its live games as `window.NOW`; the desktop is unchanged.
- **Phone site: every league, every day.** The Games tab and its *Jump to* dropdown now list every league, MMA and F1 included, even when there's nothing on: leagues with games come first, and empty ones sit at the bottom with *No games today* (*No fights today* for MMA, *No sessions today* for F1). MMA fights show each fighter's photo from ESPN (their corner color if the photo can't load) and the moneylines, with the loser faded after the fight. F1 sessions show the session, the race weekend, the time or status and the top three once it's run, and open ESPN's race page. Finished games keep their spread and total under the score. The dropdown opens and closes a little slower.
- **Phone site asks you to log in,** the same way as the desktop site: once per visit, with your passkey and its password. On an iPhone, which can't open a folder, pick your passkey file (`sports-algo-bets.json`, saved from the profile page's *Download file* into Files or iCloud Drive). Bets, My Teams and settings then load from it.
- **Phones open the phone site.** On a phone, the home page (`index.html`) sends you straight to `m/`. *Full site* in the phone tab bar takes you to the desktop site and keeps that phone there (remembered as `sa-full`), with a *Phone site* link in the menu to go back; opening `m/` again switches phones back to the phone site. Computers and tablets are never redirected.
- **Phone site, step 1 (v9 started early): `m/`.** A separate site made for one hand on a phone, at `m/index.html` (on GitHub Pages: `/SportsbettingAlgo/m/`). It shares the desktop's code and data (same ESPN loader, model, bet tracker and settings in the same browser); only the layout is new.
  - **Bottom tab bar:** Now, Games, Live Picks and Full site, in thumb reach, with the number of live games on the Games tab. Top bar with the time (Pacific) and the light/dark switch.
  - **Now tab:** the home page's Now strip (best live edges, your open bets, today) in one column with bigger rows; the game line under each bet wraps instead of cutting off the score.
  - **Games tab:** one day's games for NFL, NBA, NHL, MLB, CFB and CBB, grouped by league, live first. Each game is one compact scoreboard row: team logo and short name (no city; college teams by school), both scores (the winner's bright), the status in the middle (live in red, halftime in amber), and under it just the spread and total. Arrows or a swipe on the day change the day, and tapping the day goes back to today. Today's list refreshes every 20 seconds. Tap a game to open it in the lab (the desktop lab for now; a phone game view is a later step).
  - **Sticky section dropdown:** a *Jump to* bar sticks under the header on both tabs. It shows the section you're scrolled to, and tapping it drops down (animated, with a staggered list) every section of the tab: the three Now panels, or each league with its game count plus an *All games / Live only* switch on Games. Pick one to glide to it. Respects reduced motion.
  - **Add to Home Screen:** `m/manifest.webmanifest` and the iPhone meta tags, so it opens full screen like an app.
  - New files: `m/index.html`, `m/manifest.webmanifest`, `js/phone/phone.js`, `css/phone.css` (every rule scoped to the phone page, so desktop pages don't change). `js/pages/now.js` takes `data-base` and `data-schedule` so its links work from `m/`; on the desktop nothing changes.
  - Fix: the Today panel's date could show the day before for anyone outside Pacific time.
  - Fix: college football showed games from later in the week under today (ESPN's college football scoreboard answers with the whole week, so bowl games days away came along). `GL.fetchDay` now keeps only that day's college football games (Pacific) plus any live one, on every page.
  - Not yet: MMA on the Games tab, a phone game view, quick bet log, sending phones from the desktop home page to `m/`, offline support. Your bets show on the phone only once they're in that phone's browser (sync is v9's accounts work).
- **v7 UI rebuild, step 2: the home page's Now strip.** Three panels at the top of the home page, above Load a Game:
  - **Best live edges:** every live game run through the lab's model with its DraftKings live lines (the same check as Live Picks, with the same settings from the lab's Model and Staking tab), up to five suggested lines, at most two per game, strongest first, with price, edge, power and stake. Lines still waiting for a second update to confirm show faded as *confirming*. Click one to open the game in the lab. Read-only: paper picks are still logged by Live Picks and the recorder.
  - **Your open bets:** open bets from the tracker, live games first, with the score and how each stands right now (*Winning now* / *Losing now* for moneylines and spreads, *Needs 6 more* or *Over by 3* for totals), stake and to-win, plus the total at risk.
  - **Today:** how many games are live, to come and final, and the next five to start.
  - Updates every 20 seconds while the tab is open. New files: `js/pages/now.js`, `css/19-now.css` (written only with the design tokens). The home page now also loads `js/core/model.js`, `live.js` and `scan.js`.
- **v7 UI rebuild, step 1: design tokens and the stylesheet split.** Nothing looks different; this is the groundwork for the new desktop UI.
  - `css/styles.css` (224 KB, 2,600 lines) is now 19 files in `css/`, loaded in order by `css/styles.css`, which is just a list of `@import`s, so no page changed. The parts keep the old rule order exactly (later parts win ties), so the cascade is the same as before: `00-tokens`, `01-base`, `02-lab`, `03-header-home`, `04-profile`, `05-games`, `06-lab-bets`, `07-calendar`, `08-bracket`, `09-picks`, `10-lab-extras`, `11-team`, `12-menu`, `13-motion`, `14-polish`, `15-profile-players`, `16-standings-f1`, `17-f1`, `18-model`. Each file starts with a line saying what's in it.
  - **Design tokens** in `css/00-tokens.css`: a palette (`--gray-50` … `--gray-950`, `--yellow`, `--green`, `--red` …), the existing light/dark colors (`--bg`, `--ink`, `--mute`, `--line`, `--panel`, `--board`, `--home`, `--away`, `--mark` …, gathered from around the old file), fonts (`--font-text`, `--font-num`), radii (`--r-xs` … `--r-pill`, `--r-round`), and spacing (`--sp-1` … `--sp-7`) and type size (`--fs-xs` … `--fs-3xl`) scales for new work. About 600 lines now use the tokens instead of repeated hex colors, font stacks and radii.
  - Checked in a browser: all eight pages at desktop and phone width, dark and light, have identical computed styles before and after.
- **Football: first touchdown.** The lab's player stats for NFL and college games show who scored the game's first touchdown (name, team, quarter and clock) above the tables, with a *first TD* tag on that player's row. *First touchdown of the game* is a new player bet next to *Any touchdown*, with Yes or No instead of a line; it settles from ESPN's scoring plays (a defensive or return touchdown counts, and no touchdown in the game means Yes loses). New test: `test/firsttd.test.js`.
- **Model page** (`model.html`, in the menu): the paper-tracked v6.2 picks, NFL totals and college football spreads, each with the line it was logged at, the line now or at the close, a chart of every move, its closing line value and its result, plus each market's record, ROI and mean CLV with the verdict. The daily paper pass now also writes `model/reports/paper-v62.json` (`node tools/paper-v62.js --summary`), the copy the site reads; commit it to publish.
- **Bet tracker: beat the close.** Pregame moneyline, spread and total bets pick up the sportsbook's closing line (DraftKings via ESPN) once the game starts, and each bet shows whether it beat it and by how much. *Beat the close* in the Bets tab and on the profile adds it up. Saved in the bet file as `closing_line` (documentation/BETS_FORMAT.md).
- **Model backtests on 15 seasons** (NFL 2011–2025, college football FBS from 2013), scored against the closing lines:
  - **v5, the current model:** exactly as accurate as the betting market (Brier 0.211 vs 0.210 NFL, 0.178 vs 0.178 college), because it's built on the line. The site's picks made +11.7% (NFL) and +7.6% (college) at closing prices, but both ranges include zero, so that's not proven. The high-hit-rate (win-first) picks broke even in the NFL and lost about 5% in college.
  - **v6, Elo team ratings without the line:** less accurate than the market, with no information the line didn't already have. Its picks lost 5–7.5%.
  - **v6.1, the line plus a correction** from efficiency (EPA), rest, QB, injuries and talent: as accurate as the market overall, with two possible leads: NFL totals and college spreads. Its picks were roughly break-even, not proven.
  - **v6.2, a confirmation test with rules fixed in advance**, against opening lines: **NFL totals confirmed**, with the line moving toward the model's side by 0.8 points on average (barely above zero, 53 bets). College spreads were not proven.
  - Results: `model/backtesting/results/`.
- **Live paper tracking** of the model's NFL totals and college spreads: the recorder now also logs pregame lines (`PregameOdds/`), and a daily pass (`tools/paper-daily.js`, scheduled with `bash tools/install-paper.sh`; if its log says "Operation not permitted", give node Full Disk Access in System Settings → Privacy & Security) logs paper bets to `Logs/paper-v62.jsonl`. `node tools/paper-v62.js --report` shows the record and closing-line value. Paper only: no real bets.
- **Opening-line downloader** for the model (`model/ingest/espn-core-odds.js`): ESPN's per-game odds records, which carry NFL opening totals for 2014–2016 and 2023 on.
- **Fix: college football moneylines with home and away swapped** in the source data (neutral sites) are dropped from the game table. They made the first backtest show a fake +29%.
- **Lab: finished games no longer project a whole extra game.** When ESPN's final summary came without a period, the lab read it as the 1st quarter with the clock at 0:00 and projected three more quarters on top of the final score (a 116–106 final showed a projected 261–247). A followed game that's over now shows the actual result: 100% for the winner, the final score as the projected final, and no spread of outcomes. The period box is also set to the end of regulation (or overtime) when a game ends.
- **Lab: fair total no longer shows −150 on big totals.** The fair line was only searched between −150 and 400, so any total past 400 came back as −150. It now searches the outcomes' own range.
- New test: `test/final.test.js`.
- **Team rosters by importance**, for every league: starters first, by ESPN's depth chart (Brock Purdy before the 49ers' backup QBs), then the second string and so on, with practice squad and injured reserve last. Each player carries a tag such as "Starter · QB", "2nd · WLB" or "Rotation 1". College teams have no ESPN depth chart, so they're ordered by this season's team leaders.
- **Roster filters**: offense, defense or special teams (guards/forwards/centers in basketball, forwards/defense/goalies in hockey, hitters/pitchers in baseball), then any position in it.
- **Depth chart view** on the Roster tab: each formation (offense, defense, special teams; power play and penalty kill in hockey) with starter to fourth string and injury tags. College depth charts are built from the roster and season stats. Click a name to jump to the player's card.
- **Roster hover**: the player's row grows in place to show their last 5 games. Rest the pointer on any stat in the row (season or last game) to chart that stat instead.
- New test: `test/roster.test.js`.

#### v4.1 (2026-12-13)
- **F1 season page** (`f1.html`): the championship after any round of the season, for drivers or constructors, with a slider to step through it, each one's move and points that round, and a chart of points through the season. Below it is the full calendar: the podium, pole, fastest lap and sprint winner for each race run, and the session times in Pacific for races still to come.
- **F1 driver pages** (`f1.html?d=VER`): one driver's season race by race, with grid, finish, places gained, sprint, points, running total and championship place after every round, and upcoming races. Season totals include wins, podiums, poles, average finish and grid, DNFs and the teammate head-to-head. A points chart compares them with their teammate and the leader.
- **Folders reorganized**: the changelog and roadmap moved to `docs/`, the model plans to `model/backtesting/`, the site icons to `img/`. Retired files (the old single-file lab script and old downloads) moved to a local `_archive/`, and old profile backups to `Logs/backups/`. Page addresses are unchanged.
- Driver names on the F1 race cards, the F1 standings hover cards, League Standings (F1) and the menu all link to the new page. Past seasons go back five years.

#### v4.0 (2026-12-12)
- **Live odds log for the model.** The paper-pick recorder (`tools/record-picks.js`) now also records every live game's in-game spread, total and moneyline, with the score and clock, each time one of them moves. Today's lines go to `LiveOdds/YYYY-MM-DD.jsonl`, and each earlier day is compressed to `.jsonl.gz`. It's kept off GitHub and only records while the recorder is running and the Mac is awake. The format is in `tools/live-odds.js`.
- **Stats at a Glance** on the profile page: P&L, ROI and win rate by league, bet type, month and edge size, side by side.
- P&L Table: "Market" is now "Bet type", with player props, parlays, method of victory and rounds as their own rows. Imported CSV bets are sorted by their wording. The edge buckets now cover your own bets too, wherever an edge was logged.
- CSV import: a date-only Date column is read as that day in your time zone.
- **Playoff brackets** in League Standings for this season and the two before. They cover the NFL, NBA, NHL and MLB, the NCAA tournament and the College Football Playoff. Each round is a column, with every series or game next to the ones that fed it. The champion is shown on top, and you can rest the pointer on a matchup for each game's score.
- **College rankings**: the CFP committee rankings, the AP Top 25 and the coaches poll, each with record, points, first-place votes and the move since last week.
- **Jump to a conference**: a list under the college seasons that scrolls straight to a conference.
- Load a Game: the day picker and Today sit right after the clock instead of out at the far edge.
- This changelog, with every version from the first calculator on.

### v3: Live Picks, the recorder, profiles and F1

#### v3.7 (2026-12-12), `c4c9928`
- **Standings hover cards**: the hovered row grows into the team card, with no duplicated name or record. Works for all leagues and F1.
- **Game by period** card in the lab, showing each team's score by quarter, half, period or inning and the record going into the game. The pregame spread and total are checked after every period, followed by player scoring by period or the scoring plays.
- **Hover-open menu**: the menu opens on hover and closes when the pointer leaves it.
- **CSV import** on the profile page. The picker opens in the Logs folder, the bets are merged into your profile and saved into the Logs files, and duplicates are kept once. CSV export still goes to Downloads.
- **ESPN call cache**: identical calls are shared. Live scores, summaries and odds are reused for only 15 seconds. Standings and schedules are kept for minutes, rosters for hours and past seasons for 12 hours.
- An F1 tab in League Standings.

#### v3.6 (2026-12-12), `0436c46`
- Standings: team rows expand on hover into a team card with the logo, home and away records, last 10, streak, points per game and the last and next game.
- F1 standings: hover cards for drivers and constructors (team, number, wins, podiums, per-race points, headshots and team colors from Jolpica and OpenF1).
- Fixed League Standings getting stuck on loading.
- Fixed the lab opening the wrong game (for example an MMA fight) from a game card, including after logging in.

#### v3.5 (2026-12-12), `ea7eadb`
- F1 standings: drivers and constructors.

#### v3.4 (2026-12-12), `e2a7155`
- Your profile is the Logs folder, split into separate files (account, password, bankroll, open, settled and removed bets, settings, appearance, My Teams, following and more). Safari and Firefox still use one `sports-algo-bets.json` file.
- Logging in takes you to the home page.
- Open bets show stake → payout on game cards and in the summary.
- MMA fight bets in the lab: method of victory, round betting and going the distance, priced by the fight model and settled automatically.
- Formula 1 on the home page: schedule and results.

#### v3.3 (2026-12-11 to 12-12), `636c84d`
- Player Stats: sortable columns, a dot for who's in the game, a hover card with headshot, game photo and full name, FG, 3PT and PRA, and MLB batting and pitching tables.
- Profile: an Open bets tab with live scores and winning or losing now, and running P&L by bet or by date.
- A nightly 11:59 PM text of tomorrow's Comp and My Teams games.
- Password login with your user data in the file, Log out, and NCAA logos.

#### v3.2 (2026-12-10 to 12-11), `9ed8d1b`
- Lab layout: a Line tab, Model and Staking in the menu, chapters under the scoreboard, sticky section headers, and a minimizable Player Stats.
- Videos: 32 learning videos by topic.
- Recorder snapshots for model work.
- Team pages for the 2024 to 2026-27 seasons.
- Page transitions and animations, subtle gradients, a header that the menu folds away, and a profile photo.
- Profile: a P&L by month view that takes over Bets by Day, and faster card fade-ins.

#### v3.1 (2026-12-10), `870f489`
- Bet links to Robinhood and Polymarket US game pages, including a Robinhood link in alert texts.
- Chart hover odds. Bets link to their game. Rate a Line shows total ranges with over, under and inside chances. Max price 70%.
- P&L calendar week boxes with a weekly summary.
- MMA: fight cards, the fight model, Kalshi prices and Live Picks. Profile win rate by stake, calendar W-L and daily % gain.
- Stale-feed guards: picks are confirmed over two updates, the last minute is skipped, edge is capped and there are no flip-flops. A Bets tab for paper picks.

#### v3.0 (2026-12-10), `62ce558`
- Game of the Day (auto-followed), the CFP bracket page, special-game tags and the tab icon.
- Live Picks page: every live game priced by the model.
- Paper picks at ¼ Kelly, the Terminal paper-pick recorder, and alerts (Mac notification, phone push, iMessage) with restart on failure and start at login.

### v2: Sports Algo, a betting site on ESPN data

#### v2.2 (2026-12-10), `8bd2bfa`
- A bet ticket with contracts, bet links, a save button, follow and live views, team records, and your name in the header.
- Load-your-profile prompt and autosave to the bet file, which lives in Logs/ (kept out of git).
- Model pick, player stats and props, Other tab and parlays, a calendar view, and Pacific time.
- League Standings with Comp marks, a calendar with a live-now line, and game cards that pop up on hover.

#### v2.1 (2026-12-09), `a9dc9e7`
- Kalshi live prices with fee pricing, the bet tracker, the bet file format, the profile page and a phone layout.
- Live scores, Kalshi prices and live DraftKings lines on game cards and in the lab, with My Teams and Comp views.
- The lab keeps its game across a reload. Lines priced over 80% are never recommended. Bets settle when games go final.

#### v2.0 (2026-12-09), `f347402`
- Renamed to Sports Algo, with a live game feed from ESPN, Load Pregame from ESPN and colors for every team.
- Header menu, a home page with a league sidebar, and the YouTube Videos page.

### v1: the live betting calculator

#### v1.1 (2026-12-08), `84f61ef`
- NHL added, with a Kings vs. Sharks sample game.

#### v1.0 (2026-11-28), `16fb832`
- The original live betting calculator for college basketball, college football, the NFL and the NBA. You type the score, clock and lines. It has pregame lines, down-and-distance for football, a blowout slowdown in the final period, a halftime option, dark mode and save to a .txt file.
