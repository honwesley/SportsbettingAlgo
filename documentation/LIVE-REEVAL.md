# Live Re-evaluation + Derived Moneyline

Wesley 2026-12-14 (driving note) / 2026-12-15 approval.

- Paper bets log only when Wesley logs on and confirms. Offline betting is not available.
- Live lines lag 1–2 minutes; stale odds created false edges previously.
- Signal flow: stale price + model true% → Wesley inputs current live price →
  re-evaluate true% vs live price, show edge, drawbacks, win prob, verdict.
- Low-frequency trading: win probability first (90/10, D-028 supersedes D-026 80/20), edge only 10% consideration.
  High-frequency edge-first does not apply (capital + confirmation time).
- Lead context: up 10 in Q1 ≠ up 10 with 3 min left. NBA comebacks common;
  CBB halftime blowout more reflective of scoring ability.
- Moneyline: no historical ML opens in data; paid history rejected.
  Free route: derive ML/win% from spread (`derivedMoneyline`), capture real ML
  in recorder going forward.

## Files to copy to Mac repo
- `js/core/live-reeval.js` → repo `js/core/live-reeval.js`
- `test/live-reeval.test.js` → repo `test/live-reeval.test.js`
- This doc → `documentation/LIVE-REEVAL.md`

## Next wiring (Mac back)
1. Phone + desktop card: live-price input, re-eval verdict/drawbacks (deploy both).
2. Recorder: add moneyline fields to snapshots.
3. nba-picks.js: derived ML from spread_corr in nba-picks.json.
4. Run: `node test/live-reeval.test.js`
