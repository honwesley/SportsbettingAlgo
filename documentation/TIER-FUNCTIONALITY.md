# Tier Functionality — Sports Algo

Inventory of user-facing functionality (desktop + mobile `m/`) for assigning
access by tier: **Bronze** (default, everyone starts here, no passkey/profile file required) < **Silver** <
**Gold** < **Platinum** < **Mod** (Wesley/admin).

Wesley tier spec (2026-12-15):
- **Bronze = any random user. Fully public information only** — games/scores,
  standings, basic F1 next race, settings. No brackets, team schedules,
  roster, schedule page, or guides.
- **Silver = Bronze +** league guides (CBB/CFB/NFL/NBA/NHL; NOT Sports
  Betting Guide, NOT YouTube Videos — those are Gold), live Lab access
  (NO recommended bets), bracket viewing, team schedules, roster list,
  everything on the schedule/team page, F1 season results/standings/
  calendar archive/driver seasons.
- **Gold = Silver +** Live Picks (test live pick), Rate a Line, your own
  picks, create your own brackets (Make your picks). NOT player props
  rating (Platinum). Recommended bets, Sports Betting Guide and YouTube
  Videos also Gold. Parlays (builder, recommended
  parlays, Add-to-parlay) Platinum; Every Listed Bet Priced table, Line
  Checks, and Original vs Live vs Model sections Gold.
- **Platinum = all access except model testing.** Main distinction: own
  bets can be logged (profile/bet tracker/log buttons Platinum; lower
  tiers cannot log). Player props rating Platinum.
- **Mod = everything**, including Test Models / The Straddle (model
  testing is Wesley/mod only).
Page-level gates enforce this even on direct URL (premium.js PAGE_TIERS).
Spreadsheet abandoned — Wesley dictates tiers in chat.

> Gating note: this is a static GitHub Pages site. Tier checks in the browser
> are a soft gate — anyone can bypass in devtools or read public JSON/data
> files directly. Do not put truly private data behind a tier. Real gating
> needs a server check before serving the data.

