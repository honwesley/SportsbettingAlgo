# Sport-by-sport model specifications

This document defines the predicted modeling architecture for every sport currently represented by Sports Algo. NBA has a deeper companion specification in `NBA_MODEL_SPEC.md`.

## Shared principles

Every sport uses the same outer system:

```text
timestamped raw events and quotes
        ↓
deterministic replay and state reconstruction
        ↓
pregame prior + live state + participants + recent sequence
        ↓
sport-specific neural model and/or simulator
        ↓
calibration on later validation data
        ↓
joint final-outcome distribution
        ↓
market pricing
        ↓
win-first or edge-first selection policy
```

Shared outputs:

- calibrated home/competitor win probability;
- a sport-appropriate final margin or winner distribution;
- a final total/duration distribution;
- uncertainty or conservative probability floor;
- predicted participant availability;
- an explanation record containing the major state changes;
- prices for every supported market derived from one coherent outcome distribution.

## Required betting markets

Every sport model must price more than winners:

```text
moneyline / winner
spread, run line, puck line, or handicap
full-game total
team totals
period/quarter/half/inning/round markets
alternate lines
player props
```

The exact prop families differ by sport, but they should be generated from the same participant/opportunity simulation as the game forecast. This prevents incoherent predictions such as projecting a low team total while independently projecting every scorer over.

For every priced market, retain:

```text
market and selection identity
line
model probability and uncertainty floor
book probability and de-vig method
price, fee, slippage allowance, and quote time
settlement rule
result and push/void reason
```

Shared constraints:

- only information observable by the prediction timestamp;
- game-level rolling time splits, never random event splits;
- historical market as a prior and benchmark, not a label to copy;
- a simple logistic/boosted baseline before a neural model;
- calibration outside the training window;
- execution backtests using quote received time, expiry, delay, slippage, and fees;
- all model changes compared on identical rows;
- negative-edge `win-first` selections reported separately.

---

# NBA

## Unit and architecture

Possession-level multi-task neural network with player/lineup attention, recent-possession GRU, and auxiliary starter-removal/regime heads. Full design: `NBA_MODEL_SPEC.md`.

## Essential live state

```text
score, period, game/shot clock, possession
timeouts, team fouls, bonus, personal fouls
ten players on floor and available bench
minutes, stint length, fatigue, injury state
last 8-20 possessions and substitutions
pregame market and team/player priors
```

## Essential behaviors

- normal rotation and lineup strength;
- intentional fouling and free-throw targets;
- comeback three-point/pace behavior;
- protect-lead pace;
- starter removal and possible return;
- injury-driven minute redistribution;
- dribble-out versus required shot-clock attempt.

## Outputs

Win probability, final margin/total distributions, spreads, team totals, quarter/half markets, next-possession points/duration, player continuation, expected remaining minutes, game regime, and player-stat distributions for points, rebounds, assists, threes, steals, blocks, turnovers, and combinations.

---

# College basketball (CBB)

## Why it needs a separate model

CBB is not NBA with 20-minute periods. It has wider talent gaps, more teams and sparse team histories, different bonus rules, a 30-second shot clock, more zone defense, less stable lineups, more variable venues, neutral-site tournaments, and different late-game coaching patterns.

## Unit

Possession-level model with team/lineup encoders. Player embeddings should shrink much more aggressively than NBA because minutes, roles, transfers, and data coverage are less stable.

## Pregame features

```text
no-vig moneyline, spread, total
opponent-adjusted offense and defense
tempo
effective field-goal percentage
turnover, offensive rebound, and free-throw rates
three-point attempt and accuracy priors
strength of schedule
home/away/neutral
conference and tournament context
rest/travel/timezone/altitude
roster continuity and returning minutes
transfer/freshman uncertainty
```

Team-rating uncertainty must be explicit. Early-season teams with major roster turnover should regress heavily toward conference/national priors.

## Live features

```text
score, half/overtime, clock, possession
shot clock if available
team fouls and first/second-half bonus state
player personal fouls
timeouts and possession arrow
current players/estimated lineup
recent possessions and press/zone indicators when derivable
```

Do not confuse the possession arrow with current possession.

