# Roadmap

Where Sports Algo should end up, and how to get there from v4. The first half is the **north star**: what the ideal site and model look like when they're done. The second half turns that into staged releases, ordered so each version stands on the last. You can't tune a model before you can measure it, and you shouldn't build a phone site or accounts until the desktop site has settled. Items move to [CHANGELOG.md](DOCUMENTATION.md#changelog) when they ship. Nothing here is fixed.

The detailed model plans live in [model/backtesting/](../model/backtesting/): the replay and backtesting plan, the per-sport model specs, the Idea Lab and the hypothesis/total-model protocol. Notes between the AI assistants go in [documentation/messages/](messages/).

---

## Where it stands (v4.0)

**What's strong**
- Live feeds for seven leagues and F1.
- A model for every sport:
  - a normal margin/total model with time-scaled spreads for basketball and football (football works drive by drive)
  - Poisson goals with power plays and the pulled goalie for hockey
  - a base-out Markov chain for baseball
  - a round-by-round finish model for MMA
- Live DraftKings and Kalshi prices.
- Live Picks with stale-feed guards, a paper-pick recorder with alerts, and a real bet tracker.
- New in v4: a log of every live line move.

**What's lacking (honestly)**
- **The model is mostly market-anchored.** It starts from the pregame line and leans toward the live line. Its "edge" is mostly where its time-and-score math disagrees with the book. That's a reasonable start, but nothing yet says whether those disagreements win. There's no backtest, no calibration check, no closing line value, and the spreads and weights were set by hand.
- **No team or player strength of its own.** No ratings, lineups, injuries, rest, travel or weather. Everything a book already prices, the model only sees through the line.
- **The UI grew feature by feature.** It's rich but dense:
  - the lab is a long page of cards
  - styles live in one 200 KB CSS file with many one-off rules
  - there's no shared set of components, spacing, type sizes or chart style
  - it's desktop-first with a phone layout bolted on
- **Data lives in files on one Mac.** The recorder stops when the Mac sleeps, and there's no history beyond what the recorder saw.

---

## North star: the model

The ideal model is a **calibrated, tested, live win-probability engine** for each sport. It prices every market (side, total, team total, period lines, props) from one simulation of the rest of the game, and it knows how much to trust itself.

### 1. Measure everything first
- **A backtest harness is the core.** Every model change is replayed over every logged game minute and scored before it ships. Scores to track:
  - **Calibration**: reliability curves; when it says 60%, it should happen 60% of the time.
  - **Brier score / log loss** against the market's own probability (de-vigged), so you see whether you beat the book, not just whether you're right.
  - **Closing line value (CLV)**: did the market move toward your side after you bet? This is the most reliable sign of real edge long before results converge. A few hundred bets of results is noise; CLV shows up much sooner.
  - **ROI by edge bucket, sport, period, game state and price.**
- **Results are noisy, so test with enough games and the right statistics.** Use bootstrap confidence intervals, and treat any "edge" under a few hundred bets as unproven.
- **Model versions with a scorecard each**, so a change can be rolled back.

### 2. The market as a prior, not the answer
- **Pregame market as the best prior.** De-vig the closing pregame spread, total and moneyline into team strength and expected pace. Books' closing lines are very hard to beat, so start there.
- **Live line as evidence.** Treat the live line as a noisy measurement and blend it with the model by how reliable each has been at that game state, learned from the log. That replaces the hand-set momentum weight.
- **Where an edge can come from**: the book being slow after a run, after a key injury mid-game, after foul trouble, at end-of-period quirks, or in markets the book prices loosely (team totals, period lines, small-conference college games).

### 3. Sport-by-sport simulation (the ideal engines)
- **Basketball (NBA, college)**: a possession-level simulation.
  - Inputs: pace and points per possession per team (offense and defense), adjusted for who's on the floor; foul trouble and bonus state; timeouts.
  - End-game logic: intentional fouling, the two-for-one, three-point-heavy comebacks, garbage time when starters sit.
  - College differences: 20-minute halves, the bonus, 30-second shot clock and far bigger talent gaps.
