# Model training and backtesting plan

Location: `model/backtesting/`. Claude handoff notes live in `documentation/messages/`.

This is the working plan for turning Sports Algo from a hand-tuned, market-anchored calculator into a measured live betting model. It is intentionally specific to the current code in `js/core/model.js`, `js/core/scan.js`, `tools/record-picks.js`, and `tools/live-odds.js`.

## The honest starting point

The project already has a useful foundation:

- deterministic pricing functions in `js/core/model.js`;
- separate engines for basketball/football, NHL, MLB, and MMA;
- live state parsing and line pricing;
- stale-feed guards;
- append-only snapshots and live-odds logs;
- unit and integration tests (all 18 existing `test/*.test.js` files passed on 2026-12-13).

It does **not** yet have a trained model or a true backtest. Most parameters are hand-set, and the current live price is sometimes used to infer the model's baseline. That means a comparison such as "the model predicted the live market well" can be circular. The first job is measurement, not a more complicated algorithm.

The most important distinction in this entire plan is:

> Historical play-by-play can train a probability model. It cannot by itself prove a betting edge. To measure ROI, obtainable price, slippage, stale lines, or CLV, each prediction must be joined to a market quote that was actually available at that timestamp.

Ten years of final scores are not ten years of live-betting backtest data. Preserve the `LiveOdds/` and `Logs/snapshots/` recorder data continuously; it is the hardest data to replace.

## Recommended first target

Start with **one model, one league, and one market**:

1. NBA live moneyline.
2. Predict home win probability at possession or 30-second checkpoints.
3. Use only information known at that checkpoint.
4. Compare against the no-vig live market.
5. Paper trade it for at least 6-8 weeks before expanding.

NBA is a good first target because there are many games, many state changes per game, consistent timing, and a much larger sample than NFL. Once the harness is correct, reuse it for spreads/totals and then other sports. Do not build five training pipelines at once.

## Primary objective: win probability first

The preferred betting style for this project is **winning a higher percentage of bets**, with edge and expected profit treated as secondary information rather than hard requirements. A bet may be accepted down to **−5 percentage points of model edge** when its conservative win probability is sufficiently high. This should be implemented in the **bet-selection policy**, not by training the probability model to maximize classification accuracy. The model should still be trained for well-calibrated probabilities using log loss/Brier score; the policy decides which calibrated probabilities are attractive enough to bet.

A pure win-rate objective has a measurable cost: repeatedly buying contracts at 85 cents with an 84% true win probability will win often but lose money over time. This project deliberately permits some of that tradeoff, but it must be visible in every result rather than being mislabeled as positive value. Use this lexicographic policy:

1. Reject bets below a minimum conservative model win probability (initial experiment: 60%, 62%, 65%, 67.5%, 70%).
2. Permit a configurable edge floor down to −5 points after fees, uncertainty adjustment, and slippage.
3. Reject prices above the configured maximum price.
4. Rank the remaining bets primarily by the **lower confidence bound** of win probability, not by edge.
5. Use edge, expected value, quote age, and price as tie-breakers.
6. Prefer no bet when the model is poorly calibrated or uncertain, even if its raw probability is high.

For example, if a calibrated model prices one selection at 70% and it costs 68%, while another is 58% and costs 48%, the existing edge-first ranking prefers the second. The win-first policy prefers the first. It may also take the first at a cost up to 75% if its conservative probability is still 70% and the configured edge floor is −5 points. That bet is expected to win more often than it loses, but it is also expected to lose money per dollar staked; the report must say both things.

Suggested policy output:

```text
model_probability = calibrated probability
probability_floor = lower confidence/shrinkage bound
cost = quoted probability + fees + slippage allowance
safety_edge = probability_floor - cost

eligible when:
  probability_floor >= minimum_win_probability
  safety_edge >= edge_floor              # preferred setting allows as low as -0.05
  cost <= maximum_price
  all stale-feed and exposure guards pass

rank by:
  probability_floor DESC,
  safety_edge DESC,
  expected_value DESC
```

The `probability_floor` can initially be a simple validation-derived shrinkage toward 50%, then later a bootstrap/conformal lower bound. It must be learned without looking at the test season. The −5 allowance applies to this conservative floor, not the model's more optimistic raw probability.

Maintain two named policies against the same probability model:

- `edge-first`: the current Power/edge behavior, retained as a benchmark.
- `win-first`: the preferred production candidate described above.

Every report must show both hit rate and profit. For `win-first`, make these headline metrics: win rate, average predicted win probability, calibration gap, average price paid, break-even win rate, ROI, drawdown, and number of bets. A high win rate below the price-weighted break-even rate is allowed under this preference, but it must be labeled **high hit rate / negative expected value**, with the expected cost and realized loss shown prominently. Report results separately for positive-edge bets, 0 to −2-point bets, and −2 to −5-point bets.