## Behavioral regimes

```text
normal offense
full-court press / pressure comeback
late intentional foul
protect lead
star-player foul trouble
bench/concession
end-of-half two-for-one or last-shot behavior
```

## Player effects

- starter/rotation probability;
- foul trouble and disqualification at five fouls;
- usage redistribution after a star sits;
- lineup shooting, ball handling, rebounding, and rim protection;
- transfer/freshman priors with high uncertainty;
- injury/absence learned only from timestamped availability.

## Architecture

```text
team/context MLP
permutation-aware player/lineup encoder
recent-possession GRU
shared trunk
heads: win, margin, total, next possession, player continuation, press/foul regime
```

Use conference/team hierarchical embeddings so low-sample teams borrow strength. Compare against adjusted-efficiency logistic and boosted-tree baselines.

## Labels and outputs

- home win;
- final margin and total;
- next possession result/duration;
- next lineup and expected minutes;
- intentional-foul/press state;
- probability a player fouls out.
- player minutes, points, rebounds, assists, threes, steals, blocks, turnovers, and combination-prop distributions when historical participation data supports them.

## CBB tests

- correct 20-minute halves and overtime;
- team foul reset at halftime;
- one-and-one/double-bonus rules for the applicable season;
- five-foul disqualification;
- possession arrow affects held-ball result only;
- neutral-site home designation does not create home advantage;
- early-season uncertainty widens after roster turnover;
- conference tournament and NCAA tournament splits;
- small-school missing-data behavior;
- starters removed in blowouts learned separately from NBA.

---

# NFL

## Unit

The natural unit is the play, nested inside a drive. Use a multi-task play/drive model feeding a remaining-game simulator. A direct win-probability neural head is useful, but spread and total pricing should come from simulated scoring paths.

## Pregame features

```text
no-vig moneyline, spread, total
team offense/defense/special-teams ratings
quarterback and backup quarterback priors
offensive line, receiver, defensive front and secondary availability
pace, pass rate over expectation, early-down efficiency
EPA/play, success rate, explosive-play rate
red-zone and goal-to-go efficiency with shrinkage
rest, travel, surface, dome/outdoor
temperature, wind, precipitation
coach/coordinator tendencies
```

Quarterback availability and quality require explicit uncertainty. The pregame market remains a strong prior because it incorporates injuries that public feeds may miss.

## Live play state

```text
score margin
quarter/overtime and game clock
play clock if available
possession
yard line / yards to goal
down and distance
timeouts
two-minute warning state
drive start and drive play count
home/away receiving the second-half kickoff
penalty and replay state
```

Participant state:

```text
quarterback/running back/receivers on play
offensive personnel grouping
defensive personnel when available
injuries and substitutions
fatigue/drive length
```

## Behavioral/decision heads

The network should forecast:

```text
play call: run/pass/scramble/spike/kneel/punt/FG
fourth-down attempt probability
two-point attempt probability
timeout usage
next-play yards or scoring outcome
turnover/sack/penalty probability
drive points and drive duration
```

Late-game regimes:

- hurry-up comeback;
- protect-lead run/clock mode;
- prevent defense;
- four-minute offense;
- kneel-down certainty;
- desperation lateral/Hail Mary;
- overtime-specific strategy.

## Architecture

```text
static team/QB/weather encoder
live down-distance-field encoder
player/personnel encoder
last 8-16 play Transformer/GRU
decision heads for play call/fourth down/timeout
outcome heads for yards, turnover, score, duration
Monte Carlo drive/game simulator
direct win head used as ensemble/check
```

The simulator must generate reachable football scores, handle touchdowns/PAT/two-point conversions, field goals, safeties, defensive scores, punts, turnovers, kickoffs, and clock runoff.

## NFL-specific rules

- season-specific overtime rules;
- postseason versus regular-season overtime;
- two-minute warning;
- runoff and untimed-down cases where represented;
- kneel and spike clock behavior;
- missed PAT and two-point return edge cases;
- key-number probability mass at 3 and 7;
- final spread pushes.

## Injuries

A live quarterback injury should:

