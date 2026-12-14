# Changelog

Versions follow `vMAJOR.MINOR`. A new major number marks a significant update to the site, and a minor number marks a smaller release in between. Each version is a git tag on the commit shown (`git tag -l` lists them). Newest first. Dates are Pacific time.

What's planned for v5 and later is in [ROADMAP.md](ROADMAP.md).

- **v7**: final UI, replay/QA and Christmas hardening (in progress; target 12/20, then 12/23 and 12/24 patches)
- **v6**: frozen model research and live paper tracking (tag target `925f6e0`)
- **v5**: measurement, CLV and the first Model page (tag target `f68c8da`)
- **v4**: live odds data for the model, playoff brackets, college rankings and the F1 season page
- **v3**: Live Picks, the paper-pick recorder, MMA, profiles as a Logs folder, F1 and the standings work
- **v2**: Sports Algo, a betting site on ESPN data, with Kalshi and DraftKings prices, a bet tracker and a profile
- **v1**: the original live betting calculator

## v7: See, replay and release hardening

Target `v7.0` is Sunday 2026-12-20 after the replay slice, full tests, desktop/phone QA, accessibility/performance work and test-run-1 disposition. `v7.1` is the 12/23 verified-fixes release; `v7.2` is the 12/24 Christmas lock. Neither patch accepts unrelated new features.

### Changes toward v7.0
- **Power score built around winning.** The 0-10 power score is now 70% the model's chance the bet hits (50% = 0, 70% = 5, 90%+ = 10) and 30% edge (5 = fair). A bet priced worse than the model's chance is capped at 5 (Fair). Suggested bets need positive EV and either a 70%+ chance to hit or the minimum edge, ranked by power. Labels: Strong, Lean, Fair, Weak, Avoid. Backtest by tier: `model/backtesting/power-v7.js` (`results/power-v7.md`).

## v6: Learn (tag target `925f6e0`)

The cumulative Learn checkpoint contains the NFL/CFB market-plus work, NFL and per-league v6.3 comparisons, NBA v1, robustness checks, the pre-registered v6.4 test and live paper tracking. It is research only: no model has proven positive ROI.

## v5: Measure (tag target `f68c8da`)

The cumulative Measure checkpoint contains historical backtests, closing-line value in the bet tracker, daily paper tracking and the first Model page with record and CLV.

## v4: data for the model, playoff brackets and rankings

