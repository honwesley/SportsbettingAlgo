# Limit Order Strategy - Analysis

**Classification: Pregame strategy. Paper only / discovery.**

## Why it helps

Strength of Teams edges are small. Top-vs-top Under true% is 53.5% from last-15-years closing totals (data 2016-2026), so breakeven is 51.5c and paper take is 49.5c. At a 49c ask, edge is +2.5c/contract. A filled 47c limit bid raises edge to +4.5c/contract without changing the pick.

Other current caps: bottom-home-top Over true 55.1%, breakeven 53.1c, paper take 51.1c, suggested bid 49c. Top-home-bottom weak Over true 52.2%, breakeven 50.2c, paper take 48.2c, suggested bid 46c.

## Bid target

Suggested bid = floor(paper take - 2). This asks for 2c better than the already-conservative paper-take cap. If the current best bid is higher, bidding suggested bid may not fill first; the UI still shows the target so Wesley can decide to match/beat the book or pass.

## Fill / no-fill decision

- Ask <= paper take: TAKE ASK is acceptable on paper; limit bid is optional price improvement.
- Paper take < ask <= breakeven: LIMIT BID only; do not chase the ask.
- Ask > breakeven: PASS at ask; limit bid only if the line/true% still qualifies.
- No fill by tipoff: recheck closing total, adjust true%, then take ask only if still <= paper take.

## What to log

Date, game, side, Robinhood line, sportsbook total at entry, closing total, bid placed, ask at placement, fill price or no-fill, edge at fill, result. Review fill rate and whether filled bets perform worse than unfilled picks (adverse selection) after 50-100 paper spots.
