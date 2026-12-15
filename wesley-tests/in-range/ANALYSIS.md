# In-Range analysis

## Math
Equal contracts c per leg, prices pOver (Over listed−X), pUnder (Under listed+X).
Cost/pair = pOver+pUnder+fees. Payout/pair = 2 inside, 1 outside.
EV/pair = 1+P(inside) − combined − fees. Unlike The Straddle you always get
one leg back — but you pay >100% combined for that insurance.

## Fair values (empirical closing, n=13,221)
| X | P(inside) | Fair breakeven combined | Fair legs (approx each) |
|---|---|---|---|
| 3 | 14.0% | 114.0% | ~57% |
| 4 | ~18.4% | ~118.4% | ~59% |
| 5 | 22.7% | 122.7% | ~61% |
| 10 | 43.2% | 143.2% | ~72% |
| 15 | ~59% | ~159% | ~80% |
| 18 | 69.4% | 169.4% | ~85% |

## First check — SA @ CLE, 2026-12-15 (ladder from Straddle forward test)
Listed 225.5. Closest to ±4 available: Over 220.5 62% + Under 230.5 64%
= 126% combined vs fair 122.7% at X=5 (both win 221–230, P≈22.7%).
After Gold fees breakeven needs ~30% both-win vs 22.7% actual:
about −7.3¢/pair. Widths X=1..15 all −5.8 to −9.4¢/pair. **PASS.**
Same-line Over+Under ≈103% vig is the killer, same as The Straddle.

## Verdict so far
No edge shown. Forward test only: needs quoted combined ≥ ~4–6 pts under
`100%+P(inside)` after fees to TAKE. Paper only, no real bets.
