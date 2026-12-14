# Active tasks and ownership

_Last updated: 2026-12-14 (Pacific). ChatGPT maintains this coordination ledger. Technical truth remains in the code, tests and linked result files._

## In progress

| Task | Owner | Objective | Status | Definition of done | Next step |
|---|---|---|---|---|---|
| Power score v7: NFL and NBA backtest (release plan #82) | Claude 1 | Same calibration/tier report as `results/power-v7.md` for NFL (v6.3 ridge) and NBA (v1 ridge) | Not started; due 12/15 | NFL and NBA sections in `results/power-v7.md`, walk-forward only, tests pass, `documentation/MODELS.md` updated | Add NFL and NBA prediction loaders to `model/backtesting/power-v7.js` |
| NFL live win % in lab and phone, feeding the power score (#83) | Claude 1 | Show the drive simulator's win % on NFL games in `lab.html` and `m/game.html` and pass it to `power()` with live prices | Not started; due 12/16. Core model accepted by Claude 1 (see verdict below) | Lab/phone win % matches `tools/live-wp-nfl.js` for the same game state; tests pass | Measure the size of the possession table the simulator needs in the browser (nflverse data is Mac-only) and pick precomputed table vs. port |
| Live replay and CLV harness (v7.0 gate) | Claude 2 (claimed 2026-12-14 in its own thread; assigned by Claude 1) | Replay archived game states against timestamped `LiveOdds/` quotes | In progress; due 12/18. Contract confirmed against `tools/game-archive.js` and `tools/live-odds.js`. `Logs/archive/` still empty, so built and tested on a real NBA game (401910103) packaged as a fixture | Contract: input = `Logs/archive/<league>/<date>/<id>.json.gz` + `LiveOdds/YYYY-MM-DD.jsonl(.gz)`; output = one row per update (game, time, state, model probability, quote, quote time) plus a scorecard (Brier, calibration, CLV); a quote is used only if its timestamp is at or before the state time; at least one finished game replays end to end in a test | Implement `tools/replay.js` + `test/replay.test.js` |
| v7 release train | Claude 1 | Finish every Christmas-release feature, integration, test, fix and document by Sunday | In progress; hard deadline 2026-12-20 | `v7.0` feature-complete 12/18, `v7.1` hardened 12/19, final `v7.2` done and pushed 12/20; no planned development remains | Complete the live replay/CLV slice and declare the Friday feature-complete candidate |
| Product QA | Wesley | Verify the real desktop/phone experience before the final Sunday release | Not started; due 2026-12-19 | Test run recorded; every blocking issue fixed before Sunday's final tag | Run the Saturday checklist after Claude 1 declares `v7.0` feature-complete |
| Release-plan and documentation coordination | ChatGPT | Keep tasks, dates, owners, calendar and records consistent | In progress | `TASKS.md`, roadmap, version plan, current state, daily log and Apple Calendar agree | Reconcile this ledger after the active Claude technical thread finishes |

## Planned / waiting

| Task | Owner | Objective | Status | Definition of done | Next step |
|---|---|---|---|---|---|
| MLB totals lines fix (#84) | Claude 2, after the replay harness | Fix the misaligned SBR MLB totals join so MLB totals can be tested | Not started; due no later than 12/20 | Hand-checked sample of 20 games matches; MLB rows rerun, or the broken market is explicitly disabled before final release | Hand-check rows in `model/features/sbr-v63.js` output |
| Phone profile charts | Claude 1 | Last missing phone feature: running P&L chart on the Bets tab, kept small | Not started; before test run 1 (12/19) | Chart works at phone width; offline cache still works | Add to `js/phone/views.js` |
| Default max price (70%) under win-first | Wesley | Decide whether the 70% cap (blocks favorites above −233) stays | Waiting on decision | Decision recorded in `DECISIONS.md` | Claude 1 recommends deciding after the NFL/NBA power backtest |
| v6.4 stage 2 and NBA totals paper tests | Automatic daily (`tools/paper-daily.js`); review Claude 1 | Live confirmation of CFB spreads/NFL totals; paper tracking of the NBA totals opening-line lead | In progress; no end date (D-009) | Each market reaches its pre-registered N or fails at N/2 | Weekly review; nobody retunes these models while they run |
| v7.1 hardening build | Claude 1 | Ship only verified release fixes after the Saturday test run | Planned for 2026-12-19 | Tests pass, documentation is current and every blocking QA issue is closed | Begin immediately after Friday's `v7.0` feature freeze |
| v7.2 final Christmas release | Wesley | Confirm the complete release and push the final Sunday tag | Planned for 2026-12-20 | Every release gate is recorded and no planned development remains | Review `v7.1`, make the final call, tag and push Sunday |
| Full report of the algorithm and site functionality | Muse (report author/auditor; replaced Grok 2026-12-14, D-016) | One complete, cited report of every part of the site (desktop and phone, page by page), every version (past and planned), future functionality from the roadmap, every model, the power score, data pipeline, results with limits, tools/recorder/paper tracking and known issues | Done 2026-12-14; report saved, log entry and handoff added, flagged issues listed for Claude 1 and ChatGPT (report §11/§12). No code changed | `documentation/reports/YYYY-MM-DD-muse-full-report.md` saved by Muse in the folder, log entry and handoff added, flagged issues listed for Claude 1 and ChatGPT | ChatGPT reviews/reconciles records; Claude 1 rules on technical flags; Wesley commits/pushes |
| v8.0 Idea Lab | ChatGPT with Wesley | Triage raw model ideas before confirmation data is spent | Planned kickoff 2026-12-27 | Ideas have stable IDs and Promote/Park/Merge/Reject/Needs-data dispositions | Create `model/backtesting/ideas/registry.json` from Wesley's first batch |
| v9.0 Hypothesis Lab | Claude 1 | Confirm promoted ideas under frozen, multiplicity-aware tests | Waiting on v8 | Every hypothesis has a registered spec, untouched confirmation set and verdict | Start only with ideas marked Promote |
| v10.0 Total Model | Claude 1 | Assemble confirmed components and test one locked model on a separate holdout | Waiting on v9 | Locked model passes its final-holdout gate before live paper tracking | Freeze the eligible component list after hypothesis verdicts |

## Recently completed

| Task | Owner | Result |
|---|---|---|
| Idea → hypothesis → total-model planning | ChatGPT | Added `model/backtesting/IDEA_LAB.md`, `HYPOTHESIS_TESTING_PLAN.md`, roadmap/version updates and Apple Calendar milestones; repository changes shipped in `289935f` |
| Power score v7 and NFL live win model, core | Claude 1 | Committed in `289935f`; accepted by Claude 1 (verdict below) |
| Collaboration protocol onboarding | ChatGPT | Added the supplied collaboration documents in `289935f`; established task, decision and handoff records in the following documentation batch |

## Record map

- Timeline and release gates: `docs/ROADMAP.md`, `documentation/VERSIONS.md`
- Current implementation state: `documentation/CURRENT_STATE.md`
- Model results (the existing `RESULTS.md` equivalent): `documentation/MODELS.md` and `model/backtesting/results/`
- Daily work history: `documentation/log/YYYY-MM-DD.md`
- Detailed technical handoffs and briefs: `messages/`
- Latest cross-model handoff: `HANDOFF.md`
- Important approved decisions: `DECISIONS.md`

## Claude 1 acceptance verdicts

- **2026-12-14, power score v7 (`289935f`): accepted for v7.0.** Evidence: `model/backtesting/results/power-v7.md` (walk-forward, closing prices, 5 leagues): probabilities are calibrated, and higher tiers hit far more often than the old edge tiers. 44/44 test files pass. Limitations: NFL and NBA not yet backtested; ROI is about minus the bookmaker's cut except MMA Lean (+13% on 141 bets, not proven); pregame spreads and totals score low because they are near coin flips at the close; MLB totals rows are known-bad data; the 70% max price works against win-first (Wesley to decide).
- **2026-12-14, NFL live win model (`289935f`): accepted as a who-wins model, not as an edge model.** Evidence: `model/backtesting/results/nfl-live-wp.md` (settings chosen on 2015–2020, tested on 2021–2026, 1,631 games): calibrated (95–99% calls win about 95%, slightly overconfident at the very top); start of Q4 picks the winner 82% of the time. Limitations: NFL only; needs the Mac-only nflverse possession table; not yet in the lab or phone; stand-in betting return about −3% (no free live-odds archive).
