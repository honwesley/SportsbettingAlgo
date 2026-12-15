# Robinhood event-contract fees

Calculator: open `index.html`. Logic: `fees.js`. Test: `node fees.test.js`.

> **Verify before trading.** Formula below comes from a screenshot of a Google AI Overview citing Robinhood (commission effective June 1, 2026) and Robinhood's Derivatives fee schedule examples. AI Overviews are not authoritative — confirm current k, exchange, and NFA amounts in Robinhood's official fee schedule / order preview. Exchange fees vary by venue and may apply on both opening and closing trades (or settlement).

## Formula

```
commission = ceil_to_$0.01( k × p × (1 − p) × c )
  k = 0.10  without Robinhood Gold
  k = 0.05  with Robinhood Gold
  p = contract price, 0–1  (26% → 0.26)
  c = number of contracts

exchange = $0.01 × c × sides     (KalshiEx example in screenshot)
NFA      = $0.02 × c × sides     (screenshot example)
total fee = commission + exchange + NFA
```

Key shape: commission is a parabola in p, **max at p=50%**, symmetric (10% and 90% cost the same commission), near zero at the extremes. Exchange+NFA is flat per contract regardless of price — so at cheap prices the flat $0.03/contract dominates.

## Effective price / breakeven

Each contract pays $1 if it wins.

```
effective price = p + total fee / c
breakeven win prob = effective price
all-in cost = p×c + total fee
profit if wins = c − all-in cost
```

You need true win probability **above the effective price**, not above the listed price.

## Examples: c = 100 contracts, 1 side, exchange+NFA included ($3.00)

| p | Commission non-Gold | Total non-Gold | Effective non-Gold | Commission Gold | Total Gold | Effective Gold |
|---|---|---|---|---|---|---|
| 10% | $0.90 | $3.90 | 13.90% | $0.45 | $3.45 | 13.45% |
| 26% | $1.93 | $4.93 | 30.93% | $0.97 | $3.97 | 29.97% |
| 50% | $2.50 | $5.50 | 55.50% | $1.25 | $4.25 | 54.25% |
| 70% | $2.10 | $5.10 | 75.10% | $1.05 | $4.05 | 74.05% |
| 90% | $0.90 | $3.90 | 93.90% | $0.45 | $3.45 | 93.45% |

Notes:
- 26% commission raw = 0.10×0.26×0.74×100 = $1.924 → rounded **up** to $1.93.
- Gold halves commission only; flat exchange+NFA unchanged, so Gold saves most near 50%.
- At 10%, fees add 3.90 pts — a 10% contract must actually win >13.9% to profit. Cheap longshots are fee-heavy in percentage terms.
- If exchange/NFA is charged on 2 sides (open + close/settle), add another $3.00 per 100 contracts (+3.00 pts effective).

## Implication for The Straddle (two legs)

The Straddle pays fees **twice** — once per leg — and both legs are usually cheap alternate-total prices where flat fees bite hardest.

Example from the test page: Over 26% + Under 26%, 100 contracts each leg, non-Gold, 1 side:
- Listed combined: 52.0% vs fair outside 56.8% → apparent edge **+4.8 pts**
- Fees: $4.93 × 2 legs = **$9.86** on $52.00 of contracts
- Effective combined: 52.0% + 9.86 pts = **61.86%** → edge becomes **−5.1 pts. TAKE flips to PASS.**
- Gold: fees $3.97 × 2 = $7.94 → effective 59.94%, still above fair 56.8%.

So the Straddle verdict must use **fee-inclusive combined price**:

```
effective combined = over price + under price
                   + fee(over)/contracts_over + fee(under)/contracts_under
TAKE only if effective combined ≤ fair outside prob − 2 pts
```

At X=10 (fair 56.8%), with ~26% legs non-Gold, listed combined must be roughly **≤45%** (not ≤54.8%) to clear TAKE after fees — a much higher bar. Forward-test logging should record listed prices, contracts per leg, Gold status, and fees shown in the Robinhood order preview so the real fee schedule gets verified against actuals.

Same logic applies to every model bet on Robinhood: edge = model prob − effective price, quarter-Kelly on effective price, 80% cap on effective price.
