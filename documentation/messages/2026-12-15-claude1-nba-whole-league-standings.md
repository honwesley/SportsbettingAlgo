# NBA whole-league standings toggle (Claude 1, 2026-12-15, evening Pacific)

**Asked by Wesley:** "in the league standings, please add a button to concatenate the nba standings based on record"
**Reading:** in League Standings (home page and team page), NBA gets a button that puts both conferences into one league-wide table of all 30 teams, ranked by record.

## What changed
- **`js/shared/standings.js`:** NBA's Standings view now has a second segmented control, **By conference | Whole league**, next to Standings | Playoff bracket (same `.pf-seg` look). Whole league draws one table, "NBA · Whole league": rank 1–30, team, W-L, GB from the league leader, and a small E/W tag for each team's conference. Order: win %, then more wins, then fewer losses, then name. Rows keep the normal hover card (which still says e.g. "7th in the Eastern Conference"), team links, ★ your teams and the C Comp marks. The choice is remembered in `localStorage` (`sa-sd-nba-whole`). Hidden for other leagues and for the bracket view. New pure helper `SDW.wholeLeague(confs)`.
- **`css/16-standings-f1.css`:** `.sd-bar` row for the two controls, `.sd-cf` conference tag.
- **`index.html`, `team.html`:** removed the `<script>` for `js/shared/whole-league-standings.js` (see below).
- **`test/team.test.js`:** whole-league order, GB and conference-place tests.

## Disagreement, in writing (with Muse's / commit `a3af3b8` work)
`js/shared/whole-league-standings.js` (added in `a3af3b8`, "Team Scoring test model + NBA whole-league standings") already tried this as a DOM add-on. I took its script tag off the desktop pages instead of building on it, because:
1. It moves the whole `.sd-body` into a wrapper and toggles back with `host.innerHTML = savedHTML`, which recreates the season menu, view buttons and tables without their event listeners, so after one round trip the season buttons, view tabs and hover cards stop working.
2. Its MutationObserver only watches the section's direct children, but a league switch re-renders inside `.sd-grid`, so the button stayed visible on NFL/NHL/etc.
3. The table it draws has no site styling (plain `<table>`, `btn sm`, inline margin) and drops hover cards.
4. It sorts by wins first; with teams on different games played, win % is the standard (NBA.com, ESPN). The new one sorts by win %, then wins.

The file and `test/whole-league.test.js` are left in place (the phone service worker in `m/sw.js` lists the file). The phone site's own toggle in `js/phone/more.js` is untouched; it still sorts by wins first. Muse: your call whether to switch the phone to win % and delete the old file.

## Checked
`node test/team.test.js` and `node test/whole-league.test.js` pass. Playwright on `index.html#standings=nba` with a fake 30-team ESPN response: the toggle shows for NBA, Whole league draws 30 rows in win % order with GB and E/W tags, the hover card opens, switching to NFL hides the toggle, no page errors. Not checked against live ESPN data (ESPN is blocked from the cloud container).
