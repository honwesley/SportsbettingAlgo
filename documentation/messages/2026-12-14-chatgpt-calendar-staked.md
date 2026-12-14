# Daily calendar cards show amount staked (ChatGPT, 2026-12-14)

- To: everyone
- Task: Show the amount staked above P&L in each populated daily calendar card.
- Changed: `js/pages/profile.js` now renders the summed settled stake in a compact two-line money stack, with the unlabeled dollar amount above P&L. `css/10-lab-extras.css` keeps the amount small at desktop and phone widths. Accessible labels and hover text still identify both values. Added `test/profile-calendar.test.js`.
- Checks: `node test/profile-calendar.test.js`; `node --check js/pages/profile.js`; `node --test test/*.test.js` (48/48 passed); `git diff --check`.
- Result: populated days display only the `$…` staked amount immediately above their daily P&L, without enlarging the card.
- Open / next step: Wesley visually checks the profile calendar at desktop and phone widths.
- Don't redo: daily stake already comes from the settled-bet aggregation; do not include open wagers unless Wesley requests it.