### Changes after v4.2
- **Finished-game archive for replay backtests.** The Terminal recorder now saves each completed ESPN game feed once in `Logs/archive/<league>/<date>/<id>.json.gz`. Each atomic gzip contains the raw summary (play-by-play, period scores, box score and closing-line records) plus the final scoreboard row. Existing games are skipped before any network request. `--no-game-archive` disables it and `--archive-dir` changes the local destination. New tests: `test/game-archive.test.js` and the recorder integration test.
- **Bet sync between phone and computer (free, no iCloud).** Bets now live in a secret GitHub Gist as well as each browser: connect a device once with a GitHub token that only has the *gist* scope, and every bet you log, settle or remove shows up on the others within about a minute (the newest edit of each bet wins, removed bets stay removed, someone else's gist is never mixed in). `js/shared/sync.js` runs on every page: it syncs on open, a few seconds after any bet change, every minute while the page shows, and when you come back to the tab. The Sync box is in the phone's More tab and at the bottom of the desktop profile page (status, last sync, Sync now, View gist, Disconnect). The token stays in that browser only; the gist has your bets but not your password or settings.
  - **Mac files follow the phone:** `tools/sync-bets.js` copies the gist into `Logs/sports-algo-bets.json` (keeping its owner, password and settings) and the profile folder's `bets-open`, `bets-settled`, `bets-removed` and `bet-summary` files, and sends anything new back. Set up once with `node tools/sync-bets.js --setup` (token saved in `Logs/sync.json`, git-ignored); the first run backs the files up to `Logs/backups/before-sync/`. Also `--dry` and `--watch`. The paper-pick recorder runs it every minute by itself once it's set up (`--no-sync` turns that off). Chrome/Edge with the Logs folder connected also write synced bets straight into it.
  - New test: `test/sync.test.js` (fake GitHub gist API). Phone service worker cache bumped to `sa-m-3`.
- **Phone site feels like an app.** Add it to your home screen and it opens full screen with its own icon, and works offline (`m/sw.js` keeps the site's files and the last ESPN answers; the site's own files are always fetched fresh first, so a push shows up on the next open).
  - **Gestures:** swipe left or right to move between tabs (each tab keeps its scroll spot); swipe right on a game or team page to go back; pull down at the top of any page to refresh it; tap the tab you're on to glide to the top.
  - **Motion and feel:** tabs and days slide in from their side, pages glide into each other (Safari 18.2+, Chrome), gray shimmer rows while data loads, everything tappable sinks a little when pressed, a small buzz on phones that allow it, a short toast after logging a bet, and an offline notice.
  - **Glass tab bar:** the tab bar floats above the page as frosted glass, and the open tab sits on a glass pill that slides (with a little bounce) to whichever tab you tap.
  - **Get the app card:** on the second visit, a one-time card shows how to add it to the home screen (one-tap Install on Android). Also under More › Settings › App.
  - **Phone team page** (`m/team.html`, `js/phone/team.js`): team colors, record and standing, streak / last 10 / home / away, next game, results and games still to play. Opens from a team on the game page or a standings row.
  - **Game page is now a preview, not the lab:** smaller scoreboard, the model's top 3 picks only (*Log* opens a box with the line, your odds and the stake, filled in from the model and all changeable; a changed line is logged at your number with no model edge claimed), the lines as one small spread / total / moneyline grid (live once the game starts), no venue, no *Every live line* list, and no model card before or after the game.
  - New icons for the home screen (`img/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-apple-180.png`). New file `js/phone/app.js` (gestures, offline, install card, toast).
- **NBA model v1 (paper only).** A new NBA game table from ESPN game summaries (2016-17 to now, `model/build/nba.js`), 25 pregame features (`model/features/nba.js`), and a walk-forward backtest of the closing line plus a learned correction, comparing ridge regression with a small neural network written in plain JS (`model/backtesting/nba-v1.js`, results in `model/backtesting/results/nba-v1.md`). Result: no model beats the NBA line yet; the neural net did worse than ridge. `tools/paper-nba.js` logs every upcoming NBA game at the first line seen, with each model's correction, and grades it on closing-line value; it runs in the 9 AM paper pass. `model/ingest/espn-core-odds.js` now takes `--sport nba` (lines for 2023-24 and 2024-25, and opening lines), and the NBA downloader now covers October to September (the 2020 bubble playoffs and the July 2021 Finals). New test: `test/nba.test.js`. Extra backtests (`model/backtesting/nba-v1-explore.js`): no single feature, group, threshold, subset or simple home/favorite/over bias beats the line either. With opening lines (2023-24 on), one lead turned up: NBA totals picked by the starting weights (pace and an efficiency projection) beat the closing line by +0.74 points on average, and the 2026-27 holdout confirmed it only barely (+1.35 on 20 bets). It's paper-tracked as model `start`, not proven. Holdout check: `model/backtesting/nba-v1-holdout.js`.
- **Phone site stands on its own.** Nothing on the phone site sends you to the desktop pages any more (one small *Open the full desktop site* link stays at the bottom of More).
  - **Log bets from the phone:** every line on the game page (the model's picks, and *Every live line* under them) has a stake box (filled with the model's Kelly stake) and *Log bet*. It goes into the bet tracker exactly like the lab's ticket (rule, price, model %, edge, power, game state), marked `src: phone`. The page doesn't redraw while you're typing a stake.
  - **Paper model on the Picks tab:** the v6.2 paper record from `model/reports/paper-v62.json` (each market's record, ROI, CLV and verdict, then open and settled paper picks with their CLV), so the desktop Model page isn't needed.
  - **More tab** (fifth tab): who's logged in with record and profit, **Save my bet file** (a phone can't write into the passkey file by itself; logging out saves a copy first when it can't), log in or out; settings for odds format, market style and light/dark; and standings for every league (logos, W-L, GB, streak; college conferences fold open one at a time).
  - The game page drops *Open in the full lab*; the Now strip's bets without a game go to the Bets tab.
- **Phone site: game page, Picks and Bets tabs.** The tab bar is now Now, Games, Picks and Bets; *Full site* moved to the monitor icon in the header.
  - **Game page** (`m/game.html?sp=&id=&d=`): tap any game (Games tab, Now strip, Picks, an open bet) for the minimal lab: the scoreboard with logos, the model's chance to win for each side as a bar, the model's picks right now (price, model %, edge, power, stake; one look, so it says to check the price), the DraftKings lines pregame and live (spread with juice, total, moneylines), your bets on that game, a follow star, and *Open in the full lab*. Refreshes every 20 seconds while live.
  - **Picks tab:** every line the model likes right now, grouped by game (logos, score, clock), strongest first; lines still confirming show faded. The tab shows a green count. Links to the model page and the full Live Picks.
  - **Bets tab:** record, profit, ROI and money at risk, every open bet (live ones with the score and *Winning* / *Losing* / *Needs 3*), and the last 20 settled with W/L and profit. Log in button when nobody is logged in.
  - The Jump to dropdown works on every tab (games on Picks, Open and Settled on Bets). The Now strip's *All Live Picks* and *All bets* go to these tabs, and its Today list drops the color chips.
  - Shared phone pieces moved to `js/phone/ui.js` (PH); new `js/phone/views.js`, `js/phone/game.js`, `m/game.html`. `js/pages/now.js` takes `data-game`, `data-picks` and `data-bets` and shares its live games as `window.NOW`; the desktop is unchanged.
- **Phone site: every league, every day.** The Games tab and its *Jump to* dropdown now list every league, MMA and F1 included, even when there's nothing on: leagues with games come first, and empty ones sit at the bottom with *No games today* (*No fights today* for MMA, *No sessions today* for F1). MMA fights show each fighter's photo from ESPN (their corner color if the photo can't load) and the moneylines, with the loser faded after the fight. F1 sessions show the session, the race weekend, the time or status and the top three once it's run, and open ESPN's race page. Finished games keep their spread and total under the score. The dropdown opens and closes a little slower.
- **Phone site asks you to log in,** the same way as the desktop site: once per visit, with your passkey and its password. On an iPhone, which can't open a folder, pick your passkey file (`sports-algo-bets.json`, saved from the profile page's *Download file* into Files or iCloud Drive). Bets, My Teams and settings then load from it.
- **Phones open the phone site.** On a phone, the home page (`index.html`) sends you straight to `m/`. *Full site* in the phone tab bar takes you to the desktop site and keeps that phone there (remembered as `sa-full`), with a *Phone site* link in the menu to go back; opening `m/` again switches phones back to the phone site. Computers and tablets are never redirected.
- **Phone site, step 1 (v9 started early): `m/`.** A separate site made for one hand on a phone, at `m/index.html` (on GitHub Pages: `/SportsbettingAlgo/m/`). It shares the desktop's code and data (same ESPN loader, model, bet tracker and settings in the same browser); only the layout is new.
  - **Bottom tab bar:** Now, Games, Live Picks and Full site, in thumb reach, with the number of live games on the Games tab. Top bar with the time (Pacific) and the light/dark switch.
  - **Now tab:** the home page's Now strip (best live edges, your open bets, today) in one column with bigger rows; the game line under each bet wraps instead of cutting off the score.
  - **Games tab:** one day's games for NFL, NBA, NHL, MLB, CFB and CBB, grouped by league, live first. Each game is one compact scoreboard row: team logo and short name (no city; college teams by school), both scores (the winner's bright), the status in the middle (live in red, halftime in amber), and under it just the spread and total. Arrows or a swipe on the day change the day, and tapping the day goes back to today. Today's list refreshes every 20 seconds. Tap a game to open it in the lab (the desktop lab for now; a phone game view is a later step).
  - **Sticky section dropdown:** a *Jump to* bar sticks under the header on both tabs. It shows the section you're scrolled to, and tapping it drops down (animated, with a staggered list) every section of the tab: the three Now panels, or each league with its game count plus an *All games / Live only* switch on Games. Pick one to glide to it. Respects reduced motion.
  - **Add to Home Screen:** `m/manifest.webmanifest` and the iPhone meta tags, so it opens full screen like an app.
  - New files: `m/index.html`, `m/manifest.webmanifest`, `js/phone/phone.js`, `css/phone.css` (every rule scoped to the phone page, so desktop pages don't change). `js/pages/now.js` takes `data-base` and `data-schedule` so its links work from `m/`; on the desktop nothing changes.
  - Fix: the Today panel's date could show the day before for anyone outside Pacific time.
  - Fix: college football showed games from later in the week under today (ESPN's college football scoreboard answers with the whole week, so bowl games days away came along). `GL.fetchDay` now keeps only that day's college football games (Pacific) plus any live one, on every page.
  - Not yet: MMA on the Games tab, a phone game view, quick bet log, sending phones from the desktop home page to `m/`, offline support. Your bets show on the phone only once they're in that phone's browser (sync is v9's accounts work).
- **v7 UI rebuild, step 2: the home page's Now strip.** Three panels at the top of the home page, above Load a Game:
  - **Best live edges:** every live game run through the lab's model with its DraftKings live lines (the same check as Live Picks, with the same settings from the lab's Model and Staking tab), up to five suggested lines, at most two per game, strongest first, with price, edge, power and stake. Lines still waiting for a second update to confirm show faded as *confirming*. Click one to open the game in the lab. Read-only: paper picks are still logged by Live Picks and the recorder.
  - **Your open bets:** open bets from the tracker, live games first, with the score and how each stands right now (*Winning now* / *Losing now* for moneylines and spreads, *Needs 6 more* or *Over by 3* for totals), stake and to-win, plus the total at risk.
  - **Today:** how many games are live, to come and final, and the next five to start.
  - Updates every 20 seconds while the tab is open. New files: `js/pages/now.js`, `css/19-now.css` (written only with the design tokens). The home page now also loads `js/core/model.js`, `live.js` and `scan.js`.
- **v7 UI rebuild, step 1: design tokens and the stylesheet split.** Nothing looks different; this is the groundwork for the new desktop UI.
  - `css/styles.css` (224 KB, 2,600 lines) is now 19 files in `css/`, loaded in order by `css/styles.css`, which is just a list of `@import`s, so no page changed. The parts keep the old rule order exactly (later parts win ties), so the cascade is the same as before: `00-tokens`, `01-base`, `02-lab`, `03-header-home`, `04-profile`, `05-games`, `06-lab-bets`, `07-calendar`, `08-bracket`, `09-picks`, `10-lab-extras`, `11-team`, `12-menu`, `13-motion`, `14-polish`, `15-profile-players`, `16-standings-f1`, `17-f1`, `18-model`. Each file starts with a line saying what's in it.
  - **Design tokens** in `css/00-tokens.css`: a palette (`--gray-50` … `--gray-950`, `--yellow`, `--green`, `--red` …), the existing light/dark colors (`--bg`, `--ink`, `--mute`, `--line`, `--panel`, `--board`, `--home`, `--away`, `--mark` …, gathered from around the old file), fonts (`--font-text`, `--font-num`), radii (`--r-xs` … `--r-pill`, `--r-round`), and spacing (`--sp-1` … `--sp-7`) and type size (`--fs-xs` … `--fs-3xl`) scales for new work. About 600 lines now use the tokens instead of repeated hex colors, font stacks and radii.
  - Checked in a browser: all eight pages at desktop and phone width, dark and light, have identical computed styles before and after.
- **Football: first touchdown.** The lab's player stats for NFL and college games show who scored the game's first touchdown (name, team, quarter and clock) above the tables, with a *first TD* tag on that player's row. *First touchdown of the game* is a new player bet next to *Any touchdown*, with Yes or No instead of a line; it settles from ESPN's scoring plays (a defensive or return touchdown counts, and no touchdown in the game means Yes loses). New test: `test/firsttd.test.js`.
- **Model page** (`model.html`, in the menu): the paper-tracked v6.2 picks, NFL totals and college football spreads, each with the line it was logged at, the line now or at the close, a chart of every move, its closing line value and its result, plus each market's record, ROI and mean CLV with the verdict. The daily paper pass now also writes `model/reports/paper-v62.json` (`node tools/paper-v62.js --summary`), the copy the site reads; commit it to publish.
- **Bet tracker: beat the close.** Pregame moneyline, spread and total bets pick up the sportsbook's closing line (DraftKings via ESPN) once the game starts, and each bet shows whether it beat it and by how much. *Beat the close* in the Bets tab and on the profile adds it up. Saved in the bet file as `closing_line` (docs/BETS_FORMAT.md).
- **Model backtests on 15 seasons** (NFL 2011–2025, college football FBS from 2013), scored against the closing lines:
  - **v5, the current model:** exactly as accurate as the betting market (Brier 0.211 vs 0.210 NFL, 0.178 vs 0.178 college), because it's built on the line. The site's picks made +11.7% (NFL) and +7.6% (college) at closing prices, but both ranges include zero, so that's not proven. The high-hit-rate (win-first) picks broke even in the NFL and lost about 5% in college.
  - **v6, Elo team ratings without the line:** less accurate than the market, with no information the line didn't already have. Its picks lost 5–7.5%.
  - **v6.1, the line plus a correction** from efficiency (EPA), rest, QB, injuries and talent: as accurate as the market overall, with two possible leads: NFL totals and college spreads. Its picks were roughly break-even, not proven.
  - **v6.2, a confirmation test with rules fixed in advance**, against opening lines: **NFL totals confirmed**, with the line moving toward the model's side by 0.8 points on average (barely above zero, 53 bets). College spreads were not proven.
  - Results: `model/backtesting/results/`.
- **Live paper tracking** of the model's NFL totals and college spreads: the recorder now also logs pregame lines (`PregameOdds/`), and a daily pass (`tools/paper-daily.js`, scheduled with `bash tools/install-paper.sh`; if its log says "Operation not permitted", give node Full Disk Access in System Settings → Privacy & Security) logs paper bets to `Logs/paper-v62.jsonl`. `node tools/paper-v62.js --report` shows the record and closing-line value. Paper only: no real bets.
- **Opening-line downloader** for the model (`model/ingest/espn-core-odds.js`): ESPN's per-game odds records, which carry NFL opening totals for 2014–2016 and 2023 on.
- **Fix: college football moneylines with home and away swapped** in the source data (neutral sites) are dropped from the game table. They made the first backtest show a fake +29%.
- **Lab: finished games no longer project a whole extra game.** When ESPN's final summary came without a period, the lab read it as the 1st quarter with the clock at 0:00 and projected three more quarters on top of the final score (a 116–106 final showed a projected 261–247). A followed game that's over now shows the actual result: 100% for the winner, the final score as the projected final, and no spread of outcomes. The period box is also set to the end of regulation (or overtime) when a game ends.
- **Lab: fair total no longer shows −150 on big totals.** The fair line was only searched between −150 and 400, so any total past 400 came back as −150. It now searches the outcomes' own range.
- New test: `test/final.test.js`.
- **Team rosters by importance**, for every league: starters first, by ESPN's depth chart (Brock Purdy before the 49ers' backup QBs), then the second string and so on, with practice squad and injured reserve last. Each player carries a tag such as "Starter · QB", "2nd · WLB" or "Rotation 1". College teams have no ESPN depth chart, so they're ordered by this season's team leaders.
- **Roster filters**: offense, defense or special teams (guards/forwards/centers in basketball, forwards/defense/goalies in hockey, hitters/pitchers in baseball), then any position in it.
- **Depth chart view** on the Roster tab: each formation (offense, defense, special teams; power play and penalty kill in hockey) with starter to fourth string and injury tags. College depth charts are built from the roster and season stats. Click a name to jump to the player's card.
- **Roster hover**: the player's row grows in place to show their last 5 games. Rest the pointer on any stat in the row (season or last game) to chart that stat instead.
- New test: `test/roster.test.js`.

### v4.1 (2026-12-13)
- **F1 season page** (`f1.html`): the championship after any round of the season, for drivers or constructors, with a slider to step through it, each one's move and points that round, and a chart of points through the season. Below it is the full calendar: the podium, pole, fastest lap and sprint winner for each race run, and the session times in Pacific for races still to come.
- **F1 driver pages** (`f1.html?d=VER`): one driver's season race by race, with grid, finish, places gained, sprint, points, running total and championship place after every round, and upcoming races. Season totals include wins, podiums, poles, average finish and grid, DNFs and the teammate head-to-head. A points chart compares them with their teammate and the leader.
- **Folders reorganized**: the changelog and roadmap moved to `docs/`, the model plans to `model/backtesting/`, the site icons to `img/`. Retired files (the old single-file lab script and old downloads) moved to a local `_archive/`, and old profile backups to `Logs/backups/`. Page addresses are unchanged.
- Driver names on the F1 race cards, the F1 standings hover cards, League Standings (F1) and the menu all link to the new page. Past seasons go back five years.

### v4.0 (2026-12-12)
- **Live odds log for the model.** The paper-pick recorder (`tools/record-picks.js`) now also records every live game's in-game spread, total and moneyline, with the score and clock, each time one of them moves. Today's lines go to `LiveOdds/YYYY-MM-DD.jsonl`, and each earlier day is compressed to `.jsonl.gz`. It's kept off GitHub and only records while the recorder is running and the Mac is awake. The format is in `tools/live-odds.js`.
- **Stats at a Glance** on the profile page: P&L, ROI and win rate by league, bet type, month and edge size, side by side.
- P&L Table: "Market" is now "Bet type", with player props, parlays, method of victory and rounds as their own rows. Imported CSV bets are sorted by their wording. The edge buckets now cover your own bets too, wherever an edge was logged.
- CSV import: a date-only Date column is read as that day in your time zone.
- **Playoff brackets** in League Standings for this season and the two before. They cover the NFL, NBA, NHL and MLB, the NCAA tournament and the College Football Playoff. Each round is a column, with every series or game next to the ones that fed it. The champion is shown on top, and you can rest the pointer on a matchup for each game's score.
- **College rankings**: the CFP committee rankings, the AP Top 25 and the coaches poll, each with record, points, first-place votes and the move since last week.
- **Jump to a conference**: a list under the college seasons that scrolls straight to a conference.
- Load a Game: the day picker and Today sit right after the clock instead of out at the far edge.
- This changelog, with every version from the first calculator on.

## v3: Live Picks, the recorder, profiles and F1

### v3.7 (2026-12-12), `c4c9928`
- **Standings hover cards**: the hovered row grows into the team card, with no duplicated name or record. Works for all leagues and F1.
- **Game by period** card in the lab, showing each team's score by quarter, half, period or inning and the record going into the game. The pregame spread and total are checked after every period, followed by player scoring by period or the scoring plays.
- **Hover-open menu**: the menu opens on hover and closes when the pointer leaves it.
- **CSV import** on the profile page. The picker opens in the Logs folder, the bets are merged into your profile and saved into the Logs files, and duplicates are kept once. CSV export still goes to Downloads.
- **ESPN call cache**: identical calls are shared. Live scores, summaries and odds are reused for only 15 seconds. Standings and schedules are kept for minutes, rosters for hours and past seasons for 12 hours.
- An F1 tab in League Standings.

### v3.6 (2026-12-12), `0436c46`
- Standings: team rows expand on hover into a team card with the logo, home and away records, last 10, streak, points per game and the last and next game.
- F1 standings: hover cards for drivers and constructors (team, number, wins, podiums, per-race points, headshots and team colors from Jolpica and OpenF1).
- Fixed League Standings getting stuck on loading.
- Fixed the lab opening the wrong game (for example an MMA fight) from a game card, including after logging in.

### v3.5 (2026-12-12), `ea7eadb`
- F1 standings: drivers and constructors.

### v3.4 (2026-12-12), `e2a7155`
- Your profile is the Logs folder, split into separate files (account, password, bankroll, open, settled and removed bets, settings, appearance, My Teams, following and more). Safari and Firefox still use one `sports-algo-bets.json` file.
- Logging in takes you to the home page.
- Open bets show stake → payout on game cards and in the summary.
- MMA fight bets in the lab: method of victory, round betting and going the distance, priced by the fight model and settled automatically.
- Formula 1 on the home page: schedule and results.

### v3.3 (2026-12-11 to 12-12), `636c84d`
- Player Stats: sortable columns, a dot for who's in the game, a hover card with headshot, game photo and full name, FG, 3PT and PRA, and MLB batting and pitching tables.
- Profile: an Open bets tab with live scores and winning or losing now, and running P&L by bet or by date.
- A nightly 11:59 PM text of tomorrow's Comp and My Teams games.
- Password login with your user data in the file, Log out, and NCAA logos.

### v3.2 (2026-12-10 to 12-11), `9ed8d1b`
- Lab layout: a Line tab, Model and Staking in the menu, chapters under the scoreboard, sticky section headers, and a minimizable Player Stats.
- Videos: 32 learning videos by topic.
- Recorder snapshots for model work.
- Team pages for the 2024 to 2026-27 seasons.
- Page transitions and animations, subtle gradients, a header that the menu folds away, and a profile photo.
- Profile: a P&L by month view that takes over Bets by Day, and faster card fade-ins.

### v3.1 (2026-12-10), `870f489`
- Bet links to Robinhood and Polymarket US game pages, including a Robinhood link in alert texts.
- Chart hover odds. Bets link to their game. Rate a Line shows total ranges with over, under and inside chances. Max price 70%.
- P&L calendar week boxes with a weekly summary.
- MMA: fight cards, the fight model, Kalshi prices and Live Picks. Profile win rate by stake, calendar W-L and daily % gain.
- Stale-feed guards: picks are confirmed over two updates, the last minute is skipped, edge is capped and there are no flip-flops. A Bets tab for paper picks.

### v3.0 (2026-12-10), `62ce558`
- Game of the Day (auto-followed), the CFP bracket page, special-game tags and the tab icon.
- Live Picks page: every live game priced by the model.
- Paper picks at ¼ Kelly, the Terminal paper-pick recorder, and alerts (Mac notification, phone push, iMessage) with restart on failure and start at login.

## v2: Sports Algo, a betting site on ESPN data

### v2.2 (2026-12-10), `8bd2bfa`
- A bet ticket with contracts, bet links, a save button, follow and live views, team records, and your name in the header.
- Load-your-profile prompt and autosave to the bet file, which lives in Logs/ (kept out of git).
- Model pick, player stats and props, Other tab and parlays, a calendar view, and Pacific time.
- League Standings with Comp marks, a calendar with a live-now line, and game cards that pop up on hover.

### v2.1 (2026-12-09), `a9dc9e7`
- Kalshi live prices with fee pricing, the bet tracker, the bet file format, the profile page and a phone layout.
- Live scores, Kalshi prices and live DraftKings lines on game cards and in the lab, with My Teams and Comp views.
- The lab keeps its game across a reload. Lines priced over 80% are never recommended. Bets settle when games go final.

### v2.0 (2026-12-09), `f347402`
- Renamed to Sports Algo, with a live game feed from ESPN, Load Pregame from ESPN and colors for every team.
- Header menu, a home page with a league sidebar, and the YouTube Videos page.

## v1: the live betting calculator

### v1.1 (2026-12-08), `84f61ef`
- NHL added, with a Kings vs. Sharks sample game.

### v1.0 (2026-11-28), `16fb832`
- The original live betting calculator for college basketball, college football, the NFL and the NBA. You type the score, clock and lines. It has pregame lines, down-and-distance for football, a blowout slowdown in the final period, a halftime option, dark mode and save to a .txt file.
