# ChatGPT: NFL v6.3 implementation (Dec 14, 2026)

## Completed

- Added `model/features/nfl-extra.js`, a streaming nflverse play-by-play feature builder with same-kickoff batching, prior QB state, decayed offense/defense/pace/pass rate, recent O/U and ATS residuals, snap-weighted injuries, half-life variants and season coverage.
- Added `model/ml/ridge-prior.js`, cyclic coordinate descent for ridge toward starting weights with hard fences and fence reporting.
- Added `model/ml/mlp.js`, a seeded one-hidden-layer residual network with standardized inputs, zero output initialization, Adam, mini-batches, L2 decay, last-season early stopping, ensembles and serialization.
- Added `model/backtesting/nfl-v6.3.js`, including prior hashing, λ/half-life/weight-decay tuning, 2016–2025 walk-forward tests, a separate 2026 holdout, closing and opening rows, frozen v6.2 comparisons, exactly eight Holm-adjusted headline tests, week-block bootstraps, pass rules, labeled exploration, permutations, result files and refit-only weights.
- Added `tools/paper-nfl.js`, append-only daily paper tracking at the first recorded line, v6.3 versus frozen v6.2, settlement at the recorded close, `--report` and `--dry-run`. It never places real bets.
- Appended the three requested v6.3 commands to `tools/paper-daily.js` and changed no other lines there.
- Added `test/ridge-prior.test.js`, `test/mlp.test.js` and `test/nfl-v6.3.test.js`.
- Linked this note from `messages/README.md`.

Files created or changed in this task:

- `model/features/nfl-extra.js`
- `model/ml/ridge-prior.js`
- `model/ml/mlp.js`
- `model/backtesting/nfl-v6.3.js`
- `tools/paper-nfl.js`
- `tools/paper-daily.js`
- `test/ridge-prior.test.js`
- `test/mlp.test.js`
- `test/nfl-v6.3.test.js`
- `messages/2026-12-14-chatgpt-nfl-v6.3.md`
- `messages/README.md`

## Choices and limitations

- `inj_def_sum` is the sum of both teams' front-seven and secondary starter-equivalents. Spread injuries retain the existing four home-minus-away v6.1 fields.
- Pace is prior decayed offensive plays per team-game, centered on the league-to-date mean. Neutral pass rate uses the outline's 20–80% win-probability and quarters 1–3 definition.
- At-open rows assume the previous starter: QB change and downgrade are zero, while QB quality and rookie status come from that previous starter. Weather and injuries use training means. At-close rows use the actual starter and recorded values.
- Week bootstrap blocks are `season:week`, preventing identically numbered weeks in different seasons from mixing.
- ESPN opening spreads are retained when present. Missing opening totals or spreads are counted in coverage and skipped only for that opening-market calculation.
- The outline's 8-game streak window, fewer-than-100-dropback rookie definition, neutral-situation cutoffs, test windows, bootstrap count/seed and alpha are not represented in `nfl-v6.3-prior.json`. They are isolated as fixed outline rules/constants; the JSON remains unchanged.
- The extra CSV contains previous-QB EPA/rookie support columns in addition to the requested model features and IDs. These support construction of honest at-open rows and are not extra model inputs.
- A no-argument feature refresh always builds the default half-life and, once a frozen weights file exists, also refreshes its selected half-life. This keeps the exact three appended daily commands valid even when tuning chooses 4, 8 or 12 instead of 6.
- “Not worse than v6.2” is implemented as nonnegative mean paired squared-error improvement; the 95% paired interval is always printed. MLP replaces ridge only when the MLP-versus-ridge improvement interval is wholly above zero, exactly as specified.
- No data download, generator, test, backtest, refit or paper command was executed. Results must not be described as measured or proven until Wesley runs them.

## Commands to run

```text
cd ~/Documents/SportbettingAlgo
node model/features/nfl-extra.js --half-life 4
node model/features/nfl-extra.js --half-life 6
node model/features/nfl-extra.js --half-life 8
node model/features/nfl-extra.js --half-life 12
node test/ridge-prior.test.js && node test/mlp.test.js && node test/nfl-v6.3.test.js
node model/backtesting/nfl-v6.3.js
node tools/paper-nfl.js --dry-run
node tools/paper-nfl.js && node tools/paper-nfl.js --report
```

Optional permutation check and weekly refit:

```text
node model/backtesting/nfl-v6.3.js --permutations 200
node model/backtesting/nfl-v6.3.js --refit-only
```
