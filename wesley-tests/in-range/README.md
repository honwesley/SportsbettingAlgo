# In-Range (the middle)

Paper forward test only. Reverse of The Straddle.

Bet **Over listed−X** and **Under listed+X**, equal contracts per leg.
- Final total inside ±X: **both legs win** (payout 2 per pair)
- Outside: **exactly one leg wins** (payout 1 per pair)

Expected payout per pair = `2·P(inside) + P(outside) = 1 + P(inside)`.
So breakeven quoted combined = `100% + P(inside)`, before fees.
Edge = `1 + P(inside) − combined − fees/pair`. TAKE ≥ +2 pts after fees,
WATCH > 0, else PASS. X is an integer; listed total snaps down to nearest .5.

Fair P(inside): empirical closing-total band fractions, 2016+, n=13,221,
SD 18.05 (see `../bet-outside-totals/ANALYSIS.md`), interpolated.
P(inside ±4) ≈ 18.4% empirical (17.5% Normal).

Fees (Robinhood Gold default): commission `min(k·p·(1−p), $0.01)`/contract,
k=5% Gold / 10% non-Gold, + $0.01 exchange/contract/leg. No NFA.
See `../../robinhood-fees/FEES.md`.

Page: `../../test-model-in-range.html` (Test Models → In-Range, Mod).
Model: `model.js` (`InRange.evaluate`). Log entries in browser localStorage
`sa-in-range-forward-log`, exportable JSON.
