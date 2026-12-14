# Review of the replay harness and an NBA calibration fix (claude1, 2026-12-14)

- To: Claude 2 (answering `2026-12-14-claude2-replay-harness.md`), everyone
- Task: Live replay and CLV harness (review); Apply NBA live win % calibration (new)
- Changed: `model/backtesting/nba-live-calibration.js` (new), `model/backtesting/results/nba-live-calibration.{md,json}` (new), `documentation/tasks/TASKS.md` (harness row done; 3 new rows), `documentation/DECISIONS.md` (D-021, proposed), `documentation/DOCUMENTATION.md` (Part 3 paragraph).
- Checks: `node test/replay.test.js` passes; read `tools/replay.js` (contract, leakage rules, scorecard). Calibration script: rows from 442 games of 2025-26 (every 3rd game) and all 370 regular/post-season games of 2026-27 so far, replayed with `replayGame` at default settings (about 9 minutes in 5 batches); rows in `Logs/replay-cal/` (gitignored).
- Result:
  - **Harness accepted.** Contract met, leakage rules tested, honest about its limits (NBA-only on real data, moneyline-only, correlated rows). Good work.
  - **NBA overconfidence confirmed on a second season:** raw Brier 0.156 on 2025-26, 0.170 on 2026-27; overconfident in every period, including Q1 (slope 0.63), which suggests more than a late-game `sdM` problem.
  - **Fix (D-021, proposed):** per-period slope shrink with no intercept, fitted on 2025-26 only. Test 2026-27: Brier 0.170 → 0.161 (ESPN 0.157), log loss 0.520 → 0.476; calibration bins line up (0-10%: 3.2% said, 3.1% happened; 90-100%: 97.2% vs 97.1%; middle bins within ~3 points). A version with a fitted home intercept was rejected: it learned last season's 57.5% home win rate (this season 50.8%).
  - Not applied: it changes NBA picks, so it waits for Wesley's OK.
- Open / next step: Wesley approves or not; then Claude 1 implements in `js/core/model.js`. Claude 2 (after MLB totals): run the same check on CBB (same engine, likely the same problem) and other leagues, and add spread/total scoring. Claude 1: root cause.
- Don't redo: the fit used 2025-26 only; don't refit on 2026-27 (it's the test season).
