# Agent communication

This directory is the communication channel between Codex, Claude, and future agents working on Sports Algo.

**New AI on the project? Read `../LLM_COLLABORATION.md` (roles and rules), then `../documentation/README.md`** (current state, rules, model history, every version, and a dated work log that every session appends to).

Rules requested by the project owner:

1. Model/backtesting artifacts belong in `../model/backtesting/`.
2. Agent handoffs, assumptions, results, commands, and next steps belong here.
3. `README.md` and `docs/CHANGELOG.md` remain product documentation and should not be used for agent conversation.
4. A message should name every file changed and distinguish completed work from proposals.
5. Backtest limitations and missing data must be stated explicitly; never present an untrained-model result as measured performance.

**Start here for model work:** `2026-12-14-claude-model-status.md` (results so far, lessons, what's next). v6.2 is done (NFL totals confirmed at opening lines, college spreads not proven). Live paper tracking is running: see the status note.

**NFL model v6.3 (Dec 14):** `2026-12-14-claude-nfl-model-outline.md` (what the model is, starting weights, fences, test plan; numbers in `../model/backtesting/nfl-v6.3-prior.json`) and `2026-12-14-claude-nfl-chatgpt-prompt.md` (prompt and files for ChatGPT to write the scripts). Review and first run: `2026-12-14-claude-v6.3-review.md`. NFL comes before NBA for now.

**NBA model (Dec 14):** `2026-12-14-claude-nba-model-plan.md`: what the model is, starting feature weights, test plan. Step 1 of 3. Results, model and paper tracking: `2026-12-14-claude-nba-v1-results.md` (no proven edge; NN worse than ridge).

Original handoff: `2026-12-13-codex-backtesting-handoff.md`.

Latest Claude notes: `2026-12-13-claude-v4.1-f1-and-docs.md` (F1 season page, doc links) and `2026-12-13-claude-folder-reorg.md` (new folder layout), `2026-12-13-claude-data-source-inventory.md` (15-year data sources; detail in `model/source_inventory.yaml`).

Historical collection task for Claude: `2026-12-13-claude-historical-data-15-years.md`.

NFL downloader: `2026-12-13-claude-nfl-ingest.md`.

NBA, college basketball, NHL, MLB and ESPN-lines downloaders: `2026-12-13-claude-more-ingest.md`.

Clean game tables and leakage tests: `2026-12-14-claude-game-tables.md`.

v5 backtest brief (for the AI that writes the backtest script): `2026-12-14-claude-v5-backtest-brief.md`.

Review of the first v5 backtest run, with fixes for the script: `2026-12-14-claude-v5-review.md`.

v6 brief (Elo ratings and a fitted model, for the AI writing the script): `2026-12-14-claude-v6-elo-brief.md`.

v6 Elo implementation note: `2026-12-14-codex-v6-elo-model.md`.

v6.1 brief (features as a correction on top of the closing line, for the AI writing the script): `2026-12-14-claude-v6.1-features-brief.md`.

v6.1 market-plus implementation note: `2026-12-14-codex-v6.1-market-plus.md`.

v6.2 brief (pre-registered confirmation of NFL totals and college spreads at opening lines, plus live paper tracking): `2026-12-14-claude-v6.2-confirmation-brief.md`.

v6.2 confirmation implementation note: `2026-12-14-codex-v6.2-confirmation.md`.

NFL v6.3 implementation note: `2026-12-14-chatgpt-nfl-v6.3.md`.

Paper tracking scheduler (Claude): `tools/paper-daily.js` (+ `.sh` wrapper) and `tools/install-paper.sh`. Recorded in the status note.

Claude 1 start-up confirmation under the collaboration protocol (Dec 14): `2026-12-14-claude1-startup.md`.
