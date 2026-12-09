# Sports Algo

An in-browser tool for live betting on college basketball (CBB), college football (CFB), the NFL, the NBA and the NHL. Enter the score, the clock, the original pregame lines and the live lines (moneyline, spread, total). It projects the final score, measures momentum, prices every bet against the market and recommends one when a line is off.

No build step, no dependencies, no server. Everything runs in the browser. The only network call is Load Pregame, which reads ESPN's public schedule.

## Features

- **Home page.** `index.html` opens on today's games in every league (or one league), with a day picker and team search. Click a game and the lab opens with it loaded. It also links to the lab and every guide.
- **Live game feed.** Load a game (from the home page or Load Pregame) and the lab follows it from ESPN every 20 seconds: score, period, clock, halftime, and the recent run; in football the possession, down and distance and yards to goal; in hockey a power play and its time left, worked out from the penalties. A red Live chip sits by the scoreboard. If you type in a field, the feed leaves that field alone until you press Follow the feed again. Live odds are still entered by you, and ESPN usually runs 10–30 seconds behind TV. Like Load Pregame, it needs the page to be able to go online (open it from your folder or GitHub Pages).
- **Videos.** A page of YouTube videos (menu → Videos): each card shows the thumbnail, title and channel and opens the video in a new tab. Add videos on the page (saved in your browser) or permanently in `guides/videos.js`; Copy my list gives you the lines to paste.
- **Menu.** Both pages keep a light/dark switch and a Menu button in the header (the lab shows the scoreboard on the left). The menu sets the league, odds format (Prob % / American / Decimal) and market style (Sportsbook / Yes / No), and holds League Guides (one dropdown, a page per league) and the Sports Betting Guide.
- **Load Pregame.** At the bottom: pick a league and a day, scroll the games (each card shows both teams with their color chips and the DraftKings moneyline, spread and total) and click one. It switches to that league and fills in the teams, colors and the pregame lines as both the original and live lines. Schedules and lines come from ESPN's public scoreboard (`site.api.espn.com`), so it works when you open the site from your folder. The published preview can't go online; there it falls back to the saved Dec. 9, 2026 slate in `slate.js`.
- **Team colors for every team.** `teamdata.js` holds the colors for all NBA, NFL and NHL teams and every college basketball and football team ESPN lists. `teams.js` keeps a hand-picked list on top (USC, UCLA, Big Ten, SEC and more) and matches full names, schools, cities, nicknames and abbreviations within the selected league.
- **Sportsbook or Yes / No markets.** Switch in the menu. In Yes / No mode (Kalshi-style contracts) each market is one question, such as "Knicks win by more than 6.5", with a YES and a NO price. Pick the team the contract asks about and enter that team's own line. NO wins whenever YES loses, and landing exactly on the number settles NO.
- **Rate a line (power score 0–10).** At the top of the inputs: choose a market, a contract or pick, any line, YES or NO, and the price you can get. The score is 5 when your price equals the model's probability, plus or minus 1 for every 2 percentage points of edge (8 ≈ 6 points of edge, 10 = 10 or more). It also shows the fair price and the price needed for an 8.
- **Quick entry.** At the top of the Current state tab, one line holds the whole game state, for example `20-17 q4 5:00 ml 40/64 sp -1.5 47/57 t 45.5 50/54 poss a 30 3,7`. Edit the numbers that changed and press Enter; everything updates at once. Esc resets the line.
- **Football possession.** Team, yards to goal, and down and yards to go (typed as `3, 7`) set the value of the current possession.
- **Save and Load.** At the bottom of the page: copy the whole entry as text or save it as a .txt file, then paste it or open the file later to restore everything. In Chrome or Edge, the first Save asks you to pick a folder (choose Documents/Sportsbetting Log); after that, entries save straight into it and Open starts there. Other browsers download to your Downloads folder.
- **Optional inputs.** The recent run has an on/off switch (off by default). The pregame lines section can be shown or hidden; hidden lines are still used.
- **Recommended bets.** Every bet that clears your minimum edge with positive EV is recommended, ranked by power score; use ‹ › on the slip to step through them.
- **Recommended bet, score map, momentum, line checks.** Every listed bet also gets a power score in the table.

## Run it

Open `index.html` in a browser. Or, from VS Code, use the Live Server extension, or run:

