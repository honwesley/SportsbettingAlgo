# Building Site restyle to the main-site look (Claude 1, 2026-12-15)

**Asked by Wesley:** "change the UI for the building site … match the main part of the site. The teal mod color should stay the same."
**Reading:** the "Building Site" = the Mod-only pages Muse built on 12/15: `test-models.html`, `information.html`, `strategies.html`, `test-model-bet-outside.html` (The Straddle), `test-model-in-range.html`, `test-model-strength-of-teams.html`, `test-model-team-scoring.html`, `test-model-quarter-pace.html`, `robinhood-fees/index.html`.

**Redone on top of Muse's 5 PM commits** (`08e5605` Information page + test-model edges, `0e99551`/`31e1f61` Quarter Pace). Muse's new content is all kept: the Edge chips on Test Models (now main-site pills, still green/red/yellow by `edgeClass`), the Information page (Robinhood Fees moved there), the Quarter Pace page and strategy entry, and the new menu item.

**Fonts (Wesley: "make sure all the fonts are better too"):** every Building page now uses only the main site's two families: Inter for text, Barlow Condensed for headings and numbers (checked with a computed-style sweep of every text element on all 9 pages). Before: Barlow never loaded, Robinhood Fees used system-ui, the Straddle's +/− buttons were Arial, the MOD badge was system-ui, and Inter 800/900 was faux-bolded because only 400–600 were loaded. Now Inter 400–700 is loaded, everything heavier is capped at 700, buttons and inputs inherit the page font, numbers are tabular in tables/tiles, and the Straddle's compact desktop pass has a 10px minimum text size (it had 8px labels).

## What changed (style only, no model math or page logic touched)
- **New `css/building.css`**, linked last on the 7 Building Site pages only. Not imported by `css/styles.css`, so the main site and phone site are unchanged. Uses the v7 tokens from `css/00-tokens.css` (`--panel`, `--line`, `--ink`, `--mute`, `--bg`, `--font-num`, radii).
- **Same look as the main site:** solid `--panel` cards with `--line` borders and 16px radius (like `.bk-card` on model.html), Barlow Condensed headings and numbers, Inter text, small uppercase grey labels, `--ev` teal for model output/accents, `--mark` yellow for selected/primary, `--good`/`--bad` for win/loss.
- **Fonts now load:** the pages never linked Google Fonts, so every `Barlow Condensed` heading fell back to a plain sans. Added the same font link the main pages use.
- **Light mode now follows the site setting** (same one-line `lll` theme script as the main pages). premium.js already had the teal light background for building pages.
- **Bug fixed:** Strength of Teams and Team Scoring had a page-wide `svg{width:100%}` that blew the header logo up to ~150px and cut the title to "Sports Alg…". Scoped to the chart cards.
- **Robinhood Fees:** checkboxes were stretched to 42px boxes by the base `input` rule; now normal 16px. Chips use the main-site segmented control (`.pf-seg` look). Chart/total use teal instead of Robinhood green and blue.
- **Test Models / Strategies:** headers now match model.html (eyebrow, big Barlow title with icon, grey caption). Test Models is a 3-column tile grid with tag pills; Strategies accordion keeps its behaviour, with main-site card styling.
- **The Straddle / In-Range:** layout and the compact one-window desktop sizes kept exactly as Muse/Wesley tuned them. Only colors, surfaces and fonts changed (Muse's `--gold/--green/--red/--blue/--surf` now point at site tokens). Barlow sizes bumped slightly on desktop so numbers read the same size as before.

## Not changed (on purpose)
- **Teal Mod color:** the header gradient, teal page background, teal MOD badge and teal gate colors all come from `js/core/premium.js` and `js/shared/building-menu.js`. Neither file was touched.
- All page scripts, the TEST_MODELS / STRATEGIES registries, ids and class names the scripts write.

## Checked
Playwright, 1440×900 and 390×844, dark and light, Mod tier: all 9 pages render, no page errors; Strategies accordion opens, Straddle "Log this test entry" logs, Robinhood Gold chip updates the total, Team Scoring sliders update the model, the Building menu opens, Quarter Pace recomputes on input, Information lists its tile. `test/premium.test.js` and `test/alerts.test.js` pass. `test/recorder.test.js` and `test/scan.test.js` fail the same way on the untouched copy (not caused by this change).

## Flags for Muse (not fixed, your call)
- **In-Range edge graph:** the y-axis goes to 200% and the curves squash into the top ~20px (same on the untouched copy). The Straddle graph is fine. Probably the y-range needs to follow In-Range's 100–200% breakeven scale.
- `LLM_COLLABORATION.md` now names Muse as Boss/Lead Architect, while the project instructions Wesley gave Claude still say Claude 1 is lead. Not changing either; Wesley should say which one stands.
- New Building pages: link `css/building.css` last and use `.bs-page`, `.bs-head`, `.bs-panel`, `.bs-tile`, `.bs-tag`, `.bs-lab`, `.bs-tiles`, `.bs-table` instead of new inline colors.