## What to build first

### Phase 0: freeze the current model as the benchmark

- Give the current parameters an immutable version, for example `legacy-v4.0`.
- Save every run's Git commit, parameter hash, feature-schema version, data cutoff, and random seed.
- Backtests must be reproducible from a clean checkout.
- Never overwrite a scorecard. A new model creates a new scorecard.

### Phase 1: normalize the data

Create a Python modeling area while keeping the browser model in JavaScript:

```text
modeling/
  README.md
  pyproject.toml
  src/sports_algo/
    ingest/
    features/
    models/
    evaluation/
  tests/
data/                         # gitignored
  raw/
  interim/
  processed/
models/                       # versioned manifests; large binaries gitignored
reports/backtests/            # compact JSON/CSV/HTML scorecards
```

Use Parquet for large event tables and DuckDB for local analysis. Keep the website dependency-free; export only a small JSON parameter/calibration artifact that browser JavaScript can load.

Minimum canonical tables:

**games**

```text
game_id, league, season, start_time_utc, home_team_id, away_team_id,
home_score_final, away_score_final, went_ot, venue_id, status
```

**events**

```text
game_id, event_id, event_time_utc, sequence, period, clock_seconds,
home_score, away_score, possession_team_id, event_type, payload_json
```

**quotes**

```text
game_id, quote_time_utc, received_time_utc, book, market, selection,
line, price_american, price_decimal, implied_probability, is_live,
source_sequence, source_latency_ms
```

**snapshots** (one row per prediction checkpoint)

```text
game_id, snapshot_time_utc, event_sequence, period, clock_seconds,
home_score, away_score, pregame features..., live-state features...,
label_home_win, label_home_margin, label_total, feature_schema_version
```

**predictions**

```text
run_id, model_version, game_id, snapshot_time_utc, market, selection,
model_probability_raw, model_probability_calibrated, market_probability_no_vig,
quoted_price, edge, action, stake, reason
```

### Phase 2: make a replay engine

The replay engine must process events in timestamp/sequence order. At each checkpoint it should:

1. expose only events and quotes received at or before the simulated time;
2. build features using a stateful replay, not the final box score;
3. produce a prediction;
4. locate the last quote known at that time;
5. apply a configurable execution delay (start with 10, 20, and 30 seconds);
6. take a bet only if a quote still exists at the delayed execution time;
7. settle from the official result;
8. write a decision record even when it passes.

Never silently forward-fill a live quote forever. Give each quote a maximum age and report how many decisions have no executable quote.

### Phase 3: establish simple baselines

Evaluate these before gradient boosting:

- always 50%;
- pregame no-vig moneyline held constant;
- current live no-vig moneyline;
- score-and-time logistic regression;
- the existing `model.js` model with momentum off;
- the existing model with its current settings;
- a regularized logistic model using pregame market plus game state.

If a complex model cannot beat regularized logistic regression out of time, do not ship it.

### Phase 4: train without time leakage

Use rolling-origin evaluation, never a random row split. Snapshots from one game are highly correlated and must never land in different splits.

Example for ten seasons (adjust to actual data availability):

```text
Fold 1: train 2016-2019, validate 2020, test 2021
Fold 2: train 2016-2020, validate 2021, test 2022
Fold 3: train 2016-2021, validate 2022, test 2023
Fold 4: train 2016-2022, validate 2023, test 2024
Fold 5: train 2016-2023, validate 2024, test 2025
Final shadow period: 2026 data, untouched until choices are frozen
```

Fit feature transformers, imputers, encoders, team ratings, hyperparameters, ensemble weights, and calibration using training/validation data only. The test season is opened once. The 2026 shadow set is not used to decide what to try next.

Good first fitted models:

- regularized logistic regression;
- HistGradientBoosting, LightGBM, or XGBoost with monotonic constraints where appropriate;
- isotonic regression or Platt calibration fit on the validation window;
- a conservative ensemble of the fitted model, simulation, and no-vig market.

Do not make a neural network the first model. The difficult parts here are correct timestamps, reliable labels, calibration, and execution—not model capacity.

## Metrics that decide whether a model is better

Report all probability metrics both overall and by league/period/price/edge bucket.

### Probability quality

- Brier score: mean squared error of probability forecasts.
- Log loss: strongly penalizes confident wrong predictions.
- Calibration intercept and slope.
- Reliability table/curve with sample count and Wilson or bootstrap intervals.
- Sharpness: distribution of predicted probabilities.
- AUC, as a secondary ranking diagnostic only; it does not measure calibration.
- Brier skill score versus the live no-vig market and pregame market.
- Incremental log loss versus the live no-vig market.

