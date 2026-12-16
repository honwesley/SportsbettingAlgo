# Limit Order Strategy

**Classification: Pregame strategy. Paper only.**

Execution overlay for Mod Recommended Bets. It does not create edge by itself; it improves the price paid for a pick that already qualifies.

## Core rule

- Edge = breakeven price - price paid. Fees are already included in breakeven.
- Breakeven quoted = true% - 2 (Robinhood Gold fees in the 40-60c range).
- Paper take = breakeven - 2 (safety margin).
- Suggested limit bid = paper take - 2c, floored to a whole cent.
- Example LAL @ MIN Under 224.5: true 53.5%, breakeven 51.5c, paper take 49.5c, suggested bid 47c. Robinhood bid 46 / ask 49. Bidding 47 beats the current buyers and fills first at that price. Edge at ask 49 = +2.5c/contract. Edge at bid 47 = +4.5c/contract.

## Workflow

1. Set the limit bid early, while the total is still near the opening total.
2. If it fills, log the actual fill price only. Do not log the ask you did not take.
3. If it does not fill, recheck before tipoff against the sportsbook closing total.
4. Take the ask before tipoff only if it is still at or below paper take after adjusting true% for any line difference.
5. Cancel a stale limit if the sportsbook total or news moves against the pick.

## Line adjustment

True% assumes the Robinhood line equals the sportsbook closing total.

- Under adjusted true% approx = base true% + 2.2 x (Robinhood line - sportsbook total).
- Over adjusted true% approx = base true% + 2.2 x (sportsbook total - Robinhood line).
- Example: market total 223.5, Robinhood Under 224.5 gives about +2.2pts true%.

## Risks

- No fill: price never comes to the bid.
- Stale fill: limit fills after the total drops or news changes true%.
- Adverse selection: fills happen when the market moves against the pick.
- One player in/out usually moves a total only about 1-3 points; a several-point sportsbook total move matters more.

Paper only. Log only actual fills, with line, bid, ask, fill price, sportsbook total, and closing total.
