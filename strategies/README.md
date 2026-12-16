# Strategies

Betting/trading strategies for Sports Algo. Paper only until a strategy proves edge on fresh forward data (D-007).

## Live strategies

- [Quarter Pace](quarter-pace.md) — **Live strategy.** Live fair total from banked points plus reset remaining pace; quarter pace primary, half pace aggregate only; check end Q1/halftime/end Q3, paper only until recorder live prices prove edge.

## Pregame strategies

- [Unidirectional Total (H-NBA-115 mean shift)](unidirectional-total.md) — **Pregame strategy.** Low-frequency, win-first NBA totals: use the fitted correction to shift the total in one direction, bet a single leg (or shifted alternate) only when the correction is large. The Straddle / In-Range structures alone create no edge.
- [Strength of Teams](strength-of-teams.md) — **Pregame strategy.** Misprice only with a top team: top vs top Under (-1.83 vs closing), bottom home vs top Over (+2.58), top vs bottom Over lean (+2.05); everything else fair. H-NBA-1174/1175, draft, paper only.
- [Limit Order](limit-order.md) — **Pregame strategy.** Execution overlay: bid paper take -2c early at opening total, log actual fills only, recheck closing total before tipoff if no fill. Edge = breakeven - price paid.

## Rules for every strategy here

- Paper bets only; no real bets from models.
- Low frequency: few, high-conviction entries, confirmed live before entry. No offline fills.
- Win-first scoring: 90% win probability / 10% edge (D-028), max price 80% (D-027), quarter-Kelly staking.
- Fees are part of the price. Wesley is Robinhood Gold (k = 5%); see `../robinhood-fees/FEES.md`.
- A strategy needs a registered hypothesis and fresh forward confirmation before it can enter the Total Model (D-024).
