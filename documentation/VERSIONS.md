# Every version since the start

Versions are git tags `vMAJOR.MINOR` (renumbered 2026-12-12 at Wesley's request; a new major = a significant update). `git tag -l` lists them; `git show vX.Y` shows the commit. Full feature detail for each version is in `docs/CHANGELOG.md`; day-by-day commits are in [log/](log/). Dates are Pacific.

| Version | Date | Commit | What it was |
|---|---|---|---|
| v1.0 | 2026-11-28 | `16fb832` | The original live betting calculator (CBB, CFB, NFL, NBA): type score, clock and lines; pregame lines, football down and distance, blowout slowdown, halftime, dark mode, save to .txt. |
| v1.1 | 2026-12-08 | `84f61ef` | NHL added, with a Kings vs Sharks sample game. |
| v2.0 | 2026-12-09 | `f347402` | Renamed **Sports Algo**: live game feed and Load Pregame from ESPN, team colors, header menu, home page with league sidebar, YouTube Videos page. |
| v2.1 | 2026-12-09 | `a9dc9e7` | Kalshi live prices with fees, the bet tracker and bet file format, profile page, phone layout, live DraftKings lines on cards and in the lab, My Teams and Comp, bets settle when games go final. |
| v2.2 | 2026-12-10 | `8bd2bfa` | Bet ticket with contracts, bet links, autosave to the bet file in `Logs/`, model pick, player stats and props, parlays, calendar view, League Standings, Pacific time. |
| v3.0 | 2026-12-10 | `62ce558` | Game of the Day, CFP bracket page, Live Picks page, paper picks at ¼ Kelly, the Terminal paper-pick recorder with alerts (Mac notification, push, iMessage). |
| v3.1 | 2026-12-10 | `870f489` | Robinhood and Polymarket links, chart hover odds, Rate a Line ranges, P&L calendar weeks, **MMA**, stale-feed guards, Bets tab for paper picks. |
| v3.2 | 2026-12-11 | `9ed8d1b` | Lab layout (Line tab, chapters, sticky headers), 32 learning videos, recorder snapshots, team pages, page transitions, profile P&L by month. |
| v3.3 | 2026-12-12 | `636c84d` | Sortable player stats with hover cards and MLB tables, profile Open bets and running P&L, nightly 11:59 PM text, password login, NCAA logos. |
| v3.4 | 2026-12-12 | `e2a7155` | Profile becomes the `Logs/` folder split into files; MMA fight bets (method, round, distance); F1 on the home page. |
| v3.5 | 2026-12-12 | `ea7eadb` | F1 standings (drivers and constructors). |
| v3.6 | 2026-12-12 | `0436c46` | Standings rows expand into team cards on hover; F1 hover cards (Jolpica + OpenF1); fixes for stuck standings and the lab opening the wrong game. |
| v3.7 | 2026-12-12 | `c4c9928` | Game by period card, hover-open menu, CSV import, ESPN call cache (`netcache.js`), F1 tab in standings. |
| v4.0 | 2026-12-12 | `0ec362f` | **Live odds log** for the model (`LiveOdds/`), Stats at a Glance, playoff brackets, college rankings, the changelog. Roadmap (v5 to v10) written right after (`c60623c`). |
| v4.1 | 2026-12-13 | `173c42b` (+ `b5c4491`) | F1 season and driver pages (`f1.html`), folder reorganization (`docs/`, `model/backtesting/`, `messages/`, `img/`, `_archive/`). |
| v4.2 | 2026-12-13 | `0029383` | Tagged after the Dec 13 model and data day: historical data downloaders, clean NFL/CFB game tables with leakage tests, backtests v5 to v6.2, team rosters by depth chart, lab final-game projection fix, first-touchdown stat and bet. (`docs/CHANGELOG.md` still lists these under "Next"; move them under a v4.2 heading when convenient.) |
| v5.0 | 2026-12-13 | `f68c8da` | **Measure.** Cumulative release through the first Model page: historical backtests and paper tracking, closing-line value in the tracker, paper-model record/CLV on the site, plus the design-token and Now-strip groundwork that landed in parallel. Retrospective tag target defined 2026-12-14. |
| v6.0 | 2026-12-14 | `925f6e0` | **Learn.** Cumulative research release: NFL/CFB market-plus models, per-league v6.3 runs, NBA v1, robustness checks, the pre-registered v6.4 holdout, live paper tracking, and the NBA opening-line holdout. Research remains paper-only; no ROI edge is proven. Retrospective tag target defined 2026-12-14. |
| Next (toward v7.0) | 2026-12-14 onward | after `925f6e0` | Documentation handoff, phone/Mac bet sync, finished-game archive, live replay/CLV harness, final UI/accessibility/performance work, and release QA. See [log/2026-12-14.md](log/2026-12-14.md). |

## Tag and release plan (defined 2026-12-14)

| Tag | Target | State | Gate |
|---|---|---|---|
| `v5.0` | `f68c8da` | Created locally; push pending | First Measure release and Model page are present. |
| `v6.0` | `925f6e0` | Created locally; push pending | Frozen research results and paper tracking are documented; no real-money claim. |
| `v7.0` | Fri 2026-12-18 | Planned feature-complete candidate | Live replay slice and every intended Christmas feature are present; feature freeze begins. |
| `v7.1` | Sat 2026-12-19 | Planned hardening build | Full automated suite and desktop/phone QA complete; only verified release fixes. |
| `v7.2` | Sun 2026-12-20 | Final deadline | All code, fixes, tests, documentation and pushes complete; Christmas configuration and recorder checklist ready. No development is planned after Sunday. |

After `v7.2`, the roadmap continues with `v8.0` Idea Lab, `v9.0` Hypothesis Lab, `v10.0` Total Model, `v11.0` Go Anywhere (phone/cloud), and `v12.0` Scale. The phone app started early; the numbering reflects the required idea-triage, hypothesis and combined-model evidence gates.