1. switch to backup-quarterback prior;
2. update pass rate, sack/turnover, explosive-play, and drive expectations;
3. update opponent defensive behavior;
4. widen uncertainty;
5. use only information known when the player leaves/returns.

Other positions should update unit embeddings and play-call expectations, not apply one generic injury penalty.

## Outputs

Win probability, final margin/total, spreads, team totals, half/quarter/drive markets, drive points, next-score/team, next-play/drive duration, decision probabilities, player availability, and player props. NFL props should include passing attempts/completions/yards/TDs/interceptions, rushing attempts/yards/TDs, receptions/targets/receiving yards/TDs, longest gains, kicking points/field goals, sacks, and defensive statistics where reliable.

## NFL tests

- exact clock/timeout/kneel sequences;
- fourth-down decision monotonicity by field/down/distance/game state;
- reachable scores and key-number mass;
- possession/field-position changes on turnovers and punts;
- QB injury shock and possible return;
- wind affects kicking/deep passing but not indoor games;
- overtime by season/postseason;
- market/prediction calibration by quarter and spread bucket.

---

# College football (CFB)

## Why it needs a separate model

CFB has larger talent gaps, faster and more varied offensive systems, wider team-quality uncertainty, more garbage time, different clock history, different overtime, more roster churn, bowl/neutral contexts, and weaker participant data.

## Unit and architecture

Use the NFL play/drive framework but train separate encoders, rules, priors, and simulator parameters. Add hierarchical conference/team embeddings and explicit season uncertainty.

## CFB-specific pregame features

```text
market prior
opponent-adjusted efficiency and explosiveness
tempo and plays per game
run/pass option and QB rushing usage
recruiting/talent composite with time-safe snapshot
returning production and transfer turnover
coach/coordinator/system continuity
conference strength
home/neutral/bowl/playoff
altitude/weather/travel
```

## Live features and regimes

Same core football state, plus:

- tempo/no-huddle probability;
- option/RPO/QB-run tendency;
- much wider blowout/concession behavior;
- backup quarterback and reserve-unit entry;
- running-clock/rule state for the season;
- rivalry/bowl/playoff importance;
- underdog aggression on fourth down and trick plays.

## Rules and eras

Clock rules changed across seasons. Encode rule version explicitly so the network does not interpret historical clock behavior as current behavior. CFB overtime is untimed alternating possessions and must use a separate simulator with season-specific two-point shootout rules.

## Player/roster uncertainty

- shrink player effects strongly;
- handle transfers and freshmen with priors;
- bowl opt-outs and portal departures must be timestamped;
- depth-chart data may be incomplete, so missingness itself is tracked;
- backup entry in blowouts changes both offense and defense.

## Outputs

Win, margin, total, spreads, team totals, halves/quarters, next play/drive, remaining possessions, starter/backup regime, CFB overtime outcome, and player props for passing, rushing, receiving, touchdowns, kicking, and defensive events when participant data and historical lines exist.

## CFB tests

- current and historical clock rules;
- untimed overtime and two-point phases;
- extreme favorite/blowout states;
- reserve entry and garbage-time scoring;
- neutral bowl designation;
- opt-out availability timing;
- low-sample team/conference priors;
- score distributions remain heavy-tailed relative to NFL.

---

# NHL

## Unit

Use an event/shift-level neural hazard model feeding a continuous-time or small-time-step goal simulator. The current independent Poisson model is the benchmark, but scoring rates should depend on strength state, players, goalie, score effects, and pull behavior.

## Pregame features

```text
no-vig moneyline, puck line, total
team 5v5 expected-goal and shot rates
power-play and penalty-kill rates
goalie start probability and goalie quality
rest/back-to-back/travel
home ice
player/line availability
rink effects where stable
```

## Live state

```text
score and period/clock
strength state: 5v5, 5v4, 4v5, 5v3, 4v4, 3v3
penalty types and remaining times
goalie pulled / delayed penalty
players/lines on ice when available
current goalie
shots, expected goals, attempts, dangerous chances
zone starts/possession proxies
last shifts and shift lengths
timeouts
```

## Hazard outputs

At each event or time step:

