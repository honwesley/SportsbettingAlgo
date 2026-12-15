# The Straddle — forward test log

Paper only. No real bets. Fair outside %: empirical closing-total bands
(model.js, n=13,221, SD 18.05). Fees: corrected Robinhood schedule —
commission min(k·p·(1−p), $0.01)/contract (k=10% non-Gold, 5% Gold),
+ $0.01 exchange/contract/leg, no NFA on event contracts
(see ../../robinhood-fees/FEES.md). TAKE needs fee-inclusive combined
≤ fair − 2 pts; WATCH positive edge < 2 pts; else PASS.

## 2026-12-15 — San Antonio @ Cleveland (5:00pm PST), listed total 225.5

Wesley is Robinhood Gold. Prices quoted by Wesley from Robinhood
~05:09–05:10 PST. Overs given by line; unders given as a sequence
anchored at 232.5 = 69%, mapped onto the same lines.

### Full ladder (same-line Over + Under ≈ 102–104%)

| Line | Over % | Under % | Sum % |
|---|---:|---:|---:|
| 204.5 | 90 | 12 | 102 |
| 206.5 | 88 | 15 | 103 |
| 208.5 | 85 | 17 | 102 |
| 210.5 | 82 | 20 | 102 |
| 212.5 | 78 | 24 | 102 |
| 214.5 | 75 | 28 | 103 |
| 216.5 | 71 | 31 | 102 |
| 218.5 | 67 | 36 | 103 |
| 220.5 | 62 | 41 | 103 |
| 222.5 | 57 | 46 | 103 |
| 224.5 | 52 | 51 | 103 |
| 226.5 | 48 | 55 | 103 |
| 228.5 | 44 | 60 | 104 |
| 230.5 | 39 | 64 | 103 |
| 232.5 | 35 | 69 | 104 |
| 234.5 | 31 | 73 | 104 |
| 236.5 | 27 | 77 | 104 |
| 238.5 | 23 | 80 | 103 |
| 240.5 | 20 | 83 | 103 |
| 242.5 | 17 | 86 | 103 |
| 244.5 | 14 | 89 | 103 |
| 246.5 | 12 | 91 | 103 |
| 248.5 | 10 | 93 | 103 |

### Straddle pairs (Over 225.5+X + Under 225.5−X)

| X | Over line % | Under line % | Quoted combined % | Fair outside % | Effective % non-Gold | Effective % Gold | Verdict |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | 226.5 · 48 | 224.5 · 51 | 99 | 95.6 | 103.0 | 103.0 | PASS |
| 3 | 228.5 · 44 | 222.5 · 46 | 90 | 86.8 | 94.0 | 94.0 | PASS |
| 5 | 230.5 · 39 | 220.5 · 41 | 80 | 78.2 | 84.0 | 84.0 | PASS |
| 7 | 232.5 · 35 | 218.5 · 36 | 71 | 69.8 | 75.0 | 75.0 | PASS |
| 9 | 234.5 · 31 | 216.5 · 31 | 62 | 61.8 | 66.0 | 66.0 | PASS |
| 11 | 236.5 · 27 | 214.5 · 28 | 55 | 54.2 | 59.0 | 59.0 | PASS |
| 13 | 238.5 · 23 | 212.5 · 24 | 47 | 47.1 | 51.0 | 50.8 | PASS |
| 15 | 240.5 · 20 | 210.5 · 20 | 40 | 40.6 | 44.0 | 43.6 | PASS |
| 17 | 242.5 · 17 | 208.5 · 17 | 34 | 34.6 | 38.0 | 37.4 | PASS |
| 19 | 244.5 · 14 | 206.5 · 15 | 29 | 29.3 | 33.0 | 32.3 | PASS |
| 21 | 246.5 · 12 | 204.5 · 12 | 24 | 24.5 | 28.0 | 27.1 | PASS (best) |

**Result: PASS at every X, Gold and non-Gold. No paper TAKE.**
Best was X=21: quoted 24% vs fair 24.5%, fee-inclusive 28.0% non-Gold /
27.1% Gold (edge −3.5 / −2.6 pts after fees).

Takeaway: Robinhood prices the tails almost exactly fair pre-fee;
the ~3% same-line vig plus ~4 pts of two-leg fees kill the Straddle
at these prices. Forward test continues — edge would need quoted
combined roughly ≥6 pts under fair (TAKE threshold) to clear fees.