### Betting quality

- number of eligible bets and actually executable bets;
- turnover, P&L, ROI, yield, win rate, and average price;
- CLV in probability points and log-odds;
- ROI and CLV by predicted-edge bucket;
- maximum drawdown, longest drawdown, and daily worst loss;
- profit factor and average expected value at entry;
- exposure by game/day/league and correlated positions;
- bootstrap 95% confidence interval, resampled by **game**, not snapshot;
- probability ROI is above zero;
- sensitivity to 10/20/30/60-second execution delay;
- sensitivity to worse fills of 1, 2, 3, and 5 cents;
- sensitivity to fees and to removing the best 1%, 5%, and 10% of bets.

### Data quality

- games expected versus games captured;
- snapshot and quote coverage by minute/period;
- median and p95 gap between snapshots;
- quote age at decision time;
- score/line disagreement rate;
- duplicate, reordered, corrected, or impossible events;
- percentage of rows with missing pregame lines, live lines, possession, or clock;
- feed latency when it can be estimated.

Accuracy and historical ROI alone are not enough. A candidate ships only if it improves probability quality, calibration, and realistic execution/CLV without relying on a tiny subgroup.

## Required test catalog

The checkboxes below are the backlog. Each item should become an automated unit, property, integration, replay, or statistical regression test. Tests marked **P0** are required before trusting any backtest.

### A. Reproducibility and contracts

- [ ] **P0** Same raw data + config + seed produces byte-identical predictions.
- [ ] **P0** Every run records Git commit, data cutoff, schema version, parameter hash, and seed.
- [ ] **P0** A run refuses unknown feature-schema versions.
- [ ] **P0** A saved model cannot load with a mismatched feature order.
- [ ] **P0** All timestamps are timezone-aware UTC internally.
- [ ] Pacific date conversion is correct across DST start and end.
- [ ] Season identifiers cannot mix calendar year and ending year.
- [ ] Team aliases map to one stable team ID.
- [ ] Franchise relocations and renamed teams retain explicit lineage.
- [ ] Game IDs are unique within source and league.
- [ ] Re-running ingestion is idempotent.
- [ ] Raw files are immutable after checksum registration.
- [ ] Partially written JSONL lines are quarantined, not accepted.
- [ ] Gzipped and plain JSONL produce identical records.
- [ ] Input rows are processed deterministically when timestamps tie.

### B. Ingestion and data validation

- [ ] **P0** Every completed game has exactly two teams and one final result.
- [ ] **P0** Scores never decrease except an explicitly flagged source correction.
- [ ] **P0** Period and clock transitions are legal for each sport.
- [ ] **P0** Events after final status cannot become model features.
- [ ] **P0** Pregame quotes occur before scheduled start or are explicitly labeled late.
- [ ] **P0** Live quotes include book, market, selection, line, and price.
- [ ] Duplicate events with the same source ID collapse once.
- [ ] Conflicting duplicate events are quarantined and counted.
- [ ] Missing finals are excluded from supervised labels.
- [ ] Postponed/cancelled games never settle as losses.
- [ ] Overtime period numbering is normalized per sport.
- [ ] Neutral-site games are retained and correctly flagged.
- [ ] Doubleheaders use distinct game IDs.
- [ ] A price of 0, 1, impossible American odds, or invalid decimal odds is rejected.
- [ ] Home/away selection never flips during a game.
- [ ] Spread sign convention is constant in raw and normalized tables.
- [ ] Total lines remain unsigned and positive.
- [ ] Source corrections preserve both observed-at and effective sequence.
- [ ] Recorder restart does not duplicate finals or first quotes.
- [ ] Missing live odds do not erase the last valid quote.
- [ ] A stale last quote expires rather than forward-filling to final.
- [ ] Coverage report reconciles scoreboard game count with stored game count.

### C. Odds math and market normalization

- [ ] **P0** American, decimal, and probability conversion round-trips within tolerance.
- [ ] **P0** Two-sided proportional de-vig probabilities sum to 1.
- [ ] **P0** One missing side is flagged as estimated rather than called de-vigged.
- [ ] **P0** Spread and total pushes are excluded correctly from conditional win probability.
- [ ] Positive and negative American odds at equivalent probability agree.
- [ ] Fees are applied to acquisition cost exactly once.
- [ ] Exchange YES and NO contracts include push rules correctly.
- [ ] Sportsbook settlement and exchange settlement differ where rules differ.
- [ ] Odds with excessive vig are flagged.
- [ ] Line moves without price moves are preserved.
- [ ] Price moves without line moves are preserved.
- [ ] Best-price selection never looks past simulated execution time.
- [ ] Multiple books at the same timestamp choose the configured book or best executable price.
- [ ] CLV uses a defined closing quote and not a post-start accidental quote.
- [ ] CLV log-odds handles favorite and underdog symmetrically.