```text
home shot hazard
away shot hazard
shot quality / goal probability
penalty hazard
goalie-pull probability
line-change probability
next-event time
```

The simulator integrates hazards to final regulation, then applies overtime/shootout rules.

## Behavioral regimes

- normal even strength;
- power play/penalty kill;
- score effects: trailing team attacks more;
- protect lead;
- delayed penalty;
- goalie pulled with empty-net risk;
- overtime 3v3;
- shootout.

Goalie-pull time should be predicted from margin, clock, possession/zone state, coach/team tendency, timeout, and season—not fixed at one threshold.

## Architecture

```text
pregame/team/goalie encoder
current skater/line attention encoder
strength/penalty state encoder
recent-event/shift Transformer or GRU
hazard heads for shots/goals/penalties/pulls
time-step simulator
direct win head as diagnostic ensemble member
```

## Injury and goalie changes

Live goalie replacement changes save expectation and puck-handling/rebound characteristics. A skater injury changes future line combinations and special-team units. Future lines must be probabilistic when exact replacements are unknown.

## Outputs

Win, regulation win/tie, puck line, final goal total, team totals, period markets, next goal, team to score, goal timing, overtime probability, player/goalie availability, and props for goals, assists, points, shots, saves, power-play points, blocked shots, and time on ice where data and odds exist.

## NHL tests

- probability mass sums to one;
- no final tie in moneyline settlement;
- regulation markets remain separate from OT-inclusive markets;
- penalty expires correctly after applicable power-play goal;
- double-minor behavior;
- pulled-goalie tradeoff and empty-net goals;
- shootout goal does not incorrectly settle regulation total;
- goalie announcement/injury timing cannot leak;
- strength-state calibration.

---

# MLB

## Unit

The natural unit is the plate appearance, with pitch-level information used when available. Use a batter-pitcher event model feeding the existing base-out Markov/game simulator.

## Pregame features

```text
no-vig moneyline, run line, total
confirmed/expected starting pitchers
projected and confirmed batting orders
batter and pitcher platoon-adjusted rates
starter pitch mix, velocity, command, times-through-order effects
bullpen quality and recent availability/workload
park factors
weather, temperature, wind, roof status
umpire tendencies when timestamped and stable
travel/rest
```

## Live state

```text
inning and top/bottom
outs
bases occupied
score
balls/strikes if pitch level
current batter/pitcher
batting-order position
pitch count and times through order
bullpen arms available and warmed/used
defensive alignment where available
weather/roof changes
```

## Plate-appearance model

Predict mutually exclusive events:

```text
walk/HBP
strikeout
single
double
triple
home run
ball in play out
double play / sacrifice outcomes where state-dependent
```

Use batter, pitcher, handedness, park, weather, umpire, count, fatigue, and defense. Feed probabilities into the 24 base-out states.

## Pitcher/bullpen transition model

Predict:

```text
P(starter remains for next batter/inning)
P(reliever identity or quality tier)
expected pitch count limit
performance degradation
```

Manager/team embeddings can capture hook timing but require shrinkage.

## Simulator

Simulate plate appearances through nine innings and extras:

- skip bottom ninth when home already leads;
- walk off immediately when home takes lead in applicable inning;
- season-specific automatic runner rule;
- bullpen substitution and lineup order;
- final margin and total distributions;
- run-line pushes and alternate totals.

## Architecture

```text
batter encoder
pitcher encoder
matchup/context MLP or attention interaction
recent pitch/PA sequence encoder
PA event softmax
pitcher-removal/bullpen head
base-out Markov/Monte Carlo simulator
```

The Markov simulator supplies rules and interpretability; the neural model supplies context-specific transition rates.

## Injury and substitutions

Handle pitcher injury/removal, pinch hitters/runners, defensive replacements, and ejections only after observed. Recalculate the lineup/bullpen path and widen uncertainty for unexpected roles.

## Outputs

Win, run line, total, team totals, first-five/inning markets, runs next half-inning, next run/team, PA outcome, starter removal, extra-inning probability, and props for hits, total bases, home runs, runs, RBIs, stolen bases, pitcher outs, strikeouts, walks, hits/runs allowed, and related combinations.

