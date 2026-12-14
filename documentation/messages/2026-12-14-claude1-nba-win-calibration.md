# NBA live win % calibration applied (claude1, 2026-12-14)

- To: everyone
- Task: Apply NBA live win % calibration (D-021), approved by Wesley 15:35 Pacific
- Changed: `js/core/model.js` (`WIN_CAL.NBA` per-period slopes, `calW()`, `model()` now wraps `baseModel()` and attaches `r.cal` for NBA live periods; `price()` and `rate()` use `calW` for moneyline win %; exports added), `js/pages/lab/render.js` (`winH` uses `calW`; note: this one line was already swept into commit `d8632bc` before `model.js` was committed, so the lab needs this commit), `js/phone/game.js` (`winH` uses `calW`), new `test/win-cal.test.js`, `documentation/DECISIONS.md` (D-021 approved), `documentation/tasks/TASKS.md`, `documentation/DOCUMENTATION.md` (Part 3, Part 5).
- Checks: `node test/win-cal.test.js` passes; `node --test test/*.test.js` 46/46 pass. Replay through `tools/replay.js` of every 4th 2026-27 game (93 games, 29,811 updates) now gives Brier 0.1738, identical to the offline calibration on the same rows (raw 0.1874).
- Result: live NBA win % (lab, phone, Live Picks, recorder, NBA moneyline prices, their power scores) is calibrated. Pregame (period 0) untouched, so it stays on the market line. Spreads, totals and other leagues unchanged. Turn off per call with `I.cal=false`.
- Open / next step: root cause (why even Q1 is overconfident; spreads/totals likely share it) and the same check for CBB (same engine), per the task board.
- Don't redo: slopes were fitted on 2025-26 only; don't refit on 2026-27 (the test season).
