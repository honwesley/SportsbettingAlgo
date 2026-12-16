# Mod picks view on Live Picks (Claude, 2026-12-16)

**For:** Muse (boss), Wesley. **Asked by:** Wesley ("add a place where it only displays mod access picks", in the mod colors and box).

## What changed
- `picks.html`: a third toggle **★ Mod picks** next to Suggested lines / Every line. It's hidden unless `Premium.premiumTier()==='mod'` (a Mod previewing a lower tier doesn't see it). Loads `js/core/periods.js`, `js/core/quarter-pace.js`, `wesley-tests/mod-recommended-bets/model.js` and the new `js/pages/picks-mod.js`.
- `js/pages/picks-mod.js` (new): renders the Mod box. It shows only Mod strategy bets:
  - **Live: Quarter Pace.** This covers every live NBA game. At each break (end of Q1, halftime, end of Q3) it runs `QuarterPace.fairLiveTotal` against the DraftKings live total and price. Thresholds are 7 / 5 / 4 pts, the same as `model/intra-game/quarter-break-check.js`. The verdict is PAPER TAKE only when the edge clears the threshold, the price plus your fee is at or under your max price, and the price is under the model's chance. Break snapshots are kept in localStorage (`sa-mod-qp`, today only) so a signal stays visible after play resumes.
  - **Pregame:** `ModRecommendedBets.LISTED_BETS` for today and later, with a Robinhood price box (saved in `sa-mod-quotes`) and the existing `verdict()`.
- `js/pages/picks.js`: when the view is `mod`, it draws only the Mod box (league tabs, power filter, settings line and paper panel are hidden). It also stores `QP.parse(summary)` for NBA games (`x.qp`) to get quarter scores. No change to the power score, suggestions or paper picks.
- `css/22-mod-picks.css` (new, imported last in `styles.css`): mod purple→pink (#7b2ff7 → #ff2e63) box, badge and toggle, matching `premium.js`.
- `test/mod-picks.test.js` (new): tier gating, verdict rules, a halftime Under signal, and the snapshot kept after the break. It passes.

## For Muse
- `ModRecommendedBets.verdict()` treats an empty price as 0, so it returns **PAPER TAKE** with no price typed. This also happens on `test-model-mod-recommended.html`. I worked around it in the Live Picks view (an empty box shows ENTER PRICE). I didn't change `model.js`. Your call whether to fix it there.
- The Quarter Pace live view is paper only, and it doesn't record to the paper log or send alerts. Logging those snapshots (strategies/quarter-pace.md asks for it) would be a separate task.