## MLB tests

- all 24 base-out transition rows sum to one;
- batting order advances correctly;
- handedness/platoon swap;
- pitch-count and times-through-order effects;
- bottom-nine skip and walk-off;
- automatic-runner rule by season;
- bullpen workload uses only previous completed games;
- weather/roof applicability;
- suspended games and doubleheaders;
- probability tails and truncation preserve mass.

---

# MMA

## Unit

Use an event/interval survival model rather than treating finishes as a constant hazard. Model each fighter's striking, wrestling, control, submission, durability, and fatigue, with time-varying hazards by position and round.

## Pregame features

```text
no-vig winner price
goes-distance and rounds-total prices
fighter age, reach, stance, weight class
strikes attempted/landed/absorbed by target
knockdown and durability rates
takedown attempt/success/defense
control and position rates
submission attempts and defense
finish history by method and round
opponent-adjusted strength
layoff, short notice, camp/team, travel/altitude
scheduled three/five rounds
weight miss/catchweight
```

Career rates require Bayesian shrinkage for low fight counts and changes over time.

## Live state

Depending on data availability:

```text
round and exact time
official/unofficial scorecard state
current position: distance/clinch/ground
top/bottom/control
recent significant strikes and damage proxies
knockdowns
takedowns/submission attempts
fouls/point deductions
fighter fatigue and pace decline
corner stoppage/doctor-check state
```

If only score/clock is available, uncertainty must widen; do not pretend position/damage is known.

## Hazard outputs

At short intervals:

```text
fighter A KO/TKO hazard
fighter B KO/TKO hazard
fighter A submission hazard
fighter B submission hazard
doctor/corner stoppage hazard
no-contest/draw/decision path
position transition
next-round survival
```

At decision:

```text
judge score distribution by round
split/unanimous/majority decision where supported
draw probability
```

## Architecture

```text
fighter career/time-varying encoders
pairwise matchup interaction
round/event sequence GRU/Transformer
position-state encoder
competing-risks survival heads
round-scoring/decision head
Monte Carlo finish/decision simulator
```

This replaces the fixed 62/38 KO/submission split with fighter- and matchup-dependent method probabilities.

## Outputs

Winner, method, round/time, goes distance, total rounds, decision type, conditional finish hazards, and fighter props such as significant strikes, takedowns, control time, knockdowns, submission attempts, and round-specific outcomes where reliable statistics and prices exist.

## MMA tests

- winner probabilities include draw/no-contest handling;
- method children reconcile to winner probability;
- round finish probabilities plus decision mass sum to one;
- elapsed rounds cannot receive future finish probability;
- three/five-round horizons;
- exact total-round settlement convention;
- point deductions and overturned results;
- low-sample fighter uncertainty;
- live position/damage features never backfilled from later reports.

---

# Formula 1

Sports Algo currently treats F1 as schedule/results only because it has no live betting line source. A future model is possible, but a genuine betting backtest requires timestamped markets and participant/session data.

## Unit

Lap/stint-level race simulator with driver, car/team, track, tire, weather, traffic, reliability, pit strategy, and safety-car hazards.

## Features

```text
qualifying and grid position
practice long-run pace with fuel/tire uncertainty
driver and constructor pace ratings
track characteristics and overtaking difficulty
weather and track evolution
tire compound, age, degradation
fuel-adjusted pace estimate
traffic/DRS/train state
pit-loss time and undercut/overcut potential
damage and reliability
safety-car/VSC/red-flag state
penalties
team orders and championship context
```

## Outputs

Finish-position distribution, podium/win, head-to-head, points, fastest lap, retirement, pit timing, constructor points, and driver props such as classified finish, positions gained, fastest-lap rank, pit stops, and teammate matchup when odds exist.

## Architecture

Use a hierarchical driver/car/track pace model plus discrete-event Monte Carlo simulation. Neural components can estimate lap pace, degradation, overtaking, incident/reliability hazards, and strategy choice. The rules/simulator should handle laps, pit stops, safety cars, red flags, restarts, lapped cars, and classified finishes.

## F1 tests