### D. Replay engine and leakage prevention

- [ ] **P0** Removing all events after time T leaves the prediction at T unchanged.
- [ ] **P0** Changing the final score cannot change any pre-final feature row.
- [ ] **P0** Changing a future quote cannot change an earlier decision.
- [ ] **P0** Pregame features for a game use only games completed before its start.
- [ ] **P0** Team ratings update after the game, never before it.
- [ ] **P0** Player season averages at T exclude later games and later minutes.
- [ ] **P0** Train/validation/test splits contain disjoint game IDs.
- [ ] **P0** All snapshots from one game remain in one fold.
- [ ] **P0** Scalers, imputers, encoders, calibration, and feature selection fit only on training data.
- [ ] Replay from raw events reaches the official final score.
- [ ] Replay interrupted and resumed produces identical state.
- [ ] Out-of-order events are deterministically reordered or rejected.
- [ ] A score correction invalidates/rebuilds affected later snapshots.
- [ ] A quote received after T but stamped before T is unavailable at T.
- [ ] Snapshot sampling frequency does not change a game's weight unexpectedly.
- [ ] One game with many events cannot dominate training unless explicitly weighted.
- [ ] Random-row splitting test intentionally fails the leakage audit.
- [ ] Feature names containing `final`, `result`, `winner`, or future windows are blocked/audited.
- [ ] Join tests prove every feature row has `feature_time <= prediction_time`.
- [ ] Label construction is isolated from feature construction.

### E. Generic probability invariants

- [ ] **P0** Every predicted probability is finite and in [0, 1].
- [ ] **P0** Mutually exclusive exhaustive moneyline outcomes sum to 1.
- [ ] **P0** Distribution mass sums to 1 within numerical tolerance.
- [ ] **P0** A completed non-tied game produces win probability 0 or 1.
- [ ] Tied symmetric teams at a symmetric state are near 50/50.
- [ ] Increasing home score while all else is fixed cannot reduce home win probability beyond tolerance.
- [ ] Decreasing time remaining while holding a lead cannot systematically hurt the leader.
- [ ] A better pregame home prior cannot reduce pregame home win probability.
- [ ] Higher total expectation cannot reduce all over probabilities.
- [ ] Moving a spread against a selection cannot improve that selection's cover probability.
- [ ] Expected home margin equals the mean of the margin distribution.
- [ ] Expected total equals the mean of the total distribution.
- [ ] Simulation results are stable across approved random seeds/sample sizes.
- [ ] Extreme but legal inputs return a controlled result, not NaN/Infinity.
- [ ] Missing optional inputs fall back explicitly and are tagged by source.

### F. Current `model.js` regression tests

- [ ] **P0** Freeze golden outputs for representative states in every league.
- [ ] **P0** `mom=0` removes every momentum contribution.
- [ ] Pregame spread and total reproduce their fair lines.
- [ ] With no pregame line, live-market inversion reproduces the live line.
- [ ] Live-derived baselines are not slowed a second time in blowouts.
- [ ] Max-price cap rejects otherwise positive-EV selections.
- [ ] Recommendation threshold is inclusive/exclusive exactly as documented.
- [ ] Recommendation ordering is deterministic on tied power and EV.
- [ ] Kelly is zero for non-positive EV.
- [ ] Stake is never negative or above bankroll/exposure limits.
- [ ] Same-side duplicate markets are not recommended twice.
- [ ] Opposing sides cannot both be actionable at the same timestamp after guards.
- [ ] Market source fields (`src`, `tsrc`) match the inputs actually used.
- [ ] Fair-line search remains stable near pushes and key numbers.
- [ ] Normal CDF and inverse agree throughout the allowed probability range.

### G. Basketball scenarios (NBA and CBB separately)

- [ ] Pregame 50/50 game starts near 50%.
- [ ] One-point lead with one second left is near-certain but accounts for possession/state.
- [ ] Tie at end of regulation retains overtime uncertainty.
- [ ] Halftime clock maps to correct time remaining.
- [ ] End-of-quarter state does not become end-of-game state.
- [ ] Intentional-foul situations increase late total variance/rate appropriately.
- [ ] Two-for-one opportunity changes possession expectation only when applicable.
- [ ] Bonus/double-bonus state affects late free-throw rate when available.
- [ ] Possession arrow is not treated as NBA possession.
- [ ] NBA 12-minute and CBB 20-minute period clocks never mix.
- [ ] College overtime structure is represented correctly.
- [ ] Large final-period leads trigger slowdown/garbage-time behavior.
- [ ] Equal score/time with home possession is more favorable than away possession.
- [ ] A scoring run matters only through the configured/learned feature and does not double-count score.
- [ ] Team totals reconcile with game total and opponent team total distributions.