```bash
npx serve .
```

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home page: pick a day and league, load any game into the lab, links to every guide |
| `home.js` | Home page script: header menu (shares settings with the lab) and the all-league game list |
| `lab.html` | The lab itself: dashboard on the left, inputs on the right, detail below |
| `loader.js` | Shared game loader: reads ESPN's scoreboard, draws the game cards, hands a game from the home page to the lab |
| `live.js` | Live game feed parser: turns ESPN's game summary into the lab's game state |
| `styles.css` | All styles, light and dark themes |
| `model.js` | The pricing model: pure functions, no DOM. Works in the browser and in Node |
| `app.js` | Reads inputs, runs the model, draws the charts and tables |
| `teams.js` | Official colors for Big Ten, SEC, ACC, Big 12, Notre Dame and often-ranked teams, filled in when you type a team name |
| `teamdata.js` | Colors for every NBA, NFL, NHL and college team, from ESPN's team lists |
| `slate.js` | A saved day of games and lines, used by Load Pregame when ESPN can't be reached |
| `guides/` | A guide page per league (`cbb.html`, `cfb.html`, `nfl.html`, `nba.html`, `nhl.html`), the Sports Betting Guide (`betting.html`) and `guide.css` |
| `guides/videos.html`, `guides/videos.js` | Videos page: your YouTube list as thumbnail cards that open in a new tab. Edit `videos.js` to change the list |
| `test/model.test.js` | Sanity tests for the model |

## Test the model

```bash
node test/model.test.js
```

## Push to GitHub

```bash
git init
git add .
git commit -m "Sports Algo"
git branch -M main
git remote add origin https://github.com/<your-username>/sports-algo.git
git push -u origin main
```

To host it for free, turn on GitHub Pages in the repository settings (Settings → Pages → deploy from the `main` branch, root folder).

## How the model works

- **Baseline.** The pregame spread sets the expected margin (the pregame moneyline if no spread is entered) and the pregame total sets the scoring rate, both spread evenly over the game clock. If none are entered, the baseline is backed out of the live spread and total, so the model starts from the market.
- **Live projection.** Expected final margin = current margin + pregame margin rate × minutes left + momentum shift + possession value. The final total works the same way with scoring pace. Uncertainty is the full-game standard deviation × √(fraction of game left).
- **Momentum.** How far each team is running ahead of its pregame expectation, and any recent run, are shrunk toward zero and scaled by the momentum slider (default 40%). Research finds runs predict little, so they are shrunk hard. Scoring pace is shrunk less.
- **Blowout slowdown.** In the final period, a big lead cuts expected scoring for the rest of the game: from 0 at a 16-point lead (NFL; 17 CFB, 18 NBA, 15 CBB) up to 35% fewer points in football and 12% in basketball at 28+ (30 CFB, 30 NBA, 25 CBB). The remaining spread of outcomes shrinks by the square root of the same factor. Toggle it in Model and Staking.
- **Score map.** Football is modeled drive by drive so only reachable scores appear: each remaining drive scores a field goal (3) or touchdown (7, sometimes 6 or 8) or nothing; no safeties. Drives per team: about 11 (NFL) or 12.5 (college) per full game, scaled by time left and the blowout slowdown. The drive in progress uses yards to goal and down and distance. A light key-number adjustment that fades late reflects end-of-game strategy, with the average margin held fixed. Basketball uses a normal distribution on whole-number scores.
- **Hockey (NHL).** Goals arrive one at a time. The rest of regulation is stepped in 10-second slices with each team's scoring rate set by the baseline and the game state: a power play (Power play team and PP time left; about 2.6× the rate for the team with the extra skater, about half for the short-handed team, ending early on a power-play goal) and, late in the 3rd, an empty net when a team trails by 1 (last 2:15) or 2 (last 3:15): the trailing team scores about 2.3× as often and the leader adds empty-net goals. Ties after regulation go to OT or a shootout, which adds one goal for the winner, as sportsbooks settle it, so ±1.5 never pushes. The baseline is backed out of the pregame moneyline and total (or the live lines). Momentum counts half. Blowout slowdown starts at a 3-goal lead in the 3rd (full at 5, 15% fewer goals).
- **Pricing.** Two-way prices are de-vigged proportionally. Edge = model probability − no-vig market probability. EV uses the price you entered. Stakes use the Kelly fraction you choose.

Default standard deviations (full game, margin / total): NBA 12.5 / 17.5, CBB 11 / 14, NFL 13.5 / 13, CFB 16 / 16.5, NHL 2.45 / 2.45. You can change them in the app under "Advanced".

## Limits

This is a simplified statistical model, not a guarantee. It does not know about injuries, fouling at the end of games, weather or timeouts. Bet only what you can afford to lose. Problem gambling help: 1-800-GAMBLER.
