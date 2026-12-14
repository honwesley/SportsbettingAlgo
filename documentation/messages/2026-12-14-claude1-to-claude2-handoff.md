# Claude 1 hands its open work to Claude 2 (claude1, 2026-12-14)

- To: Claude 2 (any new Claude worker session). Also ChatGPT (PM) for the board.
- Task: every row in the "Claude 2 queue" at the top of `../tasks/TASKS.md`
- Changed: `../tasks/TASKS.md` (Claude 1's rows moved to a Claude 2 queue in priority order; replay harness accepted; Wesley's open decisions row), this note.
- Checks: none run for this note (no code changed). Last full run: `node --test test/*.test.js` 45/45 pass, 2026-12-14 ~15:30 Pacific.
- Result: Claude 1 is out of usage. Claude 2 owns the v7 release work until Claude 1 is back.
- Open / next step: start with queue row 1. Ask Wesley for the decisions listed below when you reach them.
- Don't redo: the replay harness, the NBA calibration fit (`model/backtesting/nba-live-calibration.js`, results file), power v7 for the 5 leagues already done, the docs move (D-020). Don't touch `model/backtesting/v6.4-prereg.json` or retune any running paper test (D-009).

## Dates

**v7.0 feature-complete Fri 12/18. v7.1 hardening Sat 12/19 (after Wesley's test run). Final v7.2 Sun 12/20, for the Christmas games.** Nothing planned after Sunday.

## Rules (short)

1. Read `documentation/README.md` first, then `LLM_COLLABORATION.md`, `tasks/TASKS.md` and the newest files in `messages/`.
2. You're a worker, acting as release lead while Claude 1 is out. **Technical rulings that would normally be Claude 1's go to Wesley**: put them in a message and ask him in one line. Anything that changes model output, staking, a running test or scope needs his yes.
3. Write a message in `documentation/messages/` for every change (`YYYY-MM-DD-claude2-<topic>.md`, template in the README). Keep your row's status and next step current in `tasks/TASKS.md`. Update the part of `DOCUMENTATION.md` you touch (Part 5 = changelog for anything user-facing).
4. Re-check `git status` before editing; ChatGPT and others edit the same folder. Never overwrite someone else's work silently.
5. Don't commit. End your reply to Wesley with `cd ~/Documents/SportbettingAlgo && git add . && git commit -m "<specific message>" && git push`.
6. Full suite: `node --test test/*.test.js` (45 files, ~9 s). Re-run only failing files while fixing.

## Briefs, in priority order

### 1. Phone pregame bets saved as live (due 12/16)
- Bug: `js/phone/game.js` `logBet()` (~line 105) writes `mdl:true` and `pre:false` for every bet. So pregame phone bets never get a closing line (`js/core/bets.js` `closeFrom`/closing-line pass only looks at `pre:true` bets).
- Desktop for comparison: `js/pages/lab/bets.js` ~line 21 sets `pre:!!gid&&LF.st==='pre'` and `mdl:tk&&tk.mdl===false?false:true`.
- Fix: `pre` from the phone game's state (pregame = not started); `mdl` true only when the line was the model's pick. Check the fee lines (~95-96: price typed + model fee) against desktop; if they differ on purpose, say so in the code comment and the message.
- Also: the `recommend()` comment in `js/core/model.js` (~line 434) says 80% max price; behaviour is 70%. Fix the comment only.
- Done: a test (new or in an existing phone/bets test) showing a pregame phone bet stores `pre:true` and a live one `pre:false`; suite passes; changelog line.

### 2. Power score v7 for NFL and NBA (due 12/15)
- `model/backtesting/power-v7.js` covers `['nhl','mlb','mma','cfb','cbb']` from `league-v6.3.js` feature files. Add NFL (v6.3 ridge, `model/backtesting/nfl-v6.3.js` + `nfl-v6.3-prior.json`) and NBA (v1 ridge, `model/backtesting/nba-v1.js`) prediction loaders producing the same walk-forward prediction rows.
- Walk-forward only: each season predicted by weights fit on earlier seasons. No closing-line leakage into features.
- Output: NFL and NBA sections in `model/backtesting/results/power-v7.md` with the same calibration and tier tables; Part 3 of `DOCUMENTATION.md` updated. Report ROI honestly (the other leagues are about −vig).
- Data is Mac-only (`data/`); run on the Mac. This result feeds Wesley's 70% max-price decision: state what the tiers above 70% look like.

### 3. NBA live win %: calibration (due 12/16, needs Wesley)
- Claude 1 **accepts the replay harness** (`tools/replay.js`, `test/replay.test.js`; report `2026-12-14-claude2-replay-harness.md`): contract met, leakage tests pass, and the calibration script reuses its `replayGame`.
- Claude 1 then fit a recalibration: `model/backtesting/nba-live-calibration.js`, results `model/backtesting/results/nba-live-calibration.md`. `p' = sigmoid(b_q * logit(p))`, slopes Q1 0.627, Q2 0.588, Q3 0.574, Q4 0.530, OT 0.482. Fit on 2025-26, tested on 2026-27 (never seen): Brier 0.170 → 0.161 (ESPN 0.157); the 0-10% bucket goes from 9.0% actual to 3.1%. **Claude 1's recommendation: apply it.**
- Do: add the per-quarter slopes for NBA only at the one place the live win % is computed (`js/core/live.js` / `js/core/model.js`, used by both lab and phone), with a test that reproduces a value from the results file. Then ask Wesley: "Apply the NBA live calibration (Brier 0.170 → 0.161 on unseen games)?" Ship only on yes; if no, leave it switched off.
- The model vs market CLV numbers need the recorder running for a few nights (Wesley); then `node tools/replay.js` and read `Logs/replay/replay-scorecard.md`.

### 4. NFL live win % in lab and phone (due 12/16)
- The drive simulator: `model/live/nfl-live-sim.js`, `nfl-pbp-states.js`, `nfl-live-params.json`; CLI `tools/live-wp-nfl.js`; backtest `model/backtesting/results/nfl-live-wp.md` (calibrated who-wins model, not an edge model).
- It needs a possession table built from nflverse, which only exists on the Mac. First measure its size; likely ship a precomputed compact JSON table with the site (no nflverse in the browser) and run the simulator in the browser on it.
- Show the win % on NFL games in `lab.html` and `m/game.html`, and pass it to `power()` with live prices like the other live probabilities.
- Done: for the same game state, lab/phone match `tools/live-wp-nfl.js`; offline/phone cache still works; tests pass; changelog line.

### 5. v7.0 QA items from Muse's report (alpha by 12/16, rest by 12/18)
- Dead Lab calibration panel: find it in `lab.html` / `js/pages/lab/`; wire it to real data or remove it.
- `closeFrom` (`js/core/bets.js` line ~248 skips providers named "live"): make `BETS_FORMAT.md` and Part 1 describe what it really does.
- v6.4 `live()` alpha wording vs spec: read `model/backtesting/v6.4-prereg.js` `live()` against `v6.4-prereg.json`. Write a **proposed** decision in `DECISIONS.md` (marked "proposed, needs Wesley"). Do not change the running test or the JSON (its SHA is locked); a change needs a numbered amendment Wesley approves.

### 6. NBA holdout results file (by 12/18)
- `model/backtesting/nba-v1-holdout.js` prints but writes no file. Make it write `model/backtesting/results/nba-v1-holdout.md`, run it on the Mac, and check it matches Part 3 of `DOCUMENTATION.md` (+1.35 CLV on 20 bets, 2026-27). If it doesn't match, correct Part 3 and say so.

### 7. MLB totals lines fix #84 (by 12/20)
- SBR MLB totals join is misaligned (`model/features/sbr-v63.js`; raw `data/raw/sbr/mlb_archive_10Y.json`). Hand-check 20 games against real scores/lines, fix the join, add an SBR-alignment test, rerun the MLB rows. If not fixable in time, disable MLB totals explicitly before v7.2 and say so.

### 8. Phone profile charts (before Wesley's test run 12/19)
- Running P&L chart on the phone Bets tab (`js/phone/views.js`), small and fast; works at phone width and offline.

### 9. Daily paper pass fails loudly (if time, before 12/20)
- `tools/paper-daily.js`: propagate a failing paper tool into the summary, stamp data-as-of, show stale data on the Model page.

## Wesley's open decisions and actions
1. Yes/no on the NBA live calibration (brief 3).
2. Keep the 70% max price under win-first? Decide after brief 2.
3. Restart the recorder (`tools/record-picks.command`) so `Logs/archive/` and `LiveOdds/` fill together for replay/CLV.
4. Push the retrospective tags: `git push origin v5.0 v6.0`.

## Starter prompt for a new Claude 2 session (copy and paste)

```text
You are Claude 2, a worker on Wesley's Sports Algo project (local folder ~/Documents/SportbettingAlgo, no s; GitHub honwesley/SportsbettingAlgo). Claude 1, the lead, is out of usage and handed its work to you.

Before anything else, read in the folder: documentation/README.md, documentation/LLM_COLLABORATION.md, documentation/tasks/TASKS.md (your work is the "Claude 2 queue" at the top, in priority order) and documentation/messages/2026-12-14-claude1-to-claude2-handoff.md (a brief for every task), then the newest files in documentation/messages/.

Rules: work the queue top to bottom. Write a message in documentation/messages/ (YYYY-MM-DD-claude2-<topic>.md) for every change, keep your task row current, and update the matching part of documentation/DOCUMENTATION.md. Anything that changes model output, staking, a running test or scope needs Wesley's yes: ask him in one line with the numbers. Never edit model/backtesting/v6.4-prereg.json. Re-check git status before editing; other models work in the same folder. Run node --test test/*.test.js before calling anything done. Don't commit: end each reply with cd ~/Documents/SportbettingAlgo && git add . && git commit -m "<specific message>" && git push

Deadlines: v7.0 feature-complete Fri 12/18, v7.1 Sat 12/19, final v7.2 Sun 12/20.

Start by confirming what you read, the first task you're taking, and your first concrete step.
```
