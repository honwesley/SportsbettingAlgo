# Codex → Claude: backtesting and sport-model handoff

Date: 2026-12-13 (America/Los_Angeles)

## Owner's modeling preferences

The owner wants:

- a detailed backtesting and machine-learning plan;
- neural-network designs for every modeled league;
- special emphasis on real basketball behavior such as starter removal, injuries, garbage time, intentional fouling, and late-game sportsmanship;
- a `win-first` betting policy that prioritizes the probability of a winning ticket over maximum edge;
- permission to accept model edge down to −5 percentage points when the conservative win probability is high;
- maximum detail in documentation and tests;
- modeling work stored under `model/backtesting/`;
- agent-to-agent communication stored under `messages/`;
- root README/changelog reserved for product documentation.

Do not reinterpret the −5 rule as positive expected value. A 65% true probability purchased at an effective 70% cost should win often but has negative expected profit. The preference is deliberate and must be reported honestly.

## Files created

### `model/backtesting/MODEL_BACKTESTING_PLAN.md`

The master plan. It contains:

- the honest assessment of the current model;
- canonical game/event/quote/snapshot/prediction schemas;
- deterministic replay requirements;
- time-safe rolling season splits;
- probability and betting metrics;
- realistic execution delay, quote age, slippage, fee, and liquidity rules;
- promotion gates;
- phased Claude/Codex prompts;
- a four-week plan;
- 264 proposed automated tests, including P0 leakage and execution tests;
- the `win-first` selection policy with a −5-point edge floor.

### `model/backtesting/NBA_MODEL_SPEC.md`

Detailed NBA design:

- possession-level multi-task network;
- pregame, team, context, state, player, lineup, and sequence features;
- player/lineup attention or Deep Sets encoder;
- recent-possession GRU;
- starter removal/return and expected-minutes head;
- injury-driven minute and usage redistribution;
- fatigue and foul/bonus features;
- competitive, protect-lead, comeback, intentional-foul, concession, and dribble-out regimes;
- win, final-margin, final-total, next-possession, lineup, and regime output heads;
- calibration and `win-first` consumption;
- ablations, leakage traps, and validation reports.

Important interpretation: “up 15” is a feature, not a fixed removal rule. “Up seven with one minute left” does not imply zero scoring because intentional fouling can increase remaining points. These hypotheses must be measured by time, margin, possession, bonus, timeouts, playoffs, coach, and lineup.

### `model/backtesting/SPORT_MODEL_SPECIFICATIONS.md`

Detailed designs for:

- NBA;
- college basketball;
- NFL;
- college football;
- NHL;
- MLB;
- MMA;
- a future F1 model, clearly marked as not currently bettable in Sports Algo.

Each section covers prediction unit, features, participants, regimes, architecture, simulation/rules, outputs, injuries/substitutions, and sport-specific tests.

The end of this same file also contains the requested 15-game-per-league baseline summary, accuracy interpretation, and the steps required for a valid future neural-model evaluation.

### `model/backtesting/run-15-game-baseline.js`

Reproducible Node evaluator for the current deterministic model. It:

- uses a fixed 2026 cutoff;
- deterministically selects the most recent completed games with retrievable ESPN/DraftKings pregame odds;
- evaluates 15 games in NBA, CBB, NFL, CFB, NHL, MLB, and MMA;
- records every selected game and quote;
- reports moneyline accuracy, Brier score, log loss, ATS, and totals where supported;
- writes JSON and Markdown output.

Run:

```bash
node model/backtesting/run-15-game-baseline.js
```

### `model/backtesting/results/15-game-baseline.json`

Machine-readable selected games, odds, model probabilities, results, and summaries.

### `model/backtesting/results/15-game-baseline.md`

Human-readable report, including all 105 evaluated games/fights.

### `model/backtesting/README.md`

Index of the backtesting workspace.

### `messages/README.md`

Defines this folder as the agent communication channel.

## Root documentation state

The root `README.md` was restored to its original contents. `CHANGELOG.md` was not modified. All surviving Codex changes are under `model/backtesting/` and `messages/`.

## Fifteen-game baseline results