### H. Football scenarios (NFL and CFB separately)

- [ ] Reachable-score distribution excludes impossible 1/2/4/5-point gains where appropriate.
- [ ] Key margins 3 and 7 have more mass than neighboring values.
- [ ] Spread push probability at -3 is nonzero and correctly settled.
- [ ] Possession at opponent 1-yard line is worth more than own 1-yard line.
- [ ] Fourth-and-long is worth less than first-and-10 at same field position.
- [ ] Goal-to-go parsing handles `G`, `goal`, and missing distance.
- [ ] Kneel-down state collapses opponent comeback probability correctly.
- [ ] No-timeout and three-timeout states differ late when timeouts become features.
- [ ] Two-point conversion choices preserve reachable scoring paths.
- [ ] Overtime rules are season- and league-specific.
- [ ] CFB overtime is not modeled as a timed NFL period.
- [ ] Safety, defensive conversion, missed PAT, and return-TD edge cases settle correctly.
- [ ] Possession changes after turnover without score.
- [ ] End-of-half drive is not treated like an ordinary midgame drive.
- [ ] A final-period blowout reduces remaining possessions without changing already scored points.

### I. Hockey scenarios

- [ ] Final hockey margin distribution contains no tie.
- [ ] Regulation tie transitions to overtime/shootout winner.
- [ ] Overtime goal ends the game immediately.
- [ ] Power play increases scoring rate for the advantaged team.
- [ ] Shorthanded scoring remains possible.
- [ ] Minor penalty ends on opponent power-play goal.
- [ ] Double-minor remaining time updates after a goal.
- [ ] Pulled goalie increases both trailing scoring chance and empty-net risk.
- [ ] Pull timing differs when trailing by one versus two.
- [ ] Score effects increase trailing-team shot rate when learned.
- [ ] Puck-line and moneyline settlement correctly includes OT/SO final goal convention.
- [ ] Pregame total inversion reproduces the market probability within tolerance.
- [ ] Goalie change only affects snapshots after it is known.
- [ ] Shootout goals do not inflate regulation total settlement.

### J. Baseball scenarios

- [ ] Base/out transition probabilities sum to 1 for all 24 states.
- [ ] Three outs ends the half-inning and clears bases.
- [ ] Bottom ninth is skipped when home already leads.
- [ ] Walk-off stops the game once the home team leads.
- [ ] Home loss still includes the completed bottom ninth.
- [ ] Extra innings start with the configured ghost runner for applicable seasons.
- [ ] Ghost-runner rules are season-specific.
- [ ] Doubleheader length/rules are season-specific when historical data includes them.
- [ ] Run distribution mass sums to 1 after truncation handling.
- [ ] More favorable base/out state cannot reduce expected runs.
- [ ] Bases loaded/no outs has greater expected runs than empty/two outs.
- [ ] Starting pitcher removal changes only future plate appearances.
- [ ] Batting order advances exactly once per completed plate appearance.
- [ ] Tie after nine proceeds to extras; non-tie does not.
- [ ] Run line and total pushes settle correctly.
- [ ] Suspended games and resumed games preserve sequence and date identity.

### K. MMA scenarios

- [ ] Fight winner probabilities sum to 1 absent draw/no-contest modeling.
- [ ] Finish + decision probabilities sum to 1.
- [ ] Method-of-victory children sum to parent win probability.
- [ ] Round-finish probabilities plus decision sum to 1.
- [ ] Finished earlier rounds have zero future finish probability.
- [ ] Three- and five-round fights use different horizons.
- [ ] Clock direction is normalized correctly from ESPN.
- [ ] Banked scorecard rounds cannot be changed by future information.
- [ ] A completed fight has deterministic winner/method/round settlement.
- [ ] Draw and no contest settle each market under its actual rules.
- [ ] KO/submission split is learned/versioned rather than silently fixed.
- [ ] Goes-distance quote inversion reproduces the quoted probability.
- [ ] Total rounds settlement uses exact finish time convention.
- [ ] Catchweight and changed scheduled rounds are stored explicitly.

### L. Stale-feed and execution realism

