# Line Move + straddle / inside

Run 2026-12-16T12:31Z by `model/combined/line-move-structures.js`. 3548 NBA games with openers (2024-02-01 to 2026-12-14), Line Move predicted walk-forward. Every leg is bought at the opener at the market's fair price (normal around the opener, SD ~18.1) plus Robinhood Gold fees; $1 per winning leg.

| Predicted move | Structure | X | Games | Any leg wins | Both legs win | $ per game | ROI |
|---|---|---|---|---|---|---|---|
| any | one-sided at opener | - | 3548 | 50.6% | - | -0.01 | -2.5% |
| any | one-sided at corrected line | - | 3548 | 49.0% | - | -0.01 | -2.1% |
| any | straddle ±X (old) | 3 | 3548 | 87.0% | 0.0% | -0.03 | -3.2% |
| any | straddle ±X (old) | 5 | 3548 | 77.7% | 0.0% | -0.04 | -5.1% |
| any | straddle ±X (old) | 8 | 3548 | 65.6% | 0.0% | -0.04 | -6.2% |
| any | inside ±X at opener (old) | 3 | 3548 | 100.0% | 12.7% | -0.05 | -4.3% |
| any | inside ±X at opener (old) | 5 | 3548 | 100.0% | 22.0% | -0.04 | -3.0% |
| any | inside ±X at opener (old) | 8 | 3548 | 100.0% | 34.2% | -0.04 | -2.7% |
| any | inside ±X at corrected line | 3 | 3548 | 100.0% | 12.9% | -0.04 | -3.8% |
| any | inside ±X at corrected line | 5 | 3548 | 100.0% | 21.6% | -0.04 | -3.4% |
| any | inside ±X at corrected line | 8 | 3548 | 100.0% | 34.7% | -0.03 | -2.4% |
| 1+ pts | one-sided at opener | - | 1249 | 52.1% | - | +0.00 | 0.4% |
| 1+ pts | one-sided at corrected line | - | 1249 | 48.8% | - | +0.00 | 1.0% |
| 1+ pts | straddle ±X (old) | 3 | 1249 | 86.6% | 0.0% | -0.03 | -3.5% |
| 1+ pts | straddle ±X (old) | 5 | 1249 | 77.3% | 0.0% | -0.05 | -5.6% |
| 1+ pts | straddle ±X (old) | 8 | 1249 | 66.1% | 0.0% | -0.04 | -5.6% |
| 1+ pts | inside ±X at opener (old) | 3 | 1249 | 100.0% | 12.9% | -0.05 | -4.1% |
| 1+ pts | inside ±X at opener (old) | 5 | 1249 | 100.0% | 22.3% | -0.03 | -2.7% |
| 1+ pts | inside ±X at opener (old) | 8 | 1249 | 100.0% | 33.9% | -0.04 | -3.0% |
| 1+ pts | inside ±X at corrected line | 3 | 1249 | 100.0% | 13.6% | -0.03 | -2.9% |
| 1+ pts | inside ±X at corrected line | 5 | 1249 | 100.0% | 21.7% | -0.04 | -3.3% |
| 1+ pts | inside ±X at corrected line | 8 | 1249 | 100.0% | 35.0% | -0.03 | -2.2% |
| 1.5+ pts | one-sided at opener | - | 655 | 53.4% | - | +0.02 | 2.9% |
| 1.5+ pts | one-sided at corrected line | - | 655 | 48.9% | - | +0.02 | 3.5% |
| 1.5+ pts | straddle ±X (old) | 3 | 655 | 86.9% | 0.0% | -0.03 | -3.0% |
| 1.5+ pts | straddle ±X (old) | 5 | 655 | 77.3% | 0.0% | -0.04 | -5.5% |
| 1.5+ pts | straddle ±X (old) | 8 | 655 | 66.7% | 0.0% | -0.03 | -4.7% |
| 1.5+ pts | inside ±X at opener (old) | 3 | 655 | 100.0% | 12.2% | -0.05 | -4.4% |
| 1.5+ pts | inside ±X at opener (old) | 5 | 655 | 100.0% | 22.1% | -0.03 | -2.8% |
| 1.5+ pts | inside ±X at opener (old) | 8 | 655 | 100.0% | 33.3% | -0.05 | -3.4% |
| 1.5+ pts | inside ±X at corrected line | 3 | 655 | 100.0% | 13.0% | -0.04 | -3.4% |
| 1.5+ pts | inside ±X at corrected line | 5 | 655 | 100.0% | 21.2% | -0.04 | -3.6% |
| 1.5+ pts | inside ±X at corrected line | 8 | 655 | 100.0% | 34.4% | -0.04 | -2.6% |
| 2+ pts | one-sided at opener | - | 333 | 54.7% | - | +0.03 | 5.4% |
| 2+ pts | one-sided at corrected line | - | 333 | 50.2% | - | +0.04 | 9.2% |
| 2+ pts | straddle ±X (old) | 3 | 333 | 88.9% | 0.0% | -0.01 | -0.9% |
| 2+ pts | straddle ±X (old) | 5 | 333 | 77.8% | 0.0% | -0.04 | -5.0% |
| 2+ pts | straddle ±X (old) | 8 | 333 | 67.6% | 0.0% | -0.02 | -3.5% |
| 2+ pts | inside ±X at opener (old) | 3 | 333 | 100.0% | 10.5% | -0.07 | -6.0% |
| 2+ pts | inside ±X at opener (old) | 5 | 333 | 100.0% | 21.9% | -0.04 | -3.1% |
| 2+ pts | inside ±X at opener (old) | 8 | 333 | 100.0% | 32.4% | -0.06 | -4.0% |
| 2+ pts | inside ±X at corrected line | 3 | 333 | 100.0% | 12.0% | -0.05 | -4.3% |
| 2+ pts | inside ±X at corrected line | 5 | 333 | 100.0% | 20.1% | -0.05 | -4.2% |
| 2+ pts | inside ±X at corrected line | 8 | 333 | 100.0% | 34.2% | -0.04 | -2.7% |

Reading it: one leg pays fees once; two legs pay them twice and the second leg only buys a smaller swing. The inside at the corrected line still pays for the whole band at the opener's price; it profits only if the predicted shift moves enough probability into the band to beat two sets of fees.
