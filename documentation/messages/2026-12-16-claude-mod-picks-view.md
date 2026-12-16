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

## Update (later 2026-12-16): total line box on pregame Mod picks
Wesley asked to type the actual total line next to the Robinhood price. Each pregame card now has an **Over/Under line** box (saved in `sa-mod-lines`), and the verdict needs both the line and the price (ENTER LINE → ENTER PRICE → verdict).
- **For Muse (strategy data):** `LISTED_BETS` entries don't say which total their `truePct` was computed at. If you add `line` (the reference total) to an entry, Live Picks moves True % to the typed line along a normal with SD 18.09 (Strength of Teams `total_diff.sd`; override per bet with `sd`), and moves the take/breakeven caps by the same amount. Without `line`, True % stays as listed, and the line is only recorded. No change to `model.js` or the strategy rules from me.

## Also (UI fit pass, same day)
`css/23-fit.css`: full-width pages, smaller headings. Cards now use `overflow:clip` instead of `overflow:hidden` (the hidden version from 21-no-overlap.css stopped every sticky header and sidebar inside cards from sticking, and pushed the profile card headers down over their charts). League Standings now sits in a card.

## Update: dated Mod picks and card cleanup (Claude, 2026-12-16)
- Mod picks now pages through dates (prev / date / next / Today, default today). Each page shows the chosen day and the next day.
- Quarter Pace lists every NBA game on those days: upcoming (pregame total, checks to come), live (break checks), final (saved snapshots).
- Pregame cards show `LISTED_BETS` whose `date` equals that page's day, so future-dated bets you add appear on their own date.
- Pregame card layout only: line + Robinhood ask + action on one row, model numbers (True %, take, breakeven, limit bid, edge at bid / ask) in one stat strip. Your `verdict()` / `limitPlan()` logic is unchanged.
- test/mod-picks.test.js now expects your new labels (ENTER ASK, TAKE ASK).
