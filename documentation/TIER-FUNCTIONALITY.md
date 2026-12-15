# Tier Functionality — Sports Algo

Inventory of user-facing functionality (desktop + mobile `m/`) for assigning
access by tier: **Bronze** (default, everyone starts here) < **Silver** <
**Gold** < **Platinum** < **Mod** (Wesley/admin).

Suggested tier = proposal only; Wesley assigns final access.

> Gating note: this is a static GitHub Pages site. Tier checks in the browser
> are a soft gate — anyone can bypass in devtools or read public JSON/data
> files directly. Do not put truly private data behind a tier. Real gating
> needs a server check before serving the data.

## Pages & navigation

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Home / Load a Game — today's games all leagues, day picker, team search, live scores/lines | `index.html`, `m/index.html` | Bronze | Core landing; keep free |
| League filter, All / Live / My Teams / Comp views, Game of the Day | Home, mobile Games/Now | Bronze (My Teams: Silver) | My Teams is personalization |
| Standings by league (NFL/NBA/NHL/MLB/CFB/CBB/F1), playoff brackets, college rankings/polls, hover team cards | Home, menu, team pages | Bronze | Public ESPN data |
| Team pages — record, splits, schedule, lines, roster/injuries, filters | `team.html`, `m/team.html` | Bronze (roster detail: Silver) | |
| Schedules search (find a team's schedule) | Menu | Bronze | |
| CFP Bracket + make-your-picks | `bracket.html` | Bronze (picks: Silver) | |
| F1 season — calendar, championship slider, drivers/constructors, sessions/results | `f1.html`, home F1 tab | Bronze | Reference only, outside betting model |
| Guides — league guides CBB/CFB/NFL/NBA/NHL | `guides/*.html` | Bronze | |
| Sports Betting Guide (odds, vig, EV, staking) | `guides/betting.html` | Bronze | Funnel/education |
| YouTube Videos page (+ add own videos) | `guides/videos.html` | Bronze (advanced section: Gold) | Advanced validation/market videos could gate |
| Settings — odds format Prob%/American/Decimal, market style Sportsbook vs Yes/No, light/dark | Menu, mobile More | Bronze | Never gate basic prefs |
| Mobile app / PWA — bottom tabs Now/Games/More, offline cache, install | `m/` | Bronze | |
| Premium badge / tier color / unlock panel | Header, profile hero, mobile | Bronze | Shows current tier; unlock upgrades |

## Lab / live model

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| The Lab — load/follow a live game (ESPN feed, score/clock/possession/run) | `lab.html`, `m/game.html` | Silver | Main product surface |
| Manual game entry — score, clock, pregame + live ML/spread/total, quick-entry line | Lab | Silver | |
| Final-score projection, win %, momentum, score map | Lab | Silver | |
| Recommended bets (edge/EV ranked, power score 0–10) | Lab | Gold | The money output |
| Rate a Line (power score for any price, YES/NO) | Lab | Gold | |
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
| Save/Load lab entry (.txt / copy-paste) | Lab | Silver | |

## Picks, model & alerts

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Live Picks — model scan of every live game, suggested lines | `picks.html`, header button | Gold | Headline paid feature |
| Paper picks auto-record/settle, CLV tracking | Live Picks, Model page | Gold | |
| Model page — frozen paper picks (NFL totals, CFB spreads), CLV, NBA totals card | `model.html` | Gold | |
| NBA pregame picks (`nba-picks.json`): opening-total correction, spread correction, tiers/staking | Model page, mobile | Platinum | Confirmed-hypothesis model |
| Alerts (NBA-only currently; other leagues paused) | Recorder/alerts | Platinum | Push-style value |
| Test Models hub | `test-models.html`, menu, mobile More | Platinum | Forward tests |
| The Straddle — outside-band total model, EV/verdict, forward-test log + export | `test-model-bet-outside.html` | Platinum | Wesley's test model |
| Future `wesley-tests/` models | Test Models hub | Platinum (Mod to add) | Registry extensible |

## Profile, bets & account

| Function | Where | Suggested tier | Gating notes |
|---|---|---|---|
| Profile page — P&L, win rate, ROI, drawdown, bankroll, running P&L chart | `profile.html` | Silver | Own data; gating own stats is friction — consider Bronze |
| Bet tracker — log bet/line, settle, open bets, beat-the-close/market stats | Lab Bets tab, profile | Silver | |
| Paper picks view on profile | Profile | Silver | |
| Load profile folder / bet file (`sports-algo-bets.json`), autosave, passkey login/logout | Menu, profile | Silver | Local file; never server-gate |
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

- **Bronze (default):** scores, schedules, standings, brackets, F1, team pages, guides, videos, settings, mobile app, where-to-bet links.
- **Silver:** Lab basics + projections, player stats, profile/bet tracker, save/load, My Teams, bracket picks.
- **Gold:** recommended bets, Rate a Line, Live Picks, Model page paper picks/CLV, staking settings, MMA fight boards, bet sync.
- **Platinum:** NBA pregame model picks, live re-evaluation, derived ML/upset, halftime projection, alerts, Test Models incl. The Straddle.
- **Mod:** code/tier admin, recorder, research/backtests, private data, docs.