- **Football (NFL, college)**: a drive- and play-level simulation using field position, down and distance, timeouts and the clock.
  - Decisions: fourth-down choices that teams actually make (more aggressive now than a few years ago), two-point tries, kneel-downs, end-of-half drives.
  - Built on an expected-points and win-probability model fit on play-by-play (the approach behind nflfastR's public models).
- **Hockey**: shot and goal rates by strength state (5v5, power play, penalty kill, empty net).
  - Goalie quality, score effects (trailing teams press), and pull timing.
- **Baseball**: a plate-appearance Markov chain, as now, but with the actual batter versus pitcher.
  - Batter and pitcher event rates, pitch count and times through the order, bullpen quality, park and weather (wind, temperature).
- **MMA**: per-fighter striking and grappling rates, finish rates by method, and round-by-round damage.
  - Fit on past fights rather than a fixed 62/38 KO/submission split.

### 4. Ratings that learn
- **Bayesian team ratings** updated after every game (Elo or Glicko as a start, then a state-space model). They carry uncertainty, so early-season numbers are humble.
- **Player ratings** (plus/minus style for basketball and hockey, expected points added for football, batter and pitcher rates for baseball). These let the model react to who is actually playing.
- **Context**: injuries and who's out, rest days and back-to-backs, travel and time zones, altitude, weather for outdoor games, referee and umpire tendencies.

### 5. Fit on your own data, then ensemble
- A **live win-probability model fit directly** on the snapshots and live odds log: gradient-boosted trees or logistic models on game state, plus the pregame line, plus the live line. It works alongside the simulation engines.
- **Ensemble** the simulation, the fitted model and the market, with weights learned per sport and game state, then a **calibration layer** (isotonic or Platt) on top.
- Ship only what beats the previous version in the backtest *and* on CLV.

### 6. Betting decisions, not just probabilities
- **Bet sizing** by fractional Kelly with the model's uncertainty built in: shrink stakes when the model is unsure or the sample is thin.
- **Portfolio view**: correlated bets on the same game (side plus total, live plus pregame) are sized together, not as independent bets.
- **Risk rules**: daily and weekly loss limits, maximum exposure per game, and a drawdown circuit breaker.
- **Price awareness**: the best available price across books, fees on exchanges like Kalshi, and how much a bet moves the price.

### Honest limits
- **Free data is the ceiling.** ESPN's public feeds give scores, play-by-play, box scores, injuries (partly) and DraftKings lines.
  - Player tracking, lineups by possession, historical odds across many books and fast odds updates mostly cost money (paid odds APIs, Sportradar-type feeds).
  - The log you started in v4 is the cheapest way to build your own odds history: every day it runs is data you can't get back later.
- **Live betting is a speed game.** Books have faster data than ESPN's scoreboard. A slower feed means some "edges" are just stale scores. The stale-feed guards help, and CLV will show which edges are real.
- **Books limit winning accounts.** Prediction markets (Kalshi, Polymarket) are friendlier to winners, but their liquidity is thinner.
- **Sample sizes are small for one person.** It takes a season or more of tracked bets to know your edge. CLV gets you there faster.

---

## North star: the website

The ideal site feels like **one calm, fast instrument panel**. It answers "what should I bet right now and why" in a glance, and it lets you drill all the way down when you want to.

### 1. A design system
- **Design tokens**: one set of colors (with light and dark from the start), a type scale, a spacing scale, radii, shadows and motion timings. These replace hundreds of one-off values.
- **Components** built once and used everywhere:
  - game card, team chip, price pill, edge badge, sparkline, stat tile, table, tabs, segmented switch, drawer, toast and empty state
  - each with hover, focus, loading and error states
- **One chart style**: consistent axes, colors for home/away, model/market and win/loss, and tooltips.
- **CSS split by component**, so the one big file goes away. Still plain CSS with no build step, or a tiny optional build if it earns its keep.

### 2. Information hierarchy
- **Home becomes a "Now" dashboard**:
  - live games with the model's best edges at the top
  - your open bets and how they're doing
  - today's slate below
  - standings and guides moved off the home page into their own pages
- **Every number has a "why"**: hovering an edge shows the model's probability, the market's, the price, and what moved it (score run, clock, injury).
- **Progressive disclosure**: simple by default, with details one click away instead of every card always open.

### 3. The lab, redesigned
- **A three-zone layout**:
  - left: the game (score, clock, win-probability chart with line movement, play-by-play)
  - center: markets (every line with model vs market, edge, confidence and a one-click "log bet")
  - right: context (injuries, foul trouble, players on the floor, period scores)
- **A win-probability chart** with the model's line, the market's de-vigged line and your bets marked on it, scrubbable through the game.
- **What-if controls**: "if they score next", "if the star fouls out", "if the pace slows", recomputed instantly.
- **Keyboard shortcuts** for next game, refresh, log bet and switching markets.

### 4. Dashboards
- **Bets**: bankroll chart, CLV per bet, ROI by sport, market, edge and month, streaks, and a calibration plot of *your* bets.
- **Model**: the backtest scorecards, calibration curves and CLV trend, compared version by version.
- **Market**: line movement explorer across your logged games: how fast books react to runs, where they lag.

### 5. Phone
- **A separate, installable phone app** (a PWA) designed for one hand:
  - Now (live edges)
  - My bets
  - Quick log
  - one-game view
- **Push notifications** for picks, big line moves and bet results.

### 6. Accessibility and motion
- Color is never the only signal: win/loss also uses icons or text, and yellow passes contrast checks on both themes.
- Full keyboard use, screen reader labels on charts (a table fallback for each), and reduced-motion respected everywhere.
- **Motion with a purpose**: numbers tick when they change, cards grow from where you clicked, and a page change shows where you came from. No decorative motion that slows reading.

### 7. Performance
- **First paint under a second**: show cached data instantly, then refresh. Load only the page's own scripts, lazy-load charts, and keep animations cheap (transforms and opacity only).
- **Smarter polling**: fast only for live games you're watching, slow for the rest, and paused when the tab is hidden.

---

## North star: data and infrastructure

- **One event log**: every game state, line move and model output, timestamped, append-only and compressed. v4's LiveOdds and snapshots are the start.
- **A small database** (SQLite locally, or a hosted Postgres or serverless store once there's a backend) for:
  - games, teams, players
  - odds history
  - bets
  - model versions and their scorecards
- **A cloud recorder** that runs on a schedule (a small always-on server or serverless jobs), so logging doesn't depend on the Mac being awake.
- **Backups and export**: everything exportable to CSV/JSON, and nightly backups.
- **Tests on every change**: unit tests for models, snapshot tests for UI components, and backtest regression tests so a model change can't quietly get worse.

## North star: accounts and sharing

- **Real accounts** with proper authentication (an auth provider, not the scrambled file password). Your bets sync between desktop and phone.
- **Friends**: separate bankrolls, an optional shared paper-pick leaderboard, and shareable bet slips.
- **Privacy by default**: your bets are private unless you share them.

## North star: risk and bankroll

- Bankroll as a first-class thing: deposits and withdrawals per book, unit size, and Kelly fraction.
- **Exposure** per game, sport and day, shown live in the header when bets are open.
- **Guardrails**:
  - loss limits that lock logging for the day
  - a cool-down after a bad run
  - a "would you take this bet tomorrow?" check on stakes far above your unit
- **Tax-ready export**: wins and losses by year and book.

---

## The plan: v5 onward

### Release tags through Christmas (defined 2026-12-14)
- `v5.0` points to `f68c8da`, the first Measure/Model-page checkpoint. It is a retrospective milestone tag.
- `v6.0` points to `925f6e0`, the frozen research and paper-tracking checkpoint. It is a retrospective milestone tag and makes no real-money claim.
- `v7.0` is the Friday 2026-12-18 feature-complete candidate. The replay slice and all intended Christmas features must be present; nothing new enters afterward.
- `v7.1` is the Saturday 2026-12-19 hardening build after automated tests and desktop/phone QA. Only verified release fixes are allowed.
- `v7.2` is the Sunday 2026-12-20 final release and Christmas lock. All code, tests, fixes, documentation and pushes are finished by this gate. The 12/23–12/24 calendar items are operational verification only, not development or release work.

After Christmas the roadmap is `v8.0` Idea Lab, `v9.0` Hypothesis Lab, `v10.0` Total Model, `v11.0` Go Anywhere and `v12.0` Scale.

**The pipeline (D-024, Wesley 2026-12-14): Idea → Hypothesis → Backtest → Total Model.**
Ideas become falsifiable hypotheses first. Backtesting comes *after* the hypothesis and exists to
**verify or rebuke** it — a backtest with no registered hypothesis is exploration, not evidence, and
its result cannot enter the Total Model. The Total Model is assembled only from hypotheses the
backtests confirmed, because that is how we know what belongs in it.


### v5: Measure (data and backtesting)
*Know how good the current model really is before changing it.*
> **Status (Dec 14, 2026):** 15 seasons of free historical data are downloaded (NFL, college football, NBA, college basketball, NHL, MLB, ESPN lines). NFL, college football and NBA game tables are built. The current model has been backtested against closing lines: it matches the market, with no proven edge. Pregame CLV and the first Model page are live. The recorder now archives every finished ESPN feed in `Logs/archive/` for future replay tests. Still to do: the other leagues' normalized tables, a normalized events table, the live replay runner and LiveOdds CLV join.
- **Game archive**: save each finished game's ESPN feed (play-by-play, period scores, closing pregame lines) next to the live odds log.
- **Backtest runner** (`tools/backtest.js`): replay archived games through the current model against the logged live lines.
- **Scorecards**: calibration, Brier / log loss against the de-vigged market, CLV, and ROI by edge bucket, sport, period and price, with confidence intervals.
- **Model page** on the site that reads `LiveOdds/` and snapshots through the folder picker:
  - charts of calibration, CLV and ROI
  - line movement for any logged game
- **CLV on every bet** in the tracker: the price you got versus the closing price.
- **Recorder health line**: games logged, gaps, lines per game. Plus LiveOdds export to CSV.
- **Design tokens** (colors, type, spacing, motion), introduced quietly so later UI work has a base.

### v6: Learn (ratings and a better model)
*Fit the model to what v5 measured, and keep only what the backtest says helps.*
> **Status (Dec 14, 2026):** Elo ratings plus a fitted model that ignores the line did worse than the market, with no signal (`model/backtesting/results/v6-elo-model.md`). v6.1 kept the market line as the base and learned a correction from efficiency (EPA), rest, QB changes, injuries and talent. It matched the market overall, with two leads: NFL totals and college spreads. v6.2, a pre-registered test at opening lines, confirmed NFL totals (barely: mean CLV +0.8 points, 53 bets) and left college spreads not proven. Live paper tracking of both runs from Dec 14. A full season of positive CLV in the paper log is the bar before any real-money use.
- **Fitted spreads (SDs)** per sport, period and margin; pace and scoring rate by period for totals.
- **Market prior done right**: de-vig closing lines into strength and pace, and blend the live line by its measured reliability (in place of the hand-set momentum weight).
- **Team ratings** (Elo or Glicko with uncertainty) for every league, updated nightly by the recorder.
- **End-of-game effects**: fouling, timeouts, kneel-downs, pulled goalies, bullpens.
- **Context inputs from ESPN**: injuries and who's out, starting pitchers and goalies, rest days, weather.
- **MMA fit** on past fights.
- **Calibration layer** per sport. **Model versioning**: a parameters file with a version number, and a backtest scorecard for each version in the changelog.
- Re-tune the stale-feed guards, the edge cap and the max price from the CLV data.

### v7: See (the UI rebuild)
*The site as one calm instrument panel.*
- **Component library** on the v5 tokens; the CSS is split by component; light and dark mode are both first-class.
- **Home as "Now"**: best live edges, your open bets, today's slate. Standings, guides and videos move to their own pages.
- **The lab in three zones** (game, markets, context) with a win-probability chart (model vs market, your bets marked), line movement and what-if controls.
- **Line movement sparklines** on game cards, and a **best-edges strip**.
- **Dashboards**: bankroll, CLV and calibration of your bets, plus the model scorecards from v5 and v6.
- **Accessibility pass** (contrast, keyboard, chart tables, reduced motion) and **performance pass** (cache-first paint, lazy charts, smarter polling).

### v8: Idea Lab
*Capture, deduplicate and check ideas before spending confirmation data on them.*
- Give every raw idea a permanent ID and record its source, mechanism and intended sport/market.
- Check free-data availability, timestamps, leakage risk and whether the idea is distinct from earlier work.
- Prototype only on discovery data and record all material variants.
- End each review as **Promote**, **Park**, **Merge**, **Reject** or **Needs data**. Only Promote creates a formal hypothesis; an attractive discovery result is not evidence.
- Begin with the team-strength, availability, matchup, market-behavior, live-state, regime and decision-policy ideas in `model/backtesting/IDEA_LAB.md`.

### v9: Hypothesis Lab
*State each hypothesis so it can fail, then backtest it to verify or rebuke it — before it can affect the combined model. Backtesting lives here, after the hypothesis (D-024), not before it.*
- Maintain a permanent hypothesis registry with one falsifiable claim, mechanism, direction, population, primary endpoint, minimum useful effect, multiplicity family, fixed sample/stopping rule and untouched confirmation set per hypothesis.
- Separate discovery data from confirmation data. Exploration can generate a hypothesis but cannot confirm it.
- Test related hypotheses as one family with Holm correction; cluster uncertainty by game/week rather than treating snapshots as independent.
- Give every hypothesis one verdict: **Confirmed**, **Rejected** or **Inconclusive**. Only Confirmed hypotheses enter the candidate library; Inconclusive ones wait for more forward data.
- Candidate families include team/player ratings, rest/travel, injuries/lineups, weather, pace/efficiency, game-state effects, market-reaction lag, and the sport engines below:
  - basketball possession simulation with lineups, foul trouble and end-game strategy
  - football drive/play simulation with expected points, fourth downs and clock management
  - hockey strength-state/goalie/score-effect and pull-timing model
  - baseball batter-pitcher, bullpen, park and weather model
  - MMA fighter-specific striking, grappling and finish model
- Full protocol and registry fields: `model/backtesting/HYPOTHESIS_TESTING_PLAN.md`.

### v10: Total Model
*Compile only the hypotheses the backtests confirmed into one calibrated model, then test that locked model on a different untouched holdout. The Sunday 2026-12-20 Total Lab kickoff is inventory only: which hypotheses we need and what would verify/rebuke each — the model's contents are decided by v9 verdicts, not designed in advance.*
- Freeze the eligible component list before assembly. Confirmation makes a hypothesis eligible, not automatically useful when correlated signals are combined.
- Fit each sport/market jointly on total-model build data with the market as its prior; measure every component's incremental contribution and shrink redundant signals.
- Learn only registered interactions, ensemble weights and calibration in the build zone.
- Freeze the complete architecture, feature schema, parameters, calibration and policy hashes before opening the total-model final holdout.
- Compare once against the previous champion and no-vig market on Brier score, log loss, calibration and segment stability. Keep hit-rate policy and betting-edge/ROI claims separate.
- A final-holdout failure sends the model back to research. A post-holdout change is a new version and requires new forward data.
- Only a passing locked model goes to live paper tracking; real-money use still requires sustained forward evidence.

### v11: Go anywhere (phone and the cloud)
*Take the site off one Mac.*
- **The phone app** (installable PWA): Now, My bets, Quick log, one-game view, with push notifications.
- **Cloud recorder and database**: logging runs on a schedule even when the Mac is off; Logs data moves into the database, with export kept.
- **Real accounts and sync** between desktop and phone, replacing the file-based password.

### v12: Scale (more markets, friends, risk)
*Grow what the model can price and who can use it.*
- **New leagues** where feeds and odds exist: soccer (EPL, MLS, Champions League), WNBA, tennis; **F1 betting** if a free odds source appears.
- **Correlated parlays and same-game parlays** priced from the simulations.
- **More books**: best price across books (needs a paid or freemium odds API; the free route is limited).
- **Friends**: separate accounts, a shared paper-pick leaderboard and shareable slips.
- **Full risk tools**: exposure in the header, loss limits, cool-downs and tax export.
- **Automated paper trading** that runs the full loop and reports weekly. Any real-money step stays manual with a confirmation.

---

## Potential changes and ideas (backlog)
Smaller or speculative things to slot in anywhere.

**Model and data**
- A "why did the model change" log per game: each big swing explained (score run, clock, line move).
- Referee and umpire tendencies (foul rates, strike zone) where public data exists.
- Track how fast each book reacts to scoring runs, to find the slowest markets.
- Kalshi order book depth, to size bets without moving the price.
- Opening-to-closing line movement for pregame bets, for pregame CLV.
- Simulated "what would v6 have bet" replays on old seasons once the archive is big enough.

**Site**
- Playoff brackets beyond three seasons back; past College Football Playoff years on the bracket page.
- Head-to-head on team pages: recent meetings, against-the-spread and over/under records.
- ATS and over/under records in League Standings.
- Saved lab setups (model and staking presets).
- A weekly recap text or email: P&L, best and worst bets, calibration.
- A component gallery page that renders every card with sample data, to catch layout breaks before pushing.
- Command palette (⌘K) to jump to any game, team or page.
- A print and share view for a day's picks.

**Infrastructure**
- Move ESPN calls behind one small proxy with caching, to stay under rate limits as polling grows.
- Error reporting: a log of failed ESPN calls and page errors, shown in a hidden debug panel.
- Recorder watchdog that texts you if logging stops during live games.
