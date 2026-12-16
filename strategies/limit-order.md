# Limit Order Strategy

**Classification: Pregame strategy.**

Paper-only execution overlay for Mod Recommended Bets. Set a limit bid early at the opening total, take the fill if it comes, and recheck against the closing total before tipoff if it does not.

- Edge = breakeven price - price paid. Fees are included in breakeven.
- Breakeven quoted = true% - 2. Paper take = breakeven - 2.
- Suggested limit bid = paper take - 2c, floored to a whole cent.
- Example LAL @ MIN Under 224.5: true 53.5%, breakeven 51.5c, paper take 49.5c, bid 47c. Robinhood bid 46 / ask 49, so 47 beats current buyers. Edge at ask +2.5c, edge at bid +4.5c.
- If ask is at or below paper take, TAKE ASK is acceptable on paper; the limit bid is optional price improvement.
- If ask is above paper take, LIMIT BID only. If ask is above breakeven, PASS at ask.
- Log only actual fills. Cancel stale limits if the sportsbook total moves against the pick.
- Adjust true% if Robinhood line differs from sportsbook total: Under approx +2.2pts per extra point of line; Over opposite sign.

Details: `../wesley-tests/limit-order-strategy/README.md` and `ANALYSIS.md`.
