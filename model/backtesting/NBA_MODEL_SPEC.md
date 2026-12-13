# NBA live neural-network model specification

## Intended model

The NBA model should be a possession-level, multi-task probability model. It should not simply receive score and clock and return a winner. It should forecast the remaining game through the players likely to be on the floor, the game regime, and the distribution of future possessions.

At every snapshot, it should estimate:

```text
P(home win)
distribution(final home margin)
distribution(final total)
P(next possession scores 0/1/2/3/4+)
distribution(next possession duration)
P(each important player plays the next possession)
expected remaining minutes for each player
P(game is competitive / comeback / foul / concession / dribble-out mode)
```

Moneyline, spread, total, team-total, and alternate-line probabilities should be derived from the joint margin/total distributions. The betting policy is applied only after calibration.

Player props are also first-class outputs. The same projected lineup and possession distribution should drive them so the model cannot simultaneously predict that a starter will be removed and still give him full-game minutes. Initial NBA prop outputs should include:

```text
minutes
points
rebounds
assists
three-pointers made
steals
blocks
turnovers
points + rebounds + assists
double-double / triple-double
first-quarter and first-half variants when data and odds exist
```

Use distributions rather than point estimates. For player `i`, the model should estimate expected minutes and conditional per-minute/per-possession production, then integrate over lineup, foul, injury, and removal scenarios. Prop probabilities must reconcile with team and game totals as far as practical.

## Why starter removal must be modeled probabilistically

“Up 15” is not a sufficient rule. A 15-point lead with nine minutes left normally keeps starters in; the same lead with two minutes left often empties the bench. Playoff importance, coaching style, recent runs, timeouts, player workload, and the opponent's substitutions all change the decision.

For every starter or high-impact player, predict:

```text
P(on floor next possession)
P(removed in next 60 game seconds)
P(returns after being removed)
expected remaining minutes
```

Inputs to this head:

```text
score margin and direction
seconds remaining
calibrated win probability
recent margin change
player minutes this game
continuous stint length
fouls
injury/minutes restriction
usual rotation timing
game importance
coach/team identity
schedule congestion
opponent starter count
timeouts and next likely dead ball
```

The win/margin model then consumes an expected distribution of future lineups, not the false assumption that the current ten players remain to the end.

## Late-game sportsmanship and “no more scoring”

The model should learn several separate regimes:

1. Normal competitive offense.
2. Leader protecting the lead and using the shot clock.
3. Trailer accelerating and taking more threes.
4. Intentional fouling.
5. Concession/garbage time with reserve lineups.
6. Dribble-out state where no legal reason remains to shoot.

A seven-point lead with one minute remaining does **not** automatically imply no scoring. The trailing team may foul, producing free throws and more total points. The relevant features are:

```text
margin
game clock
shot clock
possession
whether leader can legally dribble out the game
timeouts
bonus state
whether trailer fouled on previous possession
free-throw ability of likely recipient
whether trailer's starters remain
coach-specific concession tendency
regular season versus playoffs
```

The model should separately predict:

```text
P(intentional foul next event)
P(trailing team concedes)
P(leader attempts a field goal)
P(leader shoots free throws)
P(game ends in dribble-out)
```

Historical analysis should test 7-9 point leads with 45-75 seconds remaining rather than hardcoding an assumption.

## Injury handling

Represent pregame availability states:

```text
available / probable / questionable / doubtful / out
expected minutes restriction
returning from injury
```

Represent live states:

```text
on floor
normal bench
injury event
locker room / return questionable
ruled out live
returned after event
```

When a starter is injured:

1. Reduce the player's expected remaining minutes.
2. Redistribute minutes to plausible replacements.
3. Recalculate lineup offense, defense, usage, rebounding, shooting, and turnover expectations.
4. Increase forecast uncertainty.
5. Apply the change only after the injury was observable in the timestamped feed.

Never use the postgame injury report as an earlier feature.

## Feature inventory

### Pregame market prior

```text
closing no-vig moneyline
closing spread and total
opening-to-closing movement
implied home and away points
```

### Team priors

```text
adjusted offense/defense/net rating
pace
half-court and transition efficiency
three-point attempt rate
free-throw rate
turnover rate
offensive/defensive rebound rate
opponent-adjusted versions
rating uncertainty
```

### Context

```text
home/neutral
rest days
back-to-back
three games in four nights
travel and timezone
altitude
regular season/playoff
series and elimination status
```

### Live state

```text
score and margin
period/overtime
game and shot clocks
possession
timeouts
team fouls and bonus
dead-ball/after-timeout state
last event
possessions required to tie
leader can dribble out
```

### Player vector

```text
player embedding
team/role/position
starter
impact priors on offense and defense
usage, assist, turnover, shooting and free-throw priors
rebounding priors
current minutes and continuous stint
recent workload
personal fouls
injury state
fatigue estimate
```

### Recent sequence

Encode the last 8-20 possessions:

```text
offense
duration
points
shot type/location or quality
turnover
offensive rebound
free throws/foul
timeout
substitutions
lineup embedding
```

