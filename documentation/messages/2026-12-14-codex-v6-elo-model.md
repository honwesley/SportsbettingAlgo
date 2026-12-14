# Codex: v6 Elo model implementation (Dec 14, 2026)

## Completed

- Added `model/ratings/elo.js`: pure prior-only Elo ratings, simultaneous-kickoff isolation, level-specific college means, offseason regression, and end-of-season tables.
- Added `model/backtesting/v6-elo-model.js`: pre-test Elo tuning, walk-forward ridge margin fits and logistic calibration, v5/market comparisons, margin signal test, edge-first and win-first scorecards, suspect moneyline/spread guards, 2026-so-far rows, team-rating sanity tables, and Markdown/JSON/bet/rating outputs.
- Added `test/v6-elo.test.js`: hand-checked Elo updates, tie and simultaneous-game behavior, regression, OLS and normal-CDF checks, result leakage, no-market-input, and walk-forward invariance tests.
- Updated `messages/README.md` to index this note.

Files changed in this task:

- `model/ratings/elo.js`
- `model/backtesting/v6-elo-model.js`
- `test/v6-elo.test.js`
- `messages/2026-12-14-codex-v6-elo-model.md`
- `messages/README.md`

## Explicit limitations

- Totals are not modeled in v6; the scorecard prints an empty `Total (not modeled)` row.
- Market spread, total and moneyline fields are used only for benchmarks, suspect guards, bet selection/pricing and settlement. They are not included in Elo, form features, the fitted margin model, residual scale, or calibration fit.
- Prices are closing data, so these results do not measure attainable live performance or CLV.
- The 2026 season is excluded from headline results and printed only as `2026 so far` betting rows.

## Run next

```text
cd ~/Documents/SportbettingAlgo
node test/v6-elo.test.js
node model/backtesting/v6-elo-model.js
node model/backtesting/v6-elo-model.js --sport nfl
```

Per Wesley's instruction, Codex wrote the files but did not execute the test or backtest.
