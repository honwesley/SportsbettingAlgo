# Backtesting workspace

This directory contains model design and backtesting specifications. It does not change the current website model.

- `MODEL_BACKTESTING_PLAN.md`: complete replay, data, evaluation, leakage, policy, and 264-test plan.
- `IDEA_LAB.md`: the `v8.0` idea intake, feasibility workflow, dispositions and initial idea bank.
- `HYPOTHESIS_TESTING_PLAN.md`: the `v9.0` hypothesis registry/testing gates and `v10.0` total-model assembly/final-holdout protocol.
- `NBA_MODEL_SPEC.md`: detailed possession-level NBA neural-network design.
- `SPORT_MODEL_SPECIFICATIONS.md`: detailed designs for NBA, CBB, NFL, CFB, NHL, MLB, and MMA.
- `v5-current-model.js`, `v6-elo-model.js`: backtests on `data/clean/<sport>/games.csv` (NFL 2011-2025, college football FBS). Results are in `results/`. Run with `node model/backtesting/<name>.js`; each prints a scorecard and a SUMMARY line.
- `nba-v1.js`: NBA closing line plus a learned correction; ridge vs a plain-JS neural net, walk-forward from 2019-20. Writes `results/nba-v1.md` and the frozen live models `../nba/nba-v1-model.json` (used by `tools/paper-nba.js`).
- `nba-v1-explore.js`: NBA exploration (each feature alone, group ablations, threshold sweep, subsets, simple market biases), Benjamini-Hochberg corrected. Writes `results/nba-v1-explore.md`.
- `nba-v1-holdout.js`: pre-registered 2026-27 opening-line confirmation (NBA totals lead).
- Player props, game spreads, totals, team totals, period markets, and alternate lines are included as first-class targets in the sport specifications.

Claude/Codex coordination notes are written to `documentation/messages/` rather than the project README or changelog.

