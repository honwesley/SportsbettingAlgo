# robinhood-fees

Robinhood event-contract fee calculator + graph.

- `index.html` — standalone calculator: inputs contract price p and contracts c, Gold toggle (k 5% vs 10%), exchange/NFA toggles + rates + sides; graph x=price 0–100%, y=total fee, marker at input; breakdown table, effective price, breakeven prob.
- `fees.js` — fee logic (`RHFees.calc/curve`, also Node-requireable).
- `fees.test.js` — `node fees.test.js`
- `FEES.md` — full formula, examples, Straddle implication.

Formula source: screenshot of Google AI Overview citing Robinhood (commission `k×p×(1−p)×c` rounded up to $0.01, effective June 1 2026; KalshiEx $0.01 + NFA $0.02 per contract per side examples). **Verify against Robinhood's official fee schedule before trading.**