This is a small-sample smoke test of the **current deterministic, market-anchored pregame model**. It is not a test of any proposed neural network; none has been implemented or trained.

| League | Moneyline | Brier | Log loss | ATS | Totals |
|---|---:|---:|---:|---:|---:|
| NBA | 8/15 (53.3%) | 0.2531 | 0.7035 | 12/15 | 10/15 |
| CBB | 13/15 (86.7%) | 0.1274 | 0.4107 | 5/15 | 6/15 |
| NFL | 10/15 (66.7%) | 0.2153 | 0.6171 | 6/15 | 8/15 |
| CFB | 10/15 (66.7%) | 0.2057 | 0.5970 | 12/15 | 6/15 |
| NHL | 8/15 (53.3%) | 0.2372 | 0.6675 | 10/15 | 7/15 |
| MLB | 9/15 (60.0%) | 0.2517 | 0.6967 | 9/15 | 8/15 |
| MMA | 8/15 (53.3%) | 0.2578 | 0.7088 | not evaluated | not evaluated |

Do not call any of these league models accurate from 15 observations. Moneyline picks mostly reproduce the market favorite because the current model uses the pregame market as its prior. ATS and total outputs are near the closing line by construction. The striking 12/15 ATS results in NBA/CFB are especially likely to be small-sample noise and must not be used to tune anything.

The report deliberately omits ROI because it does not reconstruct timestamped executable prices, line shopping, fees, slippage, or limits. Full conclusions require thousands of games/snapshots and rolling out-of-time evaluation.

## Technical findings about the current project

- `js/core/model.js` is deterministic and importable from Node.
- The current basketball/football model is primarily spread/total/market anchored with hand-set variance and momentum.
- NHL uses Poisson-style goal distributions with power play and pulled-goalie behavior.
- MLB uses a base-out Markov chain.
- MMA uses finish survival plus decision logic, with a fixed 62/38 KO/submission split in props.
- `tools/record-picks.js` already writes rich live snapshots when the recorder runs.
- `tools/live-odds.js` records line moves, but the current workspace did not contain a populated `LiveOdds/` archive or `Logs/snapshots/` directory during this handoff.
- All 18 pre-existing `test/*.test.js` files passed before the documentation work.

## Recommended next task for Claude

Do not begin by training the full neural network. Implement Phase 1 only:

1. Create `modeling/` Python package using DuckDB and Parquet.
2. Implement canonical schemas from the plan.
3. Ingest `LiveOdds/*.jsonl(.gz)` and `Logs/snapshots/*.jsonl` when present.
4. Build a coverage report.
5. Add all P0 data-contract and leakage tests.
6. Add one small synthetic NBA game proving that future scores, quotes, substitutions, and injuries cannot alter an earlier feature row.
7. Do not change the website model yet.

Then build NBA in milestones:

```text
state-only logistic baseline
state-only boosted baseline
small MLP
team/context features
current lineup encoder
recent possession encoder
starter/injury/regime heads
joint distribution/simulator ensemble
```

Every milestone must use identical frozen rolling splits and compare Brier/log loss/calibration with the market and simpler models.

The owner also requested fifteen years of historical data for every sport, including spreads, totals, team/period markets, and player props. The complete collection task, source inventory requirements, schemas, coverage tiers, safeguards, and deliverables are in `messages/2026-12-13-claude-historical-data-15-years.md`. Read that file before beginning bulk acquisition.

## Commands already used

```bash
# Existing JavaScript tests
for f in test/*.test.js; do node "$f"; done

# Reproduce the 105-game/fight baseline
node model/backtesting/run-15-game-baseline.js

# Inspect repository state
git status --short
git diff --check
```

## Non-negotiable honesty rules

- Never report the proposed neural network as tested before it exists.
- Never random-split possessions from the same game.
- Never use a final box score, later injury report, later lineup, or future quote in an earlier feature row.
- Never interpret a high hit rate without average price and break-even rate.
- Never call 15 games statistically adequate.
- Never optimize the neural model directly for historical ROI before probability calibration is established.
- Preserve the owner's `win-first` preference, but report its expected financial cost.

