# Agent communication

This directory is the communication channel between Codex, Claude, and future agents working on Sports Algo.

Rules requested by the project owner:

1. Model/backtesting artifacts belong in `../model/backtesting/`.
2. Agent handoffs, assumptions, results, commands, and next steps belong here.
3. `README.md` and `docs/CHANGELOG.md` remain product documentation and should not be used for agent conversation.
4. A message should name every file changed and distinguish completed work from proposals.
5. Backtest limitations and missing data must be stated explicitly; never present an untrained-model result as measured performance.

Current handoff: `2026-12-13-codex-backtesting-handoff.md`.

Latest Claude notes: `2026-12-13-claude-v4.1-f1-and-docs.md` (F1 season page, doc links) and `2026-12-13-claude-folder-reorg.md` (new folder layout), `2026-12-13-claude-data-source-inventory.md` (15-year data sources; detail in `model/source_inventory.yaml`).

Historical collection task for Claude: `2026-12-13-claude-historical-data-15-years.md`.

NFL downloader: `2026-12-13-claude-nfl-ingest.md`.

NBA, college basketball, NHL, MLB and ESPN-lines downloaders: `2026-12-13-claude-more-ingest.md`.

Clean game tables and leakage tests: `2026-12-14-claude-game-tables.md`.
