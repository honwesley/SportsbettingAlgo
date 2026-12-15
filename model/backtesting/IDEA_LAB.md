# Idea Lab

`v8.0` is the intake and feasibility stage before formal hypothesis testing. Its job is to turn raw ideas into testable specifications without confusing brainstorming or discovery results with evidence.

**The pipeline (D-024, Wesley 2026-12-14): Idea → Hypothesis → Backtest → Total Model.**
Ideas become falsifiable hypotheses first. Backtesting comes *after* the hypothesis and exists to
**verify or rebuke** it — a backtest with no registered hypothesis is exploration, not evidence, and
its result cannot enter the Total Model. The Total Model is assembled only from hypotheses the
backtests confirmed, because that is how we know what belongs in it.

No idea is backtested as a model component before it is written as a hypothesis (step 3 below). Discovery poking is allowed to check an idea is testable; it proves nothing.

## Workflow

1. Give every idea a permanent ID such as `I-NBA-001` and record its source and date.
2. Check the idea against the existing registry so failed or duplicate ideas are not silently recycled.
3. Write the hypothesis: one falsifiable claim with a direction ("X improves Y by at least Z in population P"), plus the mechanism — why the information could improve win probability or price estimation. If it cannot be stated so a backtest could rebuke it, it stays an idea.
4. Check that the inputs are available for free, timestamped before the prediction, and joinable without leakage.
5. Prototype only on discovery data and record every material variant tried.
6. End with one disposition: **Promote**, **Park**, **Merge**, **Reject**, or **Needs data**.
7. A promoted idea becomes a frozen `H-<SPORT>-NNN` entry for `v9.0` Hypothesis Lab. Discovery performance does not count as confirmation.

## Initial idea bank

These are research prompts, not validated claims. Each needs an owner, sport/market, available-before-prediction timestamp, endpoint, and minimum useful effect before promotion.

### Team strength and uncertainty

- Opponent-adjusted rolling offense and defense with recency decay.
- Dynamic home advantage by team, venue, crowd, neutral site and season.
- Rating uncertainty that widens early in a season or after major roster turnover.
- Schedule-strength and fatigue adjustments that distinguish strong and weak recent opponents.
- Roster continuity, coaching changes and scheme changes as rating-reset signals.

### Availability, schedule and environment

- Injury impact weighted by expected minutes, snaps, usage or position value.
- Starting quarterback, goalie, pitcher and high-usage-player changes.
- Rest, back-to-backs, three-in-four stretches and travel distance.
- Time-zone changes, altitude and unusual start times.
- Wind, temperature, precipitation, roof state and park/venue effects.

### Matchups and game mechanics

- Pace interaction rather than using each team's pace independently.
- Style mismatches: shooting profile, rebounding, turnovers, fouls, run/pass efficiency and special teams.
- Basketball lineup combinations, foul trouble, bonus state and intentional-foul endings.
- Football down/distance, field position, timeouts, fourth-down behavior and two-point decisions.
- Hockey strength state, goalie quality, score effects and goalie-pull timing.
- Baseball batter/pitcher handedness, times through the order, pitch count and bullpen availability.
- MMA fighter-specific striking, grappling, defense, cardio and finish method.

### Market behavior and live state

- Whether the market reacts slowly or overreacts after scores, injuries, penalties or substitutions.
- Cross-book disagreement and quote dispersion where free, timestamped prices exist.
- Opener-to-current movement conditioned on news and game-state freshness.
- Key-number and push effects for football spreads and totals.
- Juice-aware line comparisons instead of treating equal point lines as equal prices.
- Feed-lag and stale-quote detection as an abstention signal, not a betting edge.

### Regimes and decision policy

- Playoff, tournament, bowl, rivalry and elimination-game behavior.
- Early-season, post-break and rule-change regimes.
- Referee and umpire tendencies only when assignments are known before prediction.
- Model disagreement as an uncertainty signal for abstaining or shrinking stakes.
- Uncertainty-aware fractional Kelly, correlated exposure limits and daily drawdown rules.
- Separate win-first and edge-first policies so prediction quality is not confused with profitability.

## Required artifact

Create `model/backtesting/ideas/registry.json` when the first batch is triaged. It should retain every idea and disposition, including rejected and merged ideas. Only promoted ideas cross into the hypothesis registry described in `HYPOTHESIS_TESTING_PLAN.md`.
