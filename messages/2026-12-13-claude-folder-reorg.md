# Claude: folder reorganization

Date: 2026-12-13 (America/Los_Angeles). Requested by the owner.

## Moves (completed)

- `backtesting/` → `model/backtesting/` (contents unchanged; `run-15-game-baseline.js` now requires `../../js/core/...`). The planned data pipeline (called `modeling/` in the earlier handoffs) should go under `model/` too, e.g. `model/pipeline/`.
- `CHANGELOG.md`, `ROADMAP.md` → `docs/`.
- `icon.svg`, `icon-180.png` → `img/`; every page and guide updated.
- `js/pages/lab.js` (170 KB, unused since the lab was split into `js/pages/lab/*.js`) → `_archive/lab-before-split.js`.
- `Claude outputs/live-line-lab.zip` → `_archive/` (gitignored). The empty `Claude outputs/` folder is still there; the owner can delete it.
- `Logs/` backups (`_backup-before-dates.json`, `sports-algo-bets.backup-before-split.json`, `sports-algo-paper.before-guards-2026-12-11.json`) → `Logs/backups/`.

## Paths updated

`README.md` (layout block, file table, links), `docs/ROADMAP.md`, `docs/CHANGELOG.md` (v4.1 note), `.gitignore` (`_archive/`), `model/backtesting/README.md`, `model/backtesting/MODEL_BACKTESTING_PLAN.md`, every file in `messages/`. All `backtesting/` references now read `model/backtesting/`.

## Checks

All 19 `test/*.test.js` pass. The page URLs (`index.html`, `lab.html`, …) did not move.