This replaces a vague momentum feature with observable events.

## Architecture

Recommended initial network:

```text
pregame encoder:       MLP → 32
live-state encoder:    MLP → 64
shared player encoder: MLP → 32 per player
lineup encoder:        team-aware attention/Deep Sets → 64 per team
bench encoder:         attention pool → 32 per team
recent sequence:       one-layer GRU → 64
coach/team embeddings: 8-16 each

concatenate all branches
shared trunk: 256 → 128 → 64, dropout 0.10-0.25
```

Output heads:

```text
home win: sigmoid
final margin: ordered/categorical bins with tail bins
final total: ordered/categorical bins
next possession: 0/1/2/3/4+ and duration
player continuation: probability and remaining minutes
regime: competitive/protect/comeback/foul/concession/dribble-out
player props: minutes and count/stat distributions for relevant players
```

Recommended prop construction:

```text
P(minutes_i | lineup, rotation, fouls, injury, game regime)
P(opportunities_i | minutes_i, lineup, usage, pace)
P(stat_i | opportunities_i, opponent, role, fatigue)
```

This decomposition is important. Most prop errors come from minutes/role mistakes rather than a player's shooting percentage. Starter removal, live injury, foul trouble, and overtime must flow into the minutes distribution before pricing a prop.

Starting loss:

```text
1.00 * win log loss
0.50 * margin distribution loss
0.35 * total distribution loss
0.25 * next-possession loss
0.20 * substitution loss
0.10 * regime loss
```

Tune only on rolling validation seasons. Do not optimize historical ROI directly.

## Calibration and win-first policy

Calibrate the win output on a later validation window with Platt scaling first, isotonic only with enough data.

```text
p_raw   = neural output
p_cal   = calibrated probability
p_floor = uncertainty-shrunk probability
cost    = price + fees + slippage
edge    = p_floor - cost
```

Preferred initial selection policy:

```text
minimum p_floor = 65%
minimum edge    = -5 percentage points
maximum cost    = 70%
ranking         = p_floor, then edge, then quote freshness
```

Negative-edge selections use a small fixed confidence stake, not Kelly. Kelly correctly returns zero for negative expected value.

## Training rows and labels

Create one row after every possession, substitution, timeout, injury event, period start, and material line move. Keep every row from one game in the same time fold and give each game controlled total weight.

Labels may use the future; features may not:

```text
home win
final margin/total
remaining team points
next possession result/duration
player removed in next 60 game seconds
player later returns
future regime derived from subsequent behavior
```

## Baselines and ablations

Compare on identical out-of-time snapshots:

1. Pregame market.
2. Live market.
3. Current Sports Algo, momentum off.
4. Current Sports Algo, current configuration.
5. Logistic score/time/possession model.
6. Gradient-boosted non-sequential model.
7. Neural model without players.
8. Neural model with lineups.
9. Full neural model with sequence/substitution heads.

Required ablations:

```text
remove market prior
remove player identities
remove lineup impact
remove recent sequence
remove fatigue
remove injury states
remove coach embedding
remove starter-removal head
remove minutes/role prop head
```

Player-prop evaluation must report mean absolute error, distribution log loss or CRPS, calibration of over probabilities, closing-line comparison, and betting results when timestamped prices exist. Split by starter/bench, injury status, minutes restriction, blowout probability, prop family, and line/price bucket. Multiple props from one player/game are correlated and must not be treated as independent observations.

## NBA-specific validation reports

Report calibration, Brier, log loss, and error by:

```text
quarter/overtime
clock bucket
margin bucket
pregame favorite strength
number of starters on floor
competitive versus concession state
intentional-foul state
injury event present
regular season/playoffs
team/coach with sample minimums
```

Starter-removal report:

```text
margins: 0-5, 6-9, 10-14, 15-19, 20-24, 25+
time: 12-9, 9-6, 6-4, 4-3, 3-2, 2-1, under 1 minute
P(starter removed next 60 seconds)
P(all top-three players removed)
P(starter returns)
pace and efficiency change
```

Late seven-point-lead report:

```text
45-75 seconds, margin 7-9
remaining possessions and points
intentional-foul frequency
leader free throws
field-goal attempts
concession/dribble-out frequency
split by possession, bonus, timeouts, playoffs, and coach
```

## Leakage traps

- Final box-score minutes used as a current feature.
- Later official injury designation applied earlier.
- Future substitution used to label the current input regime.
- Quote received after prediction time.
- Team/player ratings containing the current game.
- Possessions from one game split between train and test.
- Feature normalization over future seasons.
- Thresholds chosen from test ROI.

## Implementation milestones

1. State-only logistic and MLP.
2. Team/context model.
3. Current-lineup player encoder.
4. Recent-possession encoder.
5. Starter removal, injury, and regime auxiliary heads.
6. Joint margin/total simulation or ensemble.

The full model should ship only if it beats simpler baselines on untouched seasons, remains calibrated, and produces credible behavior in synthetic state tests.