- probability across finishing positions reconciles;
- no driver occupies two positions in a simulation;
- grid/penalty updates are timestamp-safe;
- wet/dry tire and weather transitions;
- pit stop and safety-car timing;
- teammate/car effects separated from driver where possible;
- retirement and classification rules;
- no ROI claims without historical executable odds.

---

# Cross-sport model promotion

For each league, promote models in this order:

1. Rules-only/current model benchmark.
2. Pregame market baseline.
3. State-only logistic model.
4. Gradient-boosted model.
5. Participant-aware neural model.
6. Sequence-aware neural model.
7. Neural/simulator/market ensemble.

Promotion requires out-of-time calibration and probability improvement. The `win-first` policy may accept edge down to −5 points, but that preference must not influence whether the probability model itself is accurate.

---

# Fifteen-game-per-league baseline report

## Critical scope statement

The neural-network designs in this file are architectural predictions. They have not been implemented or trained, so it would be false to claim that 15 games were run through them. To create a real benchmark now, `run-15-game-baseline.js` ran the **current deterministic Sports Algo pregame model** on 15 completed games/fights from each modeled league, using retrievable ESPN/DraftKings pregame odds.

The fixed selection rule was the most recent completed events with odds, without looking at outcomes. The detailed 105-event table is in `results/15-game-baseline.md`; the exact inputs and outputs are in `results/15-game-baseline.json`.

## Results

| League | Moneyline | Brier | Log loss | ATS | Totals |
|---|---:|---:|---:|---:|---:|
| NBA | 8/15 (53.3%) | 0.2531 | 0.7035 | 12/15 | 10/15 |
| CBB | 13/15 (86.7%) | 0.1274 | 0.4107 | 5/15 | 6/15 |
| NFL | 10/15 (66.7%) | 0.2153 | 0.6171 | 6/15 | 8/15 |
| CFB | 10/15 (66.7%) | 0.2057 | 0.5970 | 12/15 | 6/15 |
| NHL | 8/15 (53.3%) | 0.2372 | 0.6675 | 10/15 | 7/15 |
| MLB | 9/15 (60.0%) | 0.2517 | 0.6967 | 9/15 | 8/15 |
| MMA | 8/15 (53.3%) | 0.2578 | 0.7088 | not evaluated | not evaluated |

## Is it accurate?

This sample is too small to answer that question. Fifteen independent 50/50 predictions have a standard error of roughly 12.9 percentage points before considering unequal probabilities or game dependence. Results such as 8/15 and 10/15 are therefore ordinary small-sample outcomes. Even 12/15 or 13/15 should not be treated as a durable rate without a much larger untouched sample.

Specific interpretation:

- NBA moneyline at 8/15 and log loss above `ln(2)` did not demonstrate improvement in this sample.
- CBB moneyline at 13/15 looks strong, but many selected games had large favorites; raw accuracy is expected to be high and must be compared with prices and calibration.
- NFL and CFB moneyline at 10/15 are plausible market-favorite results, not proof of added model value.
- NHL and MMA at 8/15 and MLB at 9/15 are inconclusive.
- NBA and CFB ATS at 12/15 are highly likely to regress in a larger sample because the current pregame model is anchored to the closing spread and has no demonstrated independent pregame ATS signal.
- ATS and total accuracy cannot be converted to profitability without the exact offered prices, fees, pushes, and executable timing.

The current model's pregame moneyline probability usually derives from the pregame market. This smoke test therefore measures whether market favorites won in the selected sample more than it measures independent Sports Algo skill.

## What the real evaluation must do

Once each neural model exists:

1. Freeze its feature schema, parameters, calibration, and selection policy.
2. Replay thousands of games from completely untouched later seasons.
3. Compare it with the no-vig market on exactly the same timestamps.
4. Report paired Brier and log-loss differences with game-clustered bootstrap intervals.
5. Evaluate calibration by probability bucket and game state.
6. Run realistic 10/20/30/60-second execution delays and adverse fills.
7. Separate the model probability test from the `win-first` −5-edge betting preference.
8. Keep a final shadow season unopened until all modeling choices are frozen.

Until then, the 15-game results are pipeline validation and a baseline—not evidence that the proposed models are accurate.

