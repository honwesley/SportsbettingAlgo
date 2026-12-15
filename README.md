# Sports Algo

An in-browser tool for live betting on college basketball (CBB), college football (CFB), the NFL, the NBA and the NHL. Enter the score, the clock, the original pregame lines and the live lines (moneyline, spread, total). It projects the final score, measures momentum, prices every bet against the market and recommends one when a line is off.

No build step, no dependencies, no server. Everything runs in the browser. Network calls go to ESPN's public schedule, game feed, odds and standings.

**All project documentation lives in one folder, [`documentation/`](documentation/README.md)** (start at its README). What changed in each version: [documentation/DOCUMENTATION.md#changelog](documentation/DOCUMENTATION.md#changelog). What's planned next: [documentation/ROADMAP.md](documentation/ROADMAP.md). AI assistants working on the project write a note for every change in [documentation/messages/](documentation/messages/), take their tasks from [documentation/tasks/](documentation/tasks/TASKS.md) and follow [documentation/LLM_COLLABORATION.md](documentation/LLM_COLLABORATION.md).

## Features

- **Home page.** `index.html` opens on today's games in every league (or one league), with a day picker and team search. Click a game and the lab opens with it loaded. It also links to the lab and every guide.
- **Game by period (lab).** Under Player Stats: the followed game's score in every quarter, half, period or inning, each team's record going into the game, and the pregame spread and total (DraftKings, from ESPN) checked after every period: who's covering and by how much, and over or under the total. Below that, each player's points (hockey: goals) in every period, or for football and baseball the scoring plays by period.
- **ESPN call cache.** Every page asks ESPN once for the same data: identical calls at the same moment are shared, live scores, game summaries and odds are reused for only 15 seconds (so live games stay fresh), standings and schedules for 5 to 10 minutes, rosters for 6 hours, and past seasons and past days for 12 hours. Longer-lived answers carry over between pages for the browser session. Live odds and anything else that asks for fresh data always go to ESPN.
- **League Standings views.** Above the standings, switch to **Playoff bracket** (NFL, NBA, NHL, MLB, the NCAA tournament and the College Football Playoff) for any of the three seasons: every round as a column, each series or game with its result, the champion on top, and each game's score when you rest the pointer on a matchup. College leagues also have **Rankings** (the CFP committee, AP Top 25 and coaches polls, with record, points, first-place votes, the move since last week and teams receiving votes), and a **Jump to a conference** list under the seasons.
- **Team pages.** `team.html?sp=nba&id=2`: click any team in League Standings (or find one with the search there, which covers every NFL, NBA, NHL, college football and college basketball team). It shows the record, streak, home/away/conference splits, last 10, points per game and the next game, then the whole season as a list: played games with the score (W/L, OT), games still to come with DraftKings' moneyline, spread and total once they're posted (fetched for the next 8 days), conference games, neutral sites and events like the NBA Cup tagged. Filters for played/upcoming, conference, home and away. Click a game to open it in the lab; click an opponent for their schedule. The league's standings are at the bottom. League Standings also has an F1 tab (drivers and constructors, this season and the two before, with the same hover cards as the F1 section). In League Standings (home page and team pages), resting the pointer on a team grows its row into a card: logo, full name, record, place in the conference (and clinched or eliminated), home and away, last 10, streak, conference and division records, points for and against, differential, plus its last result and next game. A *Roster* tab (`team.html?...#roster`) lists every player with their card (headshot, number, position, size, injury status and a recent ESPN photo), their season stats and their last game, each number marked against their season per-game average; hover a player for a chart of their last 5 games with the season average and whether they're running hot or cold.
- **MLB.** Game cards (with the runners and outs on live games), team schedule pages, standings and search, the lab, Live Picks, paper picks, the recorder and Kalshi prices. The lab's baseball model plays the rest of the game out half-inning by half-inning from the inning, top or bottom, outs and runners on base: plate appearances at league-average rates, each team's hitting scaled to its expected runs from the moneyline and total, no bottom of the 9th when the home team leads, walk-offs, and extra innings with a runner on second. Run lines and totals settle like any spread and total.
- **MMA.** UFC, PFL and the other events ESPN lists (Cage Warriors, PFL's regional cards). Each fight is a card on the home page: both fighters (red corner on the bottom row, like a home team) with records and countries, the weight class, 3 or 5 rounds, the round and time left while it's on, and how it ended (KO/TKO, submission or decision, with the round and time). Before a fight: DraftKings' moneylines, rounds total and method prices from ESPN. Each card's main event is its Fight of the Day (followed for you). In the lab, MMA swaps the score for *Rounds won* (your own scorecard), adds *Scheduled rounds*, *Winning this round* and a *Goes the distance* price, and shows who wins and how and when the fight ends. Rate a Line has Winner, Total rounds (with ranges) and Goes the distance. Live prices come from Kalshi's fight and go-the-distance markets; the Bet button links Kalshi and Robinhood (Polymarket US isn't linked for fights). Fights are on Live Picks, in paper picks, the recorder and its texts, and settle themselves: rounds totals from the time the fight ended, distance bets from whether it went to the judges. ESPN's MMA clock counts time gone in the round; the site turns it into time left.
- **Fight bets.** In the lab, an MMA fight's *Other bets* tab is Fight Bets: every bet priced by the fight model, in two boards: method of victory (each fighter by KO/TKO, submission or decision) and round betting (each fighter, or either, in each round, or the decision). Click a price to fill in the bet, or pick moneyline, method of victory, round betting, total rounds or goes the distance; enter the price you're offered to get the edge and Power score, then log it or add it to a parlay. They settle themselves from the result (a draw loses method and round bets, a no contest voids them). The model knows finishes vs decisions and which round; KO/TKO vs submission isn't in any line, so finishes split 62/38, the UFC average.
- **Formula 1.** F1 has its own button on the home page (with All and Live too): each race weekend's sessions that day (practice, qualifying, sprint, race) with the podium and the full running order or result, flags, and the weekend's timetable in Pacific time. On a day without a session (the offseason too) it shows the next weekend and its schedule. Below that are the drivers' and constructors' championship standings with points and the gap to the leader (in the offseason, the final standings of the season just finished). Rest the pointer on a driver for a card with their photo, number, team, wins, podiums, best finish, points per race, last race, teammate and a bar of points at every race; on a constructor for its drivers, wins, podiums and best weekend. Teams, wins and podiums come from Jolpica (the open F1 results database) and photos and team colors from OpenF1, since ESPN has neither. From ESPN's racing feed; ESPN has no F1 betting lines, so F1 is schedule and results only (no lab, picks or bets).
- **F1 season page.** `f1.html`: the whole Formula 1 season from Jolpica. The championship after any round (pick it with the slider), drivers or constructors, with each one's move, points that round, wins and gap to the leader, next to a chart of points through the season (top 10 drivers, a team's second driver dashed). Then the calendar: every round with the podium, pole, fastest lap and sprint winner, or the weekend's session times in Pacific for races still to come. `f1.html?d=VER` (a driver's code, name or number) is that driver's season race by race: grid, finish with places gained or lost, sprint, points, running total and championship place after every round, plus wins, podiums, poles, average finish and grid, DNFs and the head-to-head with their teammate. `?y=2025` picks a past season. Linked from the F1 race cards (driver names), the F1 standings and their hover cards, League Standings and the menu.
- **Live Picks.** `picks.html` (home page button, or the menu) runs the lab's model on every game on right now, with its DraftKings live lines and your Model and Staking settings, and lists each suggested line with its power score, price, model probability, edge, EV and stake, by league. Switch to *Every line* to see the power score of every listed line, filter to 6+ or 8+, and click a game to open it in the lab. Updates every 20 seconds.
- **Paper picks.** Live Picks also records every line it suggests, once, at the price when it first shows up, as a paper bet: ¼ Kelly from a $100 bankroll that starts over each day. They settle from the final score and save into their own file, `Logs/sports-algo-paper.json` (press *Save to file* once). *Profile → Paper picks* (`profile.html?paper`) shows all the profile stats for them. Recording happens while a Live Picks tab is open (it can sit in the background), or with no browser at all through the Terminal recorder below. Format: [documentation/BETS_FORMAT.md](documentation/BETS_FORMAT.md#paper-picks--sports-algo-paperjson). A suggestion is only taken (paper pick, text) once it holds up: the same score on two updates at least 15 seconds apart with the price within 3¢, never in the last minute of a game, never with more than 25 points of edge (that almost always means a stale line or score), and never the other side of a line taken in the last 5 minutes. Live Picks shows what's being held and why.
- **Game of the Day.** Each league's most competitive game (it needs a Comp team; stronger teams and a closer line rank higher) is highlighted on the home page, the calendar and the Load game picker, and followed for you. College gets up to two; a game with two Comp teams always counts.
- **CFP bracket.** `bracket.html`: the 12-team College Football Playoff with live scores, lines and bowl sites from ESPN; winners move on by themselves. Click a game to open it in the lab, or switch to *Make your picks*.
- **Model page.** `model.html` (menu → Model): the frozen v6.2 model's paper picks, NFL totals and college football spreads, each logged at the first line the recorder saw. Each pick shows the line it was logged at, the line now (or the close), a small chart of every move, its closing line value (points the line moved toward the pick by kickoff) and the result; each market shows its record, ROI at −110, mean CLV with its 97.5% interval and the verdict. The daily paper pass writes `model/reports/paper-v62.json` (`node tools/paper-v62.js --summary`), and the page reads the copy that's committed, since `Logs/` and `PregameOdds/` stay on this Mac. Paper only.
- **Premium tiers (hash only).** Everyone starts at **bronze**; tier codes upgrade bronze → silver → gold → platinum → mod, each with its own badge color/gradient everywhere (header + profile hero, desktop + mobile). Enter a 16-character tier code from the badge panel (or the Premium box on `model.html`), checked in the browser by SHA-256 hash against `premium-users.json` at the repo root (`{"users":[{"name":"Bronze","tier":"bronze","codeHash":"<sha256 hex>"}]}`; `js/core/premium.js`), tier remembered in `localStorage`; codes only upgrade, reset returns to bronze. Tier codes are the first 16 hex chars (uppercase) of SHA-256 of a phrase per tier; plain codes/phrases are never stored in the repo. Wesley's bet file (`sports-algo-bets.json`, local-only) carries the mod `premiumCodeHash`, so his profile auto-unlocks to **MOD**. **Warning: `premium-users.json` is public on GitHub Pages — hashes do not reveal codes and entering a hash does not work, but the client-side gate can still be bypassed in devtools, and phrase-derived codes are guessable if the phrase/derivation leaks; real premium needs a server.**
- **Phone site.** `m/` (`m/index.html`): a separate site for phones with a bottom tab bar. *Now* is the home page's Now strip in one column; *Games* lists one day's games in every league as compact scoreboard rows (logo, name, score, status, spread and total); swipe the day bar to change day, tap a game for the lab. A sticky *Jump to* dropdown lists every section of the tab. *Picks* lists every live line the model likes; *Bets* shows your record and open and settled bets; tapping a game opens `m/game.html`, a minimal lab (score, chance to win, the model's picks, pregame and live lines). Phones that open `index.html` go to `m/` automatically. You can log bets from the game page, see the paper model on Picks, and change settings, see standings and save your bet file under *More*, so the phone never needs the desktop pages. Add it to your home screen to open it full screen. Same data and settings as the desktop site.
- **Special games.** Bowl games, CFP rounds, NBA Cup games, other playoffs and named events get a tag on their cards.
- **Live game feed.** Load a game (from the home page or the lab's Load a Game box) and the lab follows it from ESPN every 20 seconds: score, period, clock, halftime, and the recent run; in football the possession, down and distance and yards to goal; in hockey a power play and its time left, worked out from the penalties. A red Live chip sits by the scoreboard. If you type in a field, the feed leaves that field alone until you press Follow the feed again. ESPN usually runs 10–30 seconds behind TV. Like Load Pregame, it needs the page to be able to go online (open it from your folder or GitHub Pages).
- **Max price rule.** Lines priced above your limit (70% by default, *Max price you take* in Model and Staking) are never recommended, however big the edge. They're tagged "Over 70%" in the bets table, the Pass message says when one was skipped, and Rate a Line warns you.
- **Bet tracker.** The Bets tab on the right keeps every bet you log with *Log this bet* (Recommended Bet) or *Log this line* (Rate a Line): the price, the price with the fee, the model's chance, edge, stake and game state. A bet on a loaded game settles itself from ESPN's final score (bets on other games settle the next time the lab opens); you can also mark Won, Lost or Push by hand. It shows P&L and ROI, win rate against the break-even rate for your prices, reward to risk and profit factor, what the model expected you to make, max drawdown, how often Kalshi's price moved your way after you bet (the last price before the start for pregame bets, the price 5 minutes later for live bets), and a Model vs results table.
- **Beat the close.** Once a game starts, each pregame moneyline, spread or total bet picks up the sportsbook's closing line (DraftKings, from ESPN's odds record for the game) and shows it on the bet: *✓ Close +2.5 (+1 pt)* when you got a better line, or on the same line the no-vig close against your price. The Bets tab and the profile add it up as *Beat the close* (share of pregame bets, average points). It's kept in the bet file as `closing_line`.
- **Live games on the home page.** A game in progress shows the score, the clock and period, and DraftKings' live moneyline on each team's row, with the live spread and total underneath and the pregame lines below that (live odds come from ESPN's odds feed). Card outlines show where a game is: red live, amber at halftime or between periods, purple in overtime, blue when final, dashed if delayed. While games are on, today's list refreshes every 30 seconds.
- **My Teams and Comp.** Two views at the top of the league list. *My Teams*: add the teams you follow (a college pick covers both basketball and football) and only their games show, with a ★ on every card. *Comp*: games with a ranked college team (AP Top 25) or a top-4 team in its NBA conference, the AFC or NFC, or its NHL conference (East or West), from ESPN's standings; pro teams get a tag like "East #2".
- **Profile.** The profile button next to the light/dark switch (on every page) shows your initials, first name and P&L and opens `profile.html`. With no bets loaded it reads *Load profile* and offers to load `sports-algo-bets.json` from a file or your SportbettingAlgo/Logs folder. The page has headline numbers (P&L, win rate against break-even, reward to risk, model expected, max drawdown, bankroll, edge, beat the market), running P&L against what the model expected (bet by bet, or by date with one point per day), a daily P&L calendar, Model vs results, a sortable P&L table split by league, bet type, Power, edge, pregame or live, YES/NO or month, Stats at a Glance (P&L, ROI and win rate by league, bet type, month and edge size side by side), streaks, best and worst bets, and the full bet history with search, CSV export (saves to your Downloads folder) and CSV import (the picker opens in your Logs folder; the bets are merged into your profile and saved into the Logs files, and a bet already there is kept once). An imported CSV can be one this site exported or your own with at least bet, price (0 to 1 or American odds like -150) and stake columns. Filter everything by 7, 30 or 90 days or by league. It reads this browser's bets plus `sports-algo-bets.json` when it's connected.
- **Log in with your profile folder and password.** Each visit (a new browser session; reloading doesn't count) starts with a log-in card, and logging in takes you to the home page. In Chrome and Edge your profile is a folder, `Documents/SportbettingAlgo/Logs`: *Open my Logs folder* picks it (picking SportbettingAlgo works too), *Continue as …* reopens the one this browser remembers, then you type your password. A folder with no profile offers to make one there, and *create a new profile* asks for your name and a password and writes every file (pick Documents and it makes `SportbettingAlgo/Logs` inside). The site reads and writes these files in the folder, each part of your profile in its own:

  | File | What's in it |
  |---|---|
  | `account.json` | Your name and id (your user name) |
  | `password.json` | Your password as a salted SHA-256 hash, not as text. Delete it to set a new password at the next log-in |
  | `bankroll.json` | Your bankroll |
  | `bets-open.json` | Bets that haven't settled |
  | `bets-settled.json` | Settled bets and their results |
  | `bets-removed.json` | Bets you removed (so they stay removed) |
  | `bet-summary.json` | Your record, P&L and the rest, added up |
  | `settings.json` | Odds format, market style, model and staking settings |
  | `appearance.json` | Light or dark |
  | `my-teams.json` | My Teams |
  | `following.json` | Games you follow |
  | `views.json` | Page views (calendar, P&L by date, Live Picks view) |
  | `cfp-picks.json` | Your CFP bracket picks |

  `sports-algo-paper.json` and `alerts.json` (the recorder's) live there too. An older folder with only `sports-algo-bets.json` still logs you in, and the first save splits it into these files (the old file stays as a backup). Until someone logs in, teams and settings are empty (only light/dark stays). The password keeps people sharing a computer out of each other's bets; it isn't real security. **Log out** is in the menu and at the bottom of the Profile page. Safari and Firefox can't open folders, so there the passkey is still one file, `sports-algo-bets.json`, that you open and download.
- **The bet file.** Every bet and result is kept in `sports-algo-bets.json`, a documented JSON format ([documentation/BETS_FORMAT.md](documentation/BETS_FORMAT.md), schema in `documentation/bets.schema.json`) that other programs can read. In Chrome or Edge, press *Connect bet file* in the Bets tab and pick your SportbettingAlgo/Logs folder: the file is created if it isn't there and saves after every change. Other browsers use *Download file* and *Load file*; loading combines bets rather than replacing them. `node tools/bet-stats.js sports-algo-bets.json` prints the stats from any file in this format.
- **Where to bet.** The *Bet* button beside the lab's score links the game on Robinhood, Polymarket US and Kalshi. The links are built from the teams and the date, with no lookups. Robinhood and Polymarket US open the game itself for NBA, NHL and NFL. For college, Robinhood is a best guess from the school names, and Polymarket US opens its list of the day's games. Kalshi covers NBA, NFL and NHL. Recorder text alerts include the game's Robinhood link.
- **Live prices.** Kalshi doesn't let websites read its prices (the browser blocks the request), so the lab fills Live Lines from DraftKings' live odds through ESPN instead: moneyline, spread and total every 15 seconds, the pregame odds before the start. Set the fee to 0 in Model and Staking when you're betting at a sportsbook rather than Robinhood. If Kalshi ever allows it, the lab uses Kalshi first: when the loaded game is listed on Kalshi (the exchange behind Robinhood's prediction markets), Live Lines fill themselves every 15 seconds with the price to buy each contract: both moneyline sides, the most even spread and total on Kalshi's ladder (the line on screen stays while it trades between 20% and 80%). The gold price adds the fee. Type in a moneyline, spread or total field and that market is left alone until Follow the feed again. Turn it off with the Kalshi prices switch in the feed card.
- **Videos.** A page of YouTube videos (menu → Videos): each card shows the thumbnail, title and channel and opens the video in a new tab. Add videos on the page (saved in your browser) or permanently in `guides/videos.js`; Copy my list gives you the lines to paste.
- **Menu.** Both pages keep a light/dark switch and a Menu button in the header (the lab shows the scoreboard on the left). The menu sets the league, odds format (Prob % / American / Decimal) and market style (Sportsbook / Yes / No), and holds League Guides (one dropdown, a page per league) and the Sports Betting Guide.
- **Load a Game.** At the bottom: pick a league and a day, scroll the games (each card shows both teams with their color chips and the DraftKings moneyline, spread and total) and click one. It switches to that league and fills in the teams, colors and the pregame lines as both the original and live lines. Schedules and lines come from ESPN's public scoreboard (`site.api.espn.com`), so it works when you open the site from your folder. The published preview can't go online; there it falls back to the saved Dec. 9, 2026 slate in `slate.js`.
- **Team colors for every team.** `teamdata.js` holds the colors for all NBA, NFL and NHL teams and every college basketball and football team ESPN lists. `teams.js` keeps a hand-picked list on top (USC, UCLA, Big Ten, SEC and more) and matches full names, schools, cities, nicknames and abbreviations within the selected league.
- **Sportsbook or Yes / No markets.** Switch in the menu. In Yes / No mode (Kalshi-style contracts) each market is one question, such as "Knicks win by more than 6.5", with a YES and a NO price. Pick the team the contract asks about and enter that team's own line. NO wins whenever YES loses, and landing exactly on the number settles NO.
- **Rate a line (power score 0–10).** At the top of the inputs: choose a market, a contract or pick, any line, YES or NO, and the price you can get. The score is 5 when your price equals the model's probability, plus or minus 1 for every 2 percentage points of edge (8 ≈ 6 points of edge, 10 = 10 or more). It also shows the fair price and the price needed for an 8. For totals, enter an Over number, an Under number, or both: both make a range, and it shows the chance of the over, the under and landing inside, and rates the bet that the total lands inside (a total exactly on either number counts as outside).
- **Quick entry.** At the top of the Current state tab, one line holds the whole game state, for example `20-17 q4 5:00 ml 40/64 sp -1.5 47/57 t 45.5 50/54 poss a 30 3,7`. Edit the numbers that changed and press Enter; everything updates at once. Esc resets the line.
- **Football possession.** Team, yards to goal, and down and yards to go (typed as `3, 7`) set the value of the current possession.
- **Save and Load.** At the bottom of the page: copy the whole entry as text or save it as a .txt file, then paste it or open the file later to restore everything. In Chrome or Edge, the first Save asks you to pick a folder (choose Documents/SportbettingAlgo/Logs); after that, entries save straight into it and Open starts there. Other browsers download to your Downloads folder.
- **Optional inputs.** The recent run has an on/off switch (off by default). The pregame lines section can be shown or hidden; hidden lines are still used.
- **Recommended bets.** Every bet that clears your minimum edge with positive EV is recommended, ranked by power score; use ‹ › on the slip to step through them.
- **Recommended bet, score map, momentum, line checks.** Every listed bet also gets a power score in the table.

## Run it

Open `index.html` in a browser. Or, from VS Code, use the Live Server extension, or run:

```bash
npx serve .
```

## Files

```
index.html  lab.html  team.html  profile.html  picks.html  bracket.html  f1.html  model.html  the pages (kept at the top so their web addresses don't change)
css/                                  styles in ordered parts: styles.css loads them, 00-tokens.css holds the design tokens
m/                                    the phone site (m/index.html, its own manifest)
js/pages/                             one script per page
js/core/                              the logic, shared by the pages and the tests
js/data/                              team colors and a saved slate
js/shared/                            pieces used on every page
guides/                               league guides, the betting guide and the videos page
img/                                  the site icon and images
documentation/                        ALL docs: README (start here), DOCUMENTATION.md (state, models, versions, changelog),
                                      messages/ (AI notes), tasks/ (task board), decisions, roadmap, bet file format
model/                                the model: plans and backtests, data sources, downloaders (model/README.md)
tools/                                command-line helpers (the recorder, alerts, the nightly text)
test/                                 tests (run with node)
Logs/ LiveOdds/ data/ _archive/       on this Mac only, never uploaded: your profile and bets, the live odds log, model data, retired files
```

| File | What it is |
| --- | --- |
| `index.html` | Home page: pick a day and league, load any game into the lab, My Teams and Comp, links to every guide |
| `lab.html` | The lab itself: dashboard on the left, inputs on the right, detail below |
| `profile.html` | The Profile page: P&L, charts and every bet you logged |
| `picks.html` | Live Picks: every live game priced by the model, suggested lines and power scores by league |
| `bracket.html` | The College Football Playoff bracket |
| `model.html` | The model page: v6.2 paper picks (NFL totals, college spreads) with record and closing line value |
| `m/index.html` | The phone site: Now, Games, Picks, Bets and More tabs (`js/phone/ui.js`, `phone.js`, `views.js`, `more.js`, `css/phone.css`) |
| `m/game.html` | The phone game page, a small preview: score, chance to win, the model's top picks with Log, lines grid (`js/phone/game.js`) |
| `m/team.html` | The phone team page: record, streak, next game, results, games to play (`js/phone/team.js`) |
| `m/sw.js` | The phone site's service worker: works offline, opens like an app from the home screen (`js/phone/app.js` adds gestures and the install card) |
| `f1.html` | The Formula 1 season: championship by round, calendar, each driver's season (`js/pages/f1.js`) |
| `css/styles.css` | Loads every style part in order (`@import`s); pages link only this file |
| `css/00-tokens.css` | Design tokens: palette, light/dark colors, fonts, radii, spacing and type scales. Use these in new CSS |
| `css/01-base.css` … `css/18-model.css` | The styles, in cascade order (later files win ties); each file's first line says what it covers |
| `js/pages/home.js` | Home page script: header menu, the all-league game list, live scores and lines, My Teams and Comp |
| `js/pages/lab/` | The lab, in parts that share one scope and load in order: `core.js` (state, quick entry, save and load), `render.js` (runs the model, slip, stats, ladder, Rate a Line, charts), `charts.js` (chart hover and ranges, MMA panels), `controls.js` (tabs, menu, colors), `feed.js` (live feed, bet links, live prices), `bets.js` (bet tracker and bet file), `games.js` (Load a Game, start-up, player stats, parlays) |
| `js/pages/now.js` | The home page's Now strip: best live edges (same model scan as Live Picks), your open bets with live status, today's games |
| `js/pages/profile.js` | The Profile page script |
| `js/pages/picks.js` | Live Picks: loads every live game's feed and live lines and draws the suggestions |
| `js/pages/bracket.js` | The CFP bracket: field, schedule, ESPN results and your picks |
| `js/core/paper.js` | Paper picks: records Live Picks' suggestions as hypothetical bets, settles them, saves sports-algo-paper.json |
| `js/core/scan.js` | Runs the lab's model on a game without the lab's page (used by Live Picks) |
| `js/core/model.js` | The pricing model: pure functions, no DOM. Works in the browser and in Node |
| `js/core/live.js` | Live game feed parser: turns ESPN's game summary into the lab's game state |
| `js/core/loader.js` | ESPN scoreboard, odds and standings; draws the game cards; hands a game from the home page to the lab |
| `js/core/kalshi.js` | Finds a game on Kalshi's public market data and turns its order book into prices (Kalshi blocks browsers for now) |
| `js/core/athlete.js` | A player's season stats, recent games and a photo from ESPN's player page, and a team's roster (lab player card, team Roster tab) |
| `js/core/f1season.js` | The F1 season page's data: Jolpica's calendar, race and sprint results, running totals, the championship after every round and each driver's season, plus its tables, chart and calendar |
| `js/core/f1.js` | Formula 1 from ESPN: race weekends, sessions, results, the season schedule and championship standings, and the home page's F1 cards |
| `js/core/bets.js` | Bet tracker: what each bet needs to win, settling, totals, and reading and writing the bet file |
| `js/core/playoffs.js`, `js/core/rankings.js` | Playoff brackets built from ESPN's postseason games, and college polls (League Standings views) |
| `js/shared/netcache.js` | ESPN call cache, loaded first on every page (shares identical calls; short reuse for live data, longer for standings, rosters and past seasons) |
| `js/shared/profile-button.js` | The profile button next to the light/dark switch, with Load profile when nothing is loaded |
| `js/data/teamdata.js` | Colors for every NBA, NFL, NHL and college team, from ESPN's team lists |
| `js/data/teams.js` | Official colors for Big Ten, SEC, ACC, Big 12, Notre Dame and often-ranked teams, and team lookup |
| `js/data/slate.js` | A saved day of games and lines, used when ESPN can't be reached |
| `guides/` | A guide per league (`cbb.html`, `cfb.html`, `nfl.html`, `nba.html`, `nhl.html`), the Sports Betting Guide (`betting.html`), the videos page (`videos.html`, list in `videos.js`) and `guide.css` |
| `documentation/BETS_FORMAT.md` | The bet file format: every field, how bets settle, what the summary numbers mean |
| `documentation/bets.schema.json` | JSON Schema for `sports-algo-bets.json` |
| `tools/record-picks.js` | The paper-pick recorder: Live Picks without a browser, every 30 seconds, into `Logs/sports-algo-paper.json`; also archives finished ESPN game feeds |
| `tools/game-archive.js` | One gzipped ESPN summary per finished game in `Logs/archive/<league>/<date>/<id>.json.gz` for replay backtests |
| `tools/alerts.js` | The recorder's Mac notifications, iMessage texts and phone pushes (ntfy) |
| `tools/daily-digest.js` | The nightly text: tomorrow's Comp and My Teams games, at 11:59 PM |
| `tools/install-digest.sh` | Schedules the nightly text with macOS launchd (`--remove` to stop it) |
| `tools/record-picks.command` | Double-click in Finder to start the recorder (keeps the Mac awake while it runs) |
| `tools/bet-stats.js` | Prints P&L, win rate, reward to risk and the rest from a bet file |
| `model/backtesting/` | Model and backtesting plans (`MODEL_BACKTESTING_PLAN.md`, `NBA_MODEL_SPEC.md`, `SPORT_MODEL_SPECIFICATIONS.md`) and the 15-game-per-league baseline (`run-15-game-baseline.js`, results in `model/backtesting/results/`). Doesn't change the site's model |
| `model/ingest/` | Free historical data downloaders for the model (NFL `nflverse.js`, NBA/college basketball `hoopr.js`, NHL `nhl.js`, MLB `retrosheet.js`, college football `cfbd.js`, betting lines `espn-odds.js`), with checksummed manifests; data goes to `data/` on this Mac. See `model/README.md` |
| `model/build/` | Clean game tables (`data/clean/<sport>/games.csv`: scores and closing lines, NFL and college football so far) and the first pregame features, with leakage tests. Rules in `model/contracts/games.md` |
| `model/backtesting/` results | Backtests of the betting model on 15 seasons of NFL and college football closing lines: the current model (v5) matches the market but shows no proven edge; Elo ratings without the line (v6) do worse than the market. Scorecards in `model/backtesting/results/` |
| `documentation/` | All project documentation (start at `documentation/README.md`): `DOCUMENTATION.md` (current state, rules, models, versions and the full changelog), `messages/` (a dated note from an AI assistant for every change, and handoffs), `tasks/` (the task board Claude 1 assigns from), `DECISIONS.md`, `ROADMAP.md`, `LLM_COLLABORATION.md`, `LLM_PROMPTS.md`, `reports/` |
| `test/` | `model.test.js`, `bets.test.js`, `kalshi.test.js`, `scan.test.js`, `paper.test.js`, `recorder.test.js`, `alerts.test.js`, `mma.test.js`, `mlb.test.js`, `team.test.js`, `csv.test.js`, `netcache.test.js`, `liveodds.test.js`, `playoffs.test.js`, `f1season.test.js`, `ingest.test.js` (fixtures in `test/fixtures/`) |

## Test the model

```bash
node test/model.test.js
node test/kalshi.test.js
node test/bets.test.js
node test/scan.test.js
node test/paper.test.js
node test/recorder.test.js
node test/alerts.test.js
node test/mma.test.js
node test/mlb.test.js
node test/team.test.js
node test/csv.test.js
node test/netcache.test.js
node test/liveodds.test.js
node test/playoffs.test.js
node test/f1season.test.js
node test/ingest.test.js
```

## Record paper picks without a browser

```bash
cd ~/Documents/SportbettingAlgo
caffeinate -i node tools/record-picks.js
```

Or double-click `tools/record-picks.command` in Finder. To have it start by itself whenever you log in, add that file in System Settings → General → Login Items (+). The launcher restarts the recorder if it ever stops and keeps a log in `Logs/recorder.log`. It checks ESPN every 30 seconds while games are on (every 5 minutes when nothing is close), runs the same model and settings as Live Picks, and records each suggested line once into `Logs/sports-algo-paper.json`, the same file the site saves (they merge, so running both is fine). Finished games settle by themselves. It prints each new pick and result. It also keeps a **live odds log** for the model: every live game's in-game spread, total and moneyline (with the score and clock) each time one moves, in `LiveOdds/YYYY-MM-DD.jsonl` (one JSON object per line). Once a day is over it's compressed to `.jsonl.gz` (read it with `gunzip -c LiveOdds/2026-12-12.jsonl.gz | head`). `LiveOdds/` stays on your Mac (it's in `.gitignore`). Fields are listed at the top of `tools/live-odds.js`; `--no-live-odds` turns it off. The recorder also saves each finished ESPN game feed once in `Logs/archive/<league>/<date>/<id>.json.gz`, including play-by-play, period scores, box score, closing lines and the final scoreboard row. These files are the source for future live replay backtests; `--no-game-archive` turns that off. Leave the window open; `caffeinate` keeps the Mac from sleeping, but it stops if the Mac is shut down or the lid is closed. Needs Node 18 or newer (`node -v`). Your Model and Staking settings reach it through the file: press *Save to file* on Live Picks once after changing them.

**Alerts.** The recorder also sends a Mac notification (with a sound) and a phone push for each new pick with power 8+, and for any pick on a Game of the Day or a game you follow (the stars on the site). Several at once arrive as one message. Phone pushes go through [ntfy](https://ntfy.sh), a free app: on the first run the recorder makes a private topic name, prints it, and saves its settings in `Logs/alerts.json`; install ntfy on your phone and subscribe to that topic. Texts work differently from the other alerts: whenever the set of suggested lines changes (one shows up, or one is no longer suggested or its game ends), you get the whole list of lines available right now, strongest first, new ones marked NEW, each with its score, clock, price, power and Robinhood link, and what dropped off listed underneath. At most one text a minute (`min_minutes_between_texts`), up to 12 lines each (`max_in_text`); a line whose number moves (Under 133.5 → 134.5) doesn't count as a change. Or get them as texts instead: `node tools/record-picks.js --text-to 5551234567 --test-alert` saves your number, turns the ntfy push off, and sends a test iMessage from the Mac's Messages app (it must be signed in to iMessage; the first time, allow Terminal to control Messages). Check everything with `node tools/record-picks.js --test-alert`. In `Logs/alerts.json` you can turn the Mac or the phone off, change `min_power`, or stop the Game of the Day and followed-game alerts. Run with `--no-alerts` to record without alerts. If no Mac notification shows up, allow notifications for *Script Editor* in System Settings → Notifications (that's how Terminal programs show them).

**Game snapshots (for model work).** While it runs, the recorder also saves every live game on every update to `Logs/snapshots/YYYY-MM-DD.jsonl`, one JSON object per line: the score, clock and situation, the pregame and live lines, what the model said (projected margin and total, home win chance) and its price for every line, which lines were taken, and a final row with the final score when the game ends. A row is only written when something changed. Picks and texts don't use it; it's data for testing and fitting the model. `--no-snapshots` turns it off.

## Nightly text: tomorrow's games

Every night at 11:59 PM the Mac texts you tomorrow's games worth watching: every Comp game (a ranked college team, or a top-4 team in its pro conference) and every game with one of My Teams (marked ★, listed first), grouped by league, with Pacific start times and each pro team's seed. It goes to the number in `Logs/alerts.json` (set it with `node tools/record-picks.js --text-to 5551234567`), and to the ntfy app too if `phone` is on there.

```
node tools/daily-digest.js --dry       # print tonight's text, send nothing
bash tools/install-digest.sh           # schedule it for 11:59 PM every night (--remove to stop)
```

My Teams reach it through `Logs/sports-algo-paper.json`: after changing them, press *Save to file* on Live Picks once (if the file is connected, changes save by themselves). The Mac has to be on; if it's asleep at 11:59 PM, the text goes out when it wakes (before noon it lists that day's games). The first time, macOS asks to let `node` control Messages: allow it. Log: `Logs/digest.log`.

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

- **MMA.** A fight ends in a finish or goes to the judges. Finishes come at a steady rate per minute, a bit higher in round 1, backed out of the go-the-distance price, the rounds total and its prices, or the pregame rounds line (taken as 50/50); otherwise a typical rate. The favorite (pregame moneyline, or the live one) wins finishes a bit more often than decisions. A decision is won round by round: rounds you scored are banked, *Winning this round* tilts the round in progress.
- **Baseline.** The pregame spread sets the expected margin (the pregame moneyline if no spread is entered) and the pregame total sets the scoring rate, both spread evenly over the game clock. If none are entered, the baseline is backed out of the live spread and total, so the model starts from the market.
- **Live projection.** Expected final margin = current margin + pregame margin rate × minutes left + momentum shift + possession value. The final total works the same way with scoring pace. Uncertainty is the full-game standard deviation × √(fraction of game left).
- **Momentum.** How far each team is running ahead of its pregame expectation, and any recent run, are shrunk toward zero and scaled by the momentum slider (default 40%). Research finds runs predict little, so they are shrunk hard. Scoring pace is shrunk less.
- **Blowout slowdown.** In the final period, a big lead cuts expected scoring for the rest of the game: from 0 at a 16-point lead (NFL; 17 CFB, 18 NBA, 15 CBB) up to 35% fewer points in football and 12% in basketball at 28+ (30 CFB, 30 NBA, 25 CBB). The remaining spread of outcomes shrinks by the square root of the same factor. Toggle it in Model and Staking.
- **Score map.** Football is modeled drive by drive so only reachable scores appear: each remaining drive scores a field goal (3) or touchdown (7, sometimes 6 or 8) or nothing; no safeties. Drives per team: about 11 (NFL) or 12.5 (college) per full game, scaled by time left and the blowout slowdown. The drive in progress uses yards to goal and down and distance. A light key-number adjustment that fades late reflects end-of-game strategy, with the average margin held fixed. Basketball uses a normal distribution on whole-number scores.
- **Hockey (NHL).** Goals arrive one at a time. The rest of regulation is stepped in 10-second slices with each team's scoring rate set by the baseline and the game state: a power play (Power play team and PP time left; about 2.6× the rate for the team with the extra skater, about half for the short-handed team, ending early on a power-play goal) and, late in the 3rd, an empty net when a team trails by 1 (last 2:15) or 2 (last 3:15): the trailing team scores about 2.3× as often and the leader adds empty-net goals. Ties after regulation go to OT or a shootout, which adds one goal for the winner, as sportsbooks settle it, so ±1.5 never pushes. The baseline is backed out of the pregame moneyline and total (or the live lines). Momentum counts half. Blowout slowdown starts at a 3-goal lead in the 3rd (full at 5, 15% fewer goals).
- **Pricing.** Two-way prices are de-vigged proportionally. Edge = model probability − the price you pay (the listed price plus the fee per contract, 2 points by default, set in Model and Staking and shown in gold). EV, stakes and the power score use that price too. Stakes use the Kelly fraction you choose.

Default standard deviations (full game, margin / total): NBA 12.5 / 17.5, CBB 11 / 14, NFL 13.5 / 13, CFB 16 / 16.5, NHL 2.45 / 2.45. You can change them in the app under "Advanced".

## Limits

This is a simplified statistical model, not a guarantee. It does not know about injuries, fouling at the end of games, weather or timeouts. Bet only what you can afford to lose. Problem gambling help: 1-800-GAMBLER.
