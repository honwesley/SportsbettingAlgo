# Hypothesis testing and total-model assembly

**The pipeline (D-024, Wesley 2026-12-14): Idea → Hypothesis → Backtest → Total Model.**
Ideas become falsifiable hypotheses first. Backtesting comes *after* the hypothesis and exists to
**verify or rebuke** it — a backtest with no registered hypothesis is exploration, not evidence, and
its result cannot enter the Total Model. The Total Model is assembled only from hypotheses the
backtests confirmed, because that is how we know what belongs in it.

This is the required path after `v8.0` Idea Lab. Backtesting is Stage B below: it runs only on a frozen, registered hypothesis, and its job is to verify or rebuke that hypothesis — not to search for a model. Existing leads found by earlier backtests (CFB spreads, NFL totals, NBA totals, NHL totals) enter this pipeline by being written up as hypotheses and re-tested under these rules before they can feed the Total Model; their earlier results are discovery evidence. Raw ideas first receive permanent idea IDs and a feasibility/leakage review in `IDEA_LAB.md`. Only ideas marked **Promote** become frozen hypotheses in `v9.0`; discovery performance is not confirmation. Every promoted hypothesis must pass the same evidence gates before it can affect the total model.

## The four data zones

1. **Discovery data:** explore, debug, estimate plausible effect size and decide whether an idea is testable. Results here generate a hypothesis; they never confirm it.
2. **Hypothesis confirmation data:** an untouched season or forward sample assigned before the confirmatory test. It decides Confirmed, Rejected or Inconclusive for that hypothesis.
3. **Total-model build data:** after hypothesis decisions are frozen, combine confirmed components, fit joint weights and interactions, and calibrate the total model. Confirmation data may enter this build only after its hypothesis verdict is recorded.
4. **Total-model final holdout:** never used for hypothesis selection, component design, tuning, weighting, calibration or thresholds. It is opened once for the locked total model. Live paper tracking follows it.

If a clean confirmation or final holdout does not exist, the test waits for forward data. Reusing a dataset under a new filename does not make it unseen.

## Hypothesis registry

Each hypothesis gets a permanent ID such as `H-NBA-001`. Register these fields before its confirmation data is examined:

| Field | Required content |
|---|---|
| ID and title | Stable ID and one falsifiable claim |
| Mechanism | Why the effect should exist, not just a correlation found in a search |
| Sport and market | League, moneyline/spread/total/prop, pregame or live |
| Direction | Expected sign and the side/selection it favors |
| Inputs | Exact features and when each is known |
| Population | Seasons, game states, inclusions and exclusions |
| Discovery evidence | Dataset and exploratory result that motivated the test |
| Primary endpoint | One decisive metric: normally incremental log loss/Brier for win prediction or line-move/CLV for betting information |
| Secondary endpoints | Calibration, ROI, hit rate and segment checks; clearly non-decisive unless registered otherwise |
| Baseline | Current champion and market benchmark |
| Effect threshold | Minimum useful improvement, not merely `p < 0.05` |
| Test and uncertainty | Estimator, game/week clustered bootstrap or other sampling unit |
| Multiplicity family | The related hypotheses corrected together with Holm |
| Sample and stopping | Fixed N or power calculation, allowed interim looks and futility rule |
| Confirmation data | Locked season/date range or forward start timestamp |
| Code and data hashes | Git SHA, spec hash, feature schema and data cutoff |
| Decision rule | Exact Confirmed, Rejected and Inconclusive boundaries |

Changing a claim, feature, population, endpoint or decision rule after looking at confirmation results creates a new hypothesis ID.

## Stage A: discovery

- Explore only in the discovery zone.
- Report every tested variant, including failures.
- Use false-discovery-rate control such as Benjamini-Hochberg only to decide what deserves confirmation.
- Treat implausibly large ROI or effects as data bugs until the joins, timestamps and leakage checks pass.
- Estimate the sample required to detect the minimum useful effect.
- End with a frozen registry entry and a spec hash, or stop the idea as untestable.

## Stage B: backtest to verify or rebuke (isolated confirmation)

- Run the frozen hypothesis once, as a backtest, on its assigned confirmation data. The backtest answers one question: does the evidence verify the hypothesis, rebuke it, or leave it inconclusive?
- Correct related hypotheses as a family with Holm. Do not split one idea into many families after seeing results.
- Resample at the game, week or event level that preserves dependence; never treat correlated snapshots as independent games.
- Compare with both the current champion and the market.
- Record one verdict:
  - **Confirmed:** correct direction, clears the registered minimum effect and multiplicity-adjusted statistical gate, passes leakage/data checks, and is not driven by one fragile subgroup.
  - **Rejected:** wrong direction or the registered futility/rejection boundary is met.
  - **Inconclusive:** correct direction but insufficient evidence or sample. It waits for more forward data and is not treated as zero or included in the total model.
- A confirmed betting-information hypothesis still does not prove profit. CLV/line movement and ROI claims stay separate.

## Stage C: candidate library

Confirmed hypotheses become versioned candidate components. Store the hypothesis ID, implementation path, feature contract, applicable population, coefficient/engine version and confirmation report. Rejected and inconclusive ideas remain in the registry so they are not rediscovered and retested without disclosure.

Confirmation makes a component eligible, not mandatory. Two individually confirmed signals may be redundant. The total-model build must measure each component's incremental contribution when the others are present.

## Stage D: total-model assembly (`v10.0`)

1. Freeze the eligible component list before fitting.
2. Build one joint model per sport/market from confirmed components only. Keep the market as the baseline prior.
3. Fit weights and explicitly registered interactions on total-model build data. Shrink or remove components that add no incremental validation value.
4. Calibrate probabilities on a separate build-zone validation slice.
5. Freeze the architecture, features, weights, calibration, policy settings and hashes.
6. Open the final holdout once. Compare the locked total model with the previous champion and the no-vig market.
7. Ship to live paper tracking only if probability quality and calibration improve without a material regression in protected leagues, periods or price bands. Betting ROI remains a separate, higher-evidence claim.

The final holdout cannot be used to repair `v10.0`. A change after opening it becomes `v10.1` and needs new forward data.

## Required outputs

- `model/backtesting/hypotheses/registry.json`: every hypothesis and its status.
- `model/backtesting/hypotheses/H-<SPORT>-NNN.json`: frozen test specification and SHA-256.
- `model/backtesting/results/hypotheses/H-<SPORT>-NNN.md|json`: full result and verdict.
- `model/total/total-model-vN.json`: locked component list, weights, calibration and hashes.
- `model/backtesting/results/total-model-vN.md|json`: final-holdout scorecard.

No hypothesis result or total-model result may be described as proven without these artifacts and its required untouched data.