- [ ] **P0** Bet decision uses `received_time`, not only provider timestamp.
- [ ] **P0** Configured execution delay is applied before price lookup.
- [ ] **P0** A quote changed before simulated fill cannot be filled at the old price.
- [ ] **P0** Last-minute ban is applied to correct sport horizon.
- [ ] **P0** Edge above stale-line cap is passed and counted by reason.
- [ ] Same state/price must survive confirmation interval before paper entry.
- [ ] Price drift within 3 cents confirms; above 3 cents resets confirmation.
- [ ] Score change resets confirmation state.
- [ ] Opposite-side cooldown works across price changes on the same market.
- [ ] Recorder restart does not bypass confirmation/cooldown policy (or limitation is reported).
- [ ] Quote-age thresholds of 5/10/20/30 seconds are evaluated.
- [ ] Backtest reports results at multiple artificial latency assumptions.
- [ ] Slippage stress worsens price, never improves it.
- [ ] Suspended markets cannot fill.
- [ ] Limits/liquidity cap stake and record unfilled desired stake.
- [ ] No bet is entered after final or after market closure.
- [ ] Market availability bias is reported (which games/books have quotes).

### M. Training pipeline

- [ ] **P0** Feature/label row counts reconcile by game and season.
- [ ] **P0** Hyperparameter search sees validation folds only.
- [ ] **P0** Calibration sees validation predictions, not test labels.
- [ ] Fixed seed reproduces fitted parameters/predictions within tolerance.
- [ ] Categorical unknowns at inference do not crash.
- [ ] Missing-value indicators are stable between train and inference.
- [ ] Class/sample weighting is documented and tested.
- [ ] Snapshot weighting gives each game intended total weight.
- [ ] Early-season team uncertainty is larger than late-season uncertainty.
- [ ] Ratings regress toward league mean across offseasons as configured.
- [ ] Expansion/new teams receive an explicit prior.
- [ ] Feature importance/permutation logic runs only on held-out data.
- [ ] Monotonic constraints are checked on synthetic grids.
- [ ] Saved artifact predictions match in-memory model predictions.
- [ ] Browser-exported coefficients/trees match Python predictions on golden fixtures.

### N. Statistical backtest checks

- [ ] **P0** Metrics are computed once per forecast horizon/decision, not accidentally per duplicate row.
- [ ] **P0** Confidence intervals resample games/days, not correlated snapshots independently.
- [ ] **P0** Candidate is compared on the exact same eligible rows as baseline.
- [ ] Brier and log-loss hand calculations match a tiny fixture.
- [ ] Calibration bins include right/left boundaries exactly once.
- [ ] Empty bins are represented safely.
- [ ] Wilson/binomial intervals match a reference example.
- [ ] Bootstrap is deterministic under a fixed seed.
- [ ] ROI settlement handles win/loss/push/void and fees.
- [ ] Multiple bets in a game are grouped for clustered uncertainty.
- [ ] Multiple-testing count is reported for explored variants.
- [ ] Performance is shown by season, not only pooled.
- [ ] Worst-season and leave-one-season-out results are shown.
- [ ] Removing top-profit bets is included as fragility analysis.
- [ ] Threshold sweep is calculated on validation, then frozen for test.
- [ ] Edge buckets are frozen before viewing test ROI.
- [ ] Market comparison uses no-vig probabilities consistently.
- [ ] Calibration is assessed separately before and after calibration layer.
- [ ] Sample counts accompany every subgroup metric.

### O. Betting policy and risk

- [ ] Fractional Kelly formula matches hand-worked examples.
- [ ] Kelly stake shrinks as uncertainty increases.
- [ ] Maximum stake per bet is enforced.
- [ ] Maximum exposure per game is enforced.
- [ ] Maximum daily exposure/loss limit is enforced.
- [ ] Correlated same-game positions share an exposure cap.
- [ ] Open stake reduces available bankroll.
- [ ] Push/void returns stake exactly.
- [ ] Bankroll never becomes negative from accepted bets.
- [ ] Rounding to sportsbook/exchange stake increments is conservative.
- [ ] Drawdown circuit breaker blocks new entries and records why.
- [ ] Policy changes create a new policy version independent of model version.
- [ ] Backtest distinguishes model edge from staking-policy contribution.
- [ ] Flat-stake results are always shown beside Kelly results.
- [ ] **P0** Win-first policy accepts or rejects a negative-edge bet according to its configured edge floor.
- [ ] **P0** Win-first ranking sorts primarily by conservative win probability, not raw edge.
- [ ] **P0** A bet below the −5-point edge floor is rejected even when its raw win probability is high.
- [ ] Minimum-win-probability thresholds are selected on validation data only.
- [ ] Probability shrinkage/lower bound is fit without test-season outcomes.
- [ ] Edge-first and win-first policies use identical underlying model predictions.
- [ ] Win-first reports average price and break-even win rate beside actual win rate.
- [ ] Negative-edge win-first results are labeled and split into 0 to −2 and −2 to −5 buckets.
- [ ] The backtest quantifies dollars/ROI surrendered for each additional point of hit rate.
- [ ] Tied conservative probabilities use edge/EV/quote age as deterministic tie-breakers.
- [ ] No-bet behavior is tested when no selection clears both confidence and price constraints.

