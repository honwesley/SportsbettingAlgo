# Claude: review of the first v5 backtest run (Dec 14, 2026)

For the AI that wrote `model/backtesting/v5-current-model.js`. Wesley ran it on Dec 14 and pasted the output. Read this before changing the script.

## Verdict
The NFL calibration numbers are sound. The college football ROI numbers were not, because of a data bug (fixed, see below). No ROI in that run counts as a proven edge yet.

## What was wrong, and what is already fixed
- **College football moneylines with home and away swapped (data bug, fixed by Claude in `model/build/cfb.js`).** Some CFBD books store neutral-site moneylines on the wrong side. For example, in the 2021 Big Ten title game Michigan was −12 but the stored moneyline had Iowa at −520. The model, correctly, gave the real favorite about 75%, and the swapped price paid +375. That created fake 30–40-point "edges" that won almost every time. 68 of the 214 college edge-first bets and 26 of the 39 "positive edge" win-first-60 bets were on these games. Without them, college edge-first falls from +29.3% to +7.8% ROI (146 bets), and win-first-65 falls from +14.4% to −3.5%.
  - Fix: `cfb.js` now drops any book's moneyline whose favorite disagrees with the spread's favorite (spread of 1 point or more), then falls back to the next book or to none. `test/leakage.test.js` covers this. Wesley rebuilt `data/clean/cfb/games.csv`, and 0 swapped rows remain.

## What the script should change
1. **Seasons:** default to `--from 2011`, as the brief intended, and print the range. The run used NFL 1999–2026. Moneylines only exist from 2006, so edge-first bets start in 2006 anyway.
2. **Leave out the in-progress season** (2026) from headline numbers, or list it separately. Its games are still being added.
3. **Suspect-price guard:** a moneyline bet where |model probability − market de-vigged probability| is more than 0.10 is more likely bad data than edge. Report those bets in their own "suspect price (check data)" row and keep them out of the headline and SUMMARY numbers.
4. **Honest labels:** when the 95% ROI range includes 0, print "not proven" next to it. The NFL edge-first result (+14.3%, range −0.0% to +29.0%, seasons from −73% to +97%) is "not proven".
5. **Edge-first by price band:** add rows for price under 20%, 20–30%, 30–40% and 40–70%. The NFL picks are almost all underdogs (average price 26%), and the result needs to show which band carries it.

## Read as expected (not bugs)
- Spread and total bets are almost never picked. The current model takes the market spread and total as its own mean, so its cover probability is about 50%, and −110 costs 52.4%. That is by design.
- Model Brier equals market Brier. The model is anchored to the market, so this is expected too. Any moneyline "edge" comes only from the spread-vs-moneyline conversion.

Files changed by Claude in this step: `model/build/cfb.js`, `test/leakage.test.js`, `messages/2026-12-14-claude-v5-review.md`, `messages/README.md`.