## Pages & navigation

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Home / Load a Game — today's games all leagues, day picker, team search, live scores/lines | `index.html`, `m/index.html` | Bronze | Core landing; keep free |
| League filter, All / Live / My Teams / Comp views, Game of the Day | Home, mobile Games/Now | Bronze (My Teams: Silver) | My Teams is personalization |
| Standings by league (NFL/NBA/NHL/MLB/CFB/CBB), college rankings/polls, hover team cards | Home, menu | Bronze | Public ESPN data; brackets and F1 championship standings are Silver |
| Team pages / schedule page — record, splits, schedule, lines, roster list/injuries, filters | `team.html`, `m/team.html` | Silver | Bronze does not get team schedules/roster |
| Schedules search (find a team's schedule) | Menu | Silver | |
| CFP Bracket viewing | `bracket.html` | Silver | Create own bracket / Make your picks: Gold |
| F1 season — calendar/results, championship slider/standings, drivers/constructors, driver season archive | `f1.html` `#champ`/`#cal`/driver, season picker | Silver | Basic next-race hero Bronze; reference only, outside betting model |
| Guides — league guides CBB/CFB/NFL/NBA/NHL | `guides/*.html` | Silver | |
| Sports Betting Guide (odds, vig, EV, staking) | `guides/betting.html` | Gold | Not Silver |
| YouTube Videos page (+ add own videos) | `guides/videos.html` | Gold | Not Silver |
| Settings — odds format Prob%/American/Decimal, market style Sportsbook vs Yes/No, light/dark | Menu, mobile More | Bronze | Never gate basic prefs |
| Mobile app / PWA — bottom tabs Now/Games/More, offline cache, install | `m/` | Bronze | |
| Premium badge / tier color / unlock panel | Header, profile hero, mobile | Bronze | Shows current tier; unlock upgrades |

## Lab / live model

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| The Lab — load/follow a live game (ESPN feed, score/clock/possession/run) | `lab.html`, `m/game.html` | Silver | Main product surface |
| Manual game entry — score, clock, pregame + live ML/spread/total, quick-entry line | Lab | Silver | |
| Final-score projection, win %, momentum, score map | Lab | Silver | |
| Recommended bets (edge/EV ranked, power score 0–10) | Lab `#slip` | Gold | Silver Lab access excludes this |
| Rate a Line (power score for any price, YES/NO) | Lab `#rateCard` | Gold | |
| Your own picks (log other bets) | Lab `#otCardP` | Gold | Player props rating inside it: Platinum, not Gold |
| Bets table — every market priced vs model, edge, fee, Over-max-price tags | Lab | Gold | |
| Model & Staking settings — min edge, max price (80%), fee, Kelly fraction, momentum | Menu/lab | Gold | Quarter-Kelly default |
| Live Lines auto-fill (DraftKings via ESPN, 15s) + line-move / beat-the-close | Lab | Gold | |
| Live-price re-evaluation — input current price, true% vs live, drawbacks, TAKE/PASS (90/10 win-first) | Lab, Model page, mobile game | Platinum | Newest edge feature |
| Derived moneyline from spread, predicted winner, upset watch/stats | Model page, mobile game | Platinum | |
| Halftime projection — 2H total/win% by margin bucket | Model (not yet UI-wired) | Platinum | Gate when wired |
| Player stats by period, period score/lines check, scoring plays | Lab | Silver | |
| MMA fight bets — method of victory, round betting boards | Lab (MMA) | Gold | |
| MLB live model (runners/outs), NHL power-play model, football possession value | Lab | Silver–Gold | League models |
| Where to bet links (Robinhood / Polymarket US / Kalshi) | Lab | Bronze | Outbound links only |
| Parlays — builder, recommended parlays, Add-to-parlay legs/cards | Lab `#plCard`, desktop+mobile dynamic | Platinum | Logging a parlay: Platinum (bet logging) |
| Every Listed Bet, Priced table | Lab `#tblSec` | Gold | |
| Line Checks | Lab `#checksSec` | Gold | |
| Original vs Live vs Model | Lab `#ladSec` | Gold | |
| Save and Load lab entry (.txt / copy-paste) | Lab `#ioSec` | Platinum | |
| Quick Entry (whole game state on one line) | Lab `#qSec` | Platinum | |

## Picks, model & alerts

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Live Picks — model scan of every live game, suggested lines | `picks.html`, header button | Gold | Headline paid feature |
| Paper picks auto-record/settle, CLV tracking | Live Picks, Model page | Gold | |
| Model page — frozen paper picks (NFL totals, CFB spreads), CLV, NBA totals card | `model.html` | Gold | |
| NBA pregame picks (`nba-picks.json`): opening-total correction, spread correction, tiers/staking | Model page, mobile | Platinum | Confirmed-hypothesis model |
| Alerts (NBA-only currently; other leagues paused) | Recorder/alerts | Platinum | Push-style value |
| Test Models hub | `test-models.html`, menu, mobile More | Mod | Model testing Wesley only |
| The Straddle — outside-band total model, EV/verdict, forward-test log + export | `test-model-bet-outside.html` | Mod | Wesley's test model |
| Future `wesley-tests/` models | Test Models hub | Mod | Registry extensible |

## Profile, bets & account

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Profile page — P&L, win rate, ROI, drawdown, bankroll, running P&L chart | `profile.html` | Platinum | Bet logging distinction |
| Bet tracker — log bet/line, settle, open bets, beat-the-close/market stats | Lab Bets tab, profile | Platinum | Lower tiers cannot log bets |
| Paper picks view on profile | Profile | Silver | |
| Load profile folder / bet file (`sports-algo-bets.json`), autosave, passkey login/logout | Menu, profile | Bronze to open; loading grants Silver | No file required for site access (Bronze); uploading/loading a profile JSON automatically grants at least Silver, higher tier in file/code wins (Wesley=Mod) |
| Bet sync via gist (phone ↔ desktop) | Tools/profile | Gold | Convenience |
| Premium auto-unlock from bet-file hash | Profile/premium.js | Mod (Wesley) | Hash in local file matches tier list |
| Tier unlock by 16-char code (hash-checked) | Premium panel | Bronze+ | Code determines tier |

## Mod / admin only

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Premium code generation (`tools/premium-code.js`), tier assignment | Local tools | Mod | Never expose in UI |
| Recorder — live/pregame odds archive, snapshots, NBA-only paper bets/alerts | `tools/record-picks.js` (Mac) | Mod | Local-only data |
| Hypothesis registry/backtests, NN aspects, intra-game research, describe-model | `model/`, `tools/` | Mod | Research, not user-facing |
| Data archives (LiveOdds/PregameOdds/Logs), sync tokens, account files | Local folders | Mod | Private; never publish |
| Documentation, decisions, reports | `documentation/` | Mod | Internal |

## Suggested tier summary

- **Bronze (default, no passkey required):** games/scores, standings, basic F1 next race, settings, mobile app, where-to-bet links. No brackets/schedules/roster/guides/F1 season archive.
- **Silver (auto-granted on profile JSON upload/load):** Bronze + league guides, live Lab (no recommended bets), bracket viewing, team schedules/roster/schedule page, F1 season results/standings/calendar/driver archive, Lab projections, player stats, My Teams.
- **Gold:** Silver + Live Picks, Rate a Line, own picks, create own brackets, recommended bets, Sports Betting Guide, YouTube Videos, Model page paper picks/CLV, staking settings, MMA fight boards, bet sync, Every Listed Bet Priced, Line Checks, Original vs Live vs Model. Not player props rating.
- **Platinum:** all access except model testing; own bet logging/profile tracker, player props rating, NBA pregame model picks, live re-evaluation, derived ML/upset, halftime projection, alerts, Save and Load, Quick Entry, parlays.
- **Mod:** everything incl. Test Models/The Straddle, code/tier admin, recorder, research/backtests, private data, docs.