### P. Deployment and monitoring

- [ ] Python and browser inference agree on golden snapshots.
- [ ] Unknown model version fails closed to benchmark, not arbitrary output.
- [ ] Prediction latency stays below the defined budget.
- [ ] Missing artifact shows a visible diagnostic.
- [ ] Feature drift report compares live versus training distributions.
- [ ] Calibration drift is reported on rolling completed-game windows.
- [ ] Quote coverage and recorder gap alerts trigger on fixtures.
- [ ] Shadow model cannot place/record a real recommendation.
- [ ] Rollback restores prior artifact and scorecard reference.
- [ ] A canary set runs before model promotion.
- [ ] Production decisions preserve full explanation/audit inputs.
- [ ] Model promotion requires explicit scorecard approval.

## Backtest experiment matrix

Every serious scorecard should include, at minimum:

```text
Models:
  pregame market / live market / legacy mom=0 / legacy current / logistic / boosted / ensemble

Execution delays:
  0s (diagnostic only), 10s, 20s, 30s, 60s

Price penalty:
  0, 1c, 2c, 3c, 5c worse

Decision thresholds:
  validation-selected primary threshold plus a frozen reporting grid

Slices:
  season, league, market, quarter/period, time remaining, price bucket,
  edge bucket, favorite/underdog, home/away, score margin, quote age,
  regular season/playoffs, data source/book

Staking:
  $1 flat, 0.10 Kelly, 0.25 Kelly; always show flat stake first
```

The zero-delay/no-slippage result is an optimistic diagnostic, not the expected result.

## Model promotion gate

A candidate may replace the current model only when all of these hold on untouched out-of-time data:

- no leakage or data-contract P0 failures;
- better or statistically indistinguishable Brier and log loss versus the previous model;
- calibration slope and intercept within predefined tolerances;
- no major period/price subgroup is catastrophically worse;
- positive mean CLV after realistic delay and price penalty;
- ROI is not dependent on fewer than 5% of bets;
- bootstrap interval and sample size are reported honestly;
- at least 6-8 weeks of live shadow/paper behavior agrees with the replay directionally;
- browser and Python predictions match on golden fixtures;
- rollback artifact is ready.

For the preferred `win-first` policy, promotion requires that observed win rate is consistent with the model's predicted win rate and remains stable across seasons. It does **not** require win rate to exceed the price-weighted break-even rate: the explicit user preference permits negative edge down to −5 points in exchange for more winning tickets. Promotion must quantify the price of that preference—expected loss, realized ROI, and dollars surrendered per additional point of hit rate—and keep negative-edge stakes separately capped. The underlying probability model still must be calibrated; a confident but miscalibrated model is not a valid reason to accept negative edge.

Positive historical ROI is not, by itself, a promotion gate. Optimize probability quality and CLV first; treat ROI as a noisy downstream result.

## Data sources to evaluate

Do not assume ESPN's current public endpoints will supply a stable ten-year archive. Cache raw responses and comply with each source's terms.

