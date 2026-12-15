# The Straddle (Wesley test: bet-outside-totals)

## Idea

Instead of betting over/under the listed total, bet that the actual total
lands **outside a ±x band** around the listed total — i.e. way over OR way
under, not close to the number. The mirror bet is "inside the band"
(actual total within ±x of listed).

This only makes sense if a market prices the outside/inside band wrong
(e.g. alternate totals, band/range props, or prediction-market contracts
on total ranges). A standard over/under does not pay this bet directly.

## Historical frequency (from total-band graph)

`total-band-graph.js` in this folder plots, for integer x = 0..60:

- x axis: ±x points from the listed total
- y axis: fraction (decimal 0 to 1) of games historically landing within ±x

So fraction **outside** ±x = 1 − y. Series: opening total 2023+,
closing total same sample 2023+, closing total all seasons 2016+.

Known points (opening / closing same sample, 2023+, n=3018):

| ±x | within (opening) | within (closing) | outside (opening) |
|---|---|---|---|
| 1 | 0.037 | 0.045 | 0.963 |
| 2 | 0.080 | 0.088 | 0.920 |
| 3 | 0.127 | 0.130 | 0.873 |
| 5 | 0.218 | 0.228 | 0.782 |
| 10 | 0.418 | 0.421 | 0.582 |

Closing all seasons (2016+, n=13221): within ±3 = 0.140, ±5 = 0.227,
±10 = 0.432.

Context: actual − opening total mean +0.48 pts, SD 18.24; actual − closing
total mean +0.42, SD 18.05. The line is right on average but rarely close:
only ~13% of games land within ±3 of the number. Outside ±10 still happens
~58% of the time.

## Run

```bash
cd ~/Documents/SportbettingAlgo
node wesley-tests/bet-outside-totals/total-band-graph.js
open wesley-tests/bet-outside-totals/total-band-graph.html
```

Original script also kept at `wesley-tests/total-band-graph.js`.

## Next tests

1. Fair price check: for each x, fair outside price = 1 − within fraction.
   Compare against any real band/alternate-total/range market price;
   only bet if market price < fair − vig buffer.
2. Conditional bands: does outside frequency change with listed total level
   (high totals = wider SD?), pace, blowout spread, rest/B2B, missing
   players, altitude, playoffs vs regular season?
3. Side split outside the band: over-outside vs under-outside by x, and
   whether H-NBA-115 correction sign/threshold predicts which side
   (≥2.5 correction was 59.2% correct side vs opening total).
4. Opening vs closing: is outside frequency at open different enough from
   close to matter, or is the band already priced in?
5. Season stability: within/outside fractions by season (SD by season from
   open-total graph) — check 2026 drift (opening mean −1.52 so far).
6. Register as hypothesis (D-024) before treating any result as evidence:
   idea → hypothesis → backtest → Total Model only if confirmed ≥52.5%
   at a real available price. Paper only.

## The Straddle model + forward test (2026-12-15)

`model.js` — fair outside prob by X (empirical closing fractions interpolated,
Normal SD 18.05 tail), fair combined/leg prices, EV of Over(listed+X)+Under(listed−X)
at entered %/American prices, equal-payout stake split, quarter-Kelly, TAKE/WATCH/PASS
(TAKE = combined price ≥2 pts under fair). Website: menu **Test Model** →
`test-models.html` hub → `test-model-bet-outside.html` (**The Straddle**) — plug in
listed total, X, both prices, stake; log forward-test entries (localStorage, export JSON).
Example: X=10 fair outside 56.8%; 26%+26%=52% combined → EV +9.2%, TAKE.
