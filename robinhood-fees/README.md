# robinhood-fees

Robinhood event-contract fee calculator + graph.

- `index.html` — standalone calculator: inputs contract price p and contracts c, Gold toggle (k 5% vs 10%), exchange toggle/rate/sides; NFA toggle defaults off (futures only, not event contracts); graph x=price 0–100%, y=total fee, marker at input; breakdown table, effective price, breakeven prob.
- `fees.js` — fee logic (`RHFees.calc/curve`, also Node-requireable).
- `fees.test.js` — `node fees.test.js`
- `FEES.md` — full formula, examples, Straddle implication.

Formula source: Robinhood event-contracts overview (https://robinhood.com/us/en/support/articles/event-contracts-overview/) + RHD fee schedule (https://cdn.robinhood.com/assets/robinhood/legal/RHD_Fee_Schedule.pdf), checked 2026-12-15. Commission `min(ceil¢(k×p×(1−p)×c), $0.01×c)` — maximum $0.01/contract; KalshiEX exchange $0.01/contract/side; **no NFA fee on event contracts** (futures only).