- NFL: [nflverse data schedule and play-by-play](https://nflreadr.nflverse.com/articles/nflverse_data_schedule.html).
- MLB: [pybaseball Statcast documentation](https://github.com/jldbc/pybaseball/blob/master/docs/statcast.md) and its Baseball Savant field reference.
- NHL: [MoneyPuck methodology/data](https://www.moneypuck.com/about.htm) includes downloadable historical shot data.
- College basketball: [College Basketball Data API availability](https://api.collegebasketballdata.com/data-availability) reports play-by-play coverage for most seasons from 2006 onward.
- NBA: evaluate NBA stats/play-by-play sources, but verify historical coverage, rate limits, and terms before committing the pipeline.
- Historical odds: this is the likely paid bottleneck. Before buying anything, request a sample containing timestamped in-game quotes, book, line, price, and update time, then run the ingestion/coverage tests above. "Closing odds" alone are insufficient for a live model.

## How to work with Claude and Codex

Give the coding agent one phase with explicit acceptance criteria. Do not ask it to "build the whole ML model." Keep the scorecard and tests in the repository so a new conversation can continue without relying on chat memory.

### Prompt 1: scaffold without choosing a fancy model

```text
Read README.md, CHANGELOG.md, ROADMAP.md, MODEL_BACKTESTING_PLAN.md,
js/core/model.js, js/core/scan.js, tools/record-picks.js, and tools/live-odds.js.

Implement only Phase 1 of MODEL_BACKTESTING_PLAN.md:
- a Python modeling package using DuckDB + Parquet;
- canonical game/event/quote/snapshot schemas;
- ingestion for the existing LiveOdds/*.jsonl(.gz) and Logs/snapshots/*.jsonl;
- P0 data-contract tests;
- a coverage report CLI.

Do not train a model yet. Do not change the website model. Preserve raw data.
Run all JS and Python tests and document exact commands and outputs.
```

### Prompt 2: replay and leakage audit

```text
Implement Phase 2 only. Build deterministic timestamp-ordered replay and a
feature-time/received-time leakage audit. Add the P0 tests from sections B and D.
Produce a tiny synthetic fixture where future score, final result, and future
quote changes provably cannot alter an earlier prediction row. Do not train yet.
```

### Prompt 3: baselines

```text
Implement the baseline scorecard: 50%, pregame no-vig, live no-vig, legacy
model with momentum 0, legacy current model, and regularized logistic regression.
Use rolling-origin game-level splits. Report Brier, log loss, calibration,
coverage, and paired differences on identical rows. Do not report betting ROI
on rows without timestamped executable quotes.
```

### Prompt 4: execution backtest

```text
Add the execution simulator using quote received_time, quote expiry, 10/20/30/60
second delays, 1/2/3/5-cent adverse fills, fees, flat stakes, and 0.10/0.25 Kelly.
Add all P0 tests in sections C, L, N, and O. Bootstrap by game. Produce one JSON
scorecard and one readable HTML/Markdown report. Do not tune on the test season.
```

### Prompt 5: candidate model

```text
Train one NBA live-moneyline candidate (regularized logistic then one boosted
tree model). Tune only in rolling validation folds. Calibrate on validation.
Compare on the untouched test season and the exact same eligible snapshots as
all baselines. Include feature ablations and latency/slippage stress tests.
Do not modify production unless the documented promotion gate passes.
```

Ask the agent after every phase to:

- show changed files;
- state every assumption;
- run all relevant tests;
- identify leakage risks;
- produce a small inspectable fixture;
- update this plan/checklist and add a changelog entry;
- stop before purchasing data, changing production recommendations, or using the test set for tuning.

## The first four weeks

### Week 1

- Keep the recorder running and back up `LiveOdds/` and `Logs/snapshots/`.
- Version/freeze the existing model.
- Add the Python scaffold, schemas, ingestors, and coverage report.
- Implement all P0 contract and leakage tests.

### Week 2

- Ingest one NBA season first.
- Build deterministic event replay and checkpoint generation.
- Reconcile randomly sampled replays to official finals by hand.
- Run 50%, pregame-market, and score/time logistic baselines.

### Week 3

- Add rolling-origin folds and calibration reports.
- Compare legacy model, logistic model, and live market on the same snapshots.
- Freeze the first report template and scorecard JSON schema.

### Week 4

- Join the locally recorded timestamped odds.
- Add delay, stale-quote, adverse-fill, fees, and flat-stake backtests.
- Start a shadow model. Do not use real money to validate it.

## What “getting good at this” looks like

The durable skill is not finding a high historical ROI configuration. It is building a process that makes self-deception difficult:

- preserve what was known and when it was known;
- begin with a strong market baseline;
- split by time and game;
- calibrate probabilities;
- use realistic fills and latency;
- make fewer modeling decisions after seeing test results;
- demand robustness across seasons and slices;
- keep paper trading until live behavior matches the backtest;
- risk only amounts whose total loss would not affect your life.

The immediate next engineering task is Phase 1 ingestion and data-contract tests—not selecting XGBoost parameters.

## Required market coverage

The finished backtest must not evaluate moneyline alone. Each sport should evaluate every market for which trustworthy timestamped odds and settlement data exist:

- game moneyline/winner;
- full-game spread/run line/puck line;
- full-game total;
- team totals;
- first-half, second-half, quarter, period, inning, round, or drive markets where supported;
- alternate spreads and alternate totals;
- player props;
- method/round props for MMA;
- correlated same-game positions only after the joint outcome model is validated.

Player props require player participation, role/minutes/opportunity, result, line, price, book, and timestamp. A final player box score without the offered historical line cannot measure betting ROI. When historical prop odds are unavailable, the system may evaluate prediction error and calibration against the realized statistic, but it must label that as a **forecast test**, not a betting backtest.

For the future 500-game runs, reports must show moneyline, spread, total, team-total, and prop performance separately. Never combine them into one headline accuracy number. A game can generate many correlated props, so confidence intervals must cluster by game and ideally by date. Report the number of games, distinct players, distinct markets, and individual wagers.
