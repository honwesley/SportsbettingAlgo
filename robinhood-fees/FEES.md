# Robinhood event-contract fees

Calculator: open `index.html`. Logic: `fees.js`. Test: `node fees.test.js`.

> **Official sources (checked 2026-12-15):**
> - Robinhood, Event contracts overview: https://robinhood.com/us/en/support/articles/event-contracts-overview/
> - Robinhood Derivatives (RHD) fee schedule: https://cdn.robinhood.com/assets/robinhood/legal/RHD_Fee_Schedule.pdf
>
> An earlier version of this file sourced the formula from a Google AI Overview screenshot and got two things wrong: it omitted the **$0.01/contract commission cap** and added a **$0.02 NFA fee that does not apply to event contracts** (in the RHD schedule the NFA $0.02 footnote attaches to futures commissions; the event-contract footnote only excludes exchange fees). Both are fixed below. Exchange fees vary by venue (KalshiEX $0.01/contract/side in the RHD schedule; up to $0.01/contract per the overview) and can apply on opening and closing trades — confirm the venue amount in the order preview.

## Formula

```
commission = min( ceil_to_$0.01( k × p × (1 − p) × c ),  $0.01 × c )
  k = 0.10  without Robinhood Gold
  k = 0.05  with Robinhood Gold
  p = contract price, 0–1  (26% → 0.26)
  c = number of contracts
  cap: maximum commission is $0.01 per contract

exchange  = $0.01 × c × sides     (KalshiEX; varies by venue, ≤ $0.01/contract)
NFA       = $0 for event contracts (futures only; fees.js nfa:true models futures)
total fee = commission + exchange
```

Official worked example (overview): 100 contracts @ $0.90 with Gold → commission $0.45, exchange $0.01/contract = $1.00, total $91.45 all-in. No NFA fee. `fees.test.js` asserts exactly this.

Key shape: uncapped commission is a parabola in p, max at p=50%, symmetric (10% and 90% cost the same). The cap flattens the top: non-Gold commission hits the $0.01/contract cap whenever p(1−p) ≥ 0.10 (roughly p between 11% and 89%); Gold hits it when p(1−p) ≥ 0.20 (roughly p between 28% and 72%). Inside those ranges Gold saves nothing on commission — both pay the cap. Exchange is flat per contract regardless of price.

## Effective price / breakeven

Each contract pays $1 if it wins.

```
effective price = p + total fee / c
breakeven win prob = effective price
all-in cost = p×c + total fee
profit if wins = c − all-in cost
```

You need true win probability **above the effective price**, not above the listed price.

## Examples: c = 100 contracts, 1 side, exchange included ($1.00), no NFA

| p | Commission non-Gold | Total non-Gold | Effective non-Gold | Commission Gold | Total Gold | Effective Gold |
|---|---|---|---|---|---|---|
| 10% | $0.90 | $1.90 | 11.90% | $0.45 | $1.45 | 11.45% |
| 26% | $1.00 (capped; raw $1.92) | $2.00 | 28.00% | $0.97 | $1.97 | 27.97% |
| 50% | $1.00 (capped; raw $2.50) | $2.00 | 52.00% | $1.00 (capped; raw $1.25) | $2.00 | 52.00% |
| 70% | $1.00 (capped; raw $2.10) | $2.00 | 72.00% | $1.00 (capped; raw $1.05) | $2.00 | 72.00% |
| 90% | $0.90 | $1.90 | 91.90% | $0.45 | $1.45 | 91.45% |

Notes:
- Worst case per contract is $0.02 in fees (capped commission $0.01 + exchange $0.01) — a 2.00-pt effective-price add-on, not the ~5 pts the old uncapped+NFA math implied near 50%.
- Gold only saves commission outside the capped range (cheap/longshot or near-certain contracts).
- If exchange is charged on 2 sides (open + close), add another $1.00 per 100 contracts (+1.00 pt effective).

## Implication for The Straddle (two legs)

The Straddle pays fees **twice** — once per leg.

Example: Over 26% + Under 26%, 100 contracts each leg, non-Gold, 1 side:
- Listed combined: 52.0% vs fair outside 56.8% at X=10 → apparent edge **+4.8 pts**
- Fees: $2.00 × 2 legs = **$4.00** on $52.00 of contracts
- Effective combined: 52.0% + 4.0 pts = **56.0%** → edge **+0.8 pts. WATCH** (TAKE needs effective ≤ fair − 2 = 54.8%; it is not a PASS either).
- Gold: fees $1.97 × 2 = $3.94 → effective 55.94%, still WATCH.

(The old uncapped+NFA math said $9.86 fees / 61.9% effective / PASS — that was wrong.)

So the Straddle verdict uses **fee-inclusive combined price**:

```
effective combined = over price + under price
                   + fee(over)/contracts_over + fee(under)/contracts_under
TAKE only if effective combined ≤ fair outside prob − 2 pts
```

Symmetric-leg TAKE thresholds (quoted combined, exchange $0.01/leg, no NFA, capped commission; fair outside % from `wesley-tests/bet-outside-totals/model.js`):

| X | Fair outside | TAKE if quoted combined ≤ (non-Gold) | TAKE if quoted combined ≤ (Gold) |
|---|---|---|---|
| 5 | 77.3% | 71.3% | 71.3% (cap binds both) |
| 10 | 56.8% | 50.8% | 50.9% |
| 15 | 40.4% | 34.4% | 35.0% |

Forward-test logging should still record listed prices, contracts per leg, Gold status, and fees shown in the Robinhood order preview so the schedule gets verified against actuals.

Same logic applies to every model bet on Robinhood: edge = model prob − effective price, quarter-Kelly on effective price, 80% cap on effective price.
