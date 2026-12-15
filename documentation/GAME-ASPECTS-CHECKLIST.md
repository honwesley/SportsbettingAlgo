# All Aspects of the Game — Model Checklist
Wesley 2026-12-15: literally all aspects should be considered.
Status: ✅ confirmed ingredient · 🟡 watchlist/tested inconclusive · ⬜ not yet / no data

## Teams & players
- ⬜ Star availability / injuries (no timestamped feed — leakage risk)
- ✅ Missing players sum (H-NBA-018)
- 🟡 Bench depth, rotation minutes, foul trouble (live)
- ⬜ Matchups: size, switchability, rim protection, perimeter defense
- ⬜ Player form / hot-cold streaks, usage spikes

## Schedule & context
- ✅ Back-to-back count (H-NBA-013), rest diff, playoff rest (H-NBA-023)
- 🟡 Long road trips (H-NBA-021 watchlist), travel/time zones
- ✅ Tanking (H-NBA-019), ✅ long win/lose streaks snap (H-NBA-108/109)
- ⬜ Rivalry, revenge game, nationally televised, weekend/matinee
- ✅ Record / upset stats (added 2026-12-15, needs backtest)
- ⬜ Playoff seeding motivation, elimination games

## Style & stats
- ✅ Pace deviation (H-NBA-011), ✅ efficiency gap (H-NBA-012)
- ✅ 3PT luck regression (H-NBA-014), free-throw rate (fitted)
- ⬜ Turnover rate, offensive rebounding, shot profile (rim/3/mid)
- ⬜ Defensive rating split home/away, opponent-adjusted
- 🟡 Over/under streaks (ou10 sign flipped in fitted weights)

## Venue & environment
- ✅ Altitude B2B Denver/Utah (H-NBA-110)
- ⬜ Home court by arena, crowd, travel distance
- ⬜ Referee crew tendencies (fouls, pace) — no data yet

## Market
- ✅ Opening line soft, closing sharp; bet timing/CLV
- ✅ Derived moneyline from spread; recorder ML going forward
- ⬜ Line movement steam, reverse line movement, public % (no feed)
- ✅ Price cap 80%, fees, live-price re-evaluation (stale lag)
- ⬜ Cross-book / Kalshi vs DraftKings discrepancies

## Live game
- 🟡 Live win% calibration (D-021), lead + time remaining weight
- ⬜ Quarter/half splits, run momentum, timeout effects
- ⬜ Garbage time, intentional fouling endgame (totals)
- ⬜ Live pace vs pregame pace, fouls/bonus situation

## Betting execution
- ✅ Paper only, log only when online/confirmed, no offline fills
- ✅ Low-frequency win-first 90/10 (D-028), quarter-Kelly cap, staking tiers
- ⬜ Correlation totals+spread+ML same game (joint fit corr -0.059)
- ⬜ Bankroll drawdown limits, max bets/day

Rule (D-024): every aspect enters as registered hypothesis, backtested,
only Confirmed (≥52.5%) enters Total Model. Watchlist 51.5–52.5% tracked.
