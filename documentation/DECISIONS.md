# Project decisions

Important approved decisions live here; detailed evidence remains in the linked plans, logs and results. Dates are Pacific.

## D-001 — Multi-LLM roles and coordination records

- **Date:** 2026-12-14
- **Decision:** Wesley is final authority; Claude 1 is technical lead; ChatGPT owns project coordination and documentation; other models work only on clearly owned tasks.
- **Reason:** Multiple simultaneous model threads need durable ownership and handoffs to avoid duplicate or conflicting work.
- **Alternatives considered:** Continue relying on chat memory and scattered messages; rejected because it is not a reliable ownership system.
- **Approved by:** Wesley, by supplying `LLM_COLLABORATION.md` and directing ChatGPT to carry it out.
- **Expected effect:** One owner per active task, explicit gates, clearer handoffs and fewer overwritten changes.
- **Verification:** `TASKS.md`, `HANDOFF.md`, the daily log and future session reports stay current.

## D-002 — Release tag sequence through Christmas

- **Date:** 2026-12-14
- **Decision:** Retrospective `v5.0` targets `f68c8da`; retrospective `v6.0` targets `925f6e0`; the Christmas train is `v7.0` feature-complete on 2026-12-18, `v7.1` hardening on 2026-12-19 and final `v7.2` on 2026-12-20.
- **Reason:** The work after v4.2 is interleaved, so cumulative checkpoints are more honest than feature-pure tags.
- **Alternatives considered:** Retag commits by feature stream or skip catch-up tags; rejected because both would obscure the shipped history.
- **Approved by:** Wesley requested the new tag set and created the two retrospective tags locally.
- **Expected effect:** A readable release history with explicit quality gates.
- **Verification:** `documentation/VERSIONS.md`; remote tags remain pending until Wesley pushes them.

## D-003 — Ideas, hypotheses and total model are separate stages

- **Date:** 2026-12-14
- **Decision:** `v8.0` is Idea Lab, `v9.0` Hypothesis Lab, `v10.0` Total Model, `v11.0` Go Anywhere and `v12.0` Scale.
- **Reason:** Raw ideas need feasibility/leakage review before formal testing, and confirmed components need a separate joint-build/final-holdout gate before becoming the total model.
- **Alternatives considered:** Put brainstorming directly into Hypothesis Lab; compile isolated winners immediately; both rejected because they waste confirmation data or overstate evidence.
- **Approved by:** Wesley directly requested both the hypothesis stage and an additional idea stage.
- **Expected effect:** A traceable funnel from raw idea to confirmed component to locked combined model.
- **Verification:** `model/backtesting/IDEA_LAB.md`, `model/backtesting/HYPOTHESIS_TESTING_PLAN.md` and the independent data zones defined there.

## Backfilled decisions (added 2026-12-14 by Claude 1)

These were made before this file existed. Sources: `documentation/log/`, `messages/`, `documentation/MODELS.md`, `documentation/WORKFLOW.md`. Where a field wasn't recorded at the time, it says so.

## D-004 — Free data only

- **Date:** standing; restated 2026-12-13
- **Decision:** Use only free data sources and APIs.
- **Reason:** Wesley won't pay for data.
- **Alternatives considered:** Paid odds and play-by-play feeds.
- **Approved by:** Wesley.
- **Expected effect:** Data comes from ESPN public APIs, nflverse, CollegeFootballData (free key), hoopR, NHL API/MoneyPuck, Retrosheet, public GitHub datasets (SBR lines, UFC odds) and Jolpica/OpenF1. There is no free live-odds archive, so live betting backtests use stand-in prices.
- **Verification:** `model/source_inventory.yaml`.

## D-005 — Model-result evidence rules

- **Date:** 2026-12-13 to 2026-12-14
- **Decision:** Walk-forward only; Holm correction across tests; confirmation tests pre-registered in a file with a SHA-256 before the data is seen; a big ROI is a data bug until proven; untrained or in-sample results are never shown as measured performance.
- **Reason:** An early run showed a fake +29% CFB ROI from swapped moneylines, and many tests were run on the same seasons.
- **Alternatives considered:** Reporting the best in-sample result.
- **Approved by:** Claude proposed; Wesley accepted.
- **Expected effect:** Most leads stay "not proven" until confirmed on unseen data.
- **Verification:** Holm p-values in every `model/backtesting/results/*.md`; `model/backtesting/v6.4-prereg.json`.

## D-006 — Pregame models build on the market line

- **Date:** 2026-12-14
- **Decision:** Pregame models start from the market line and add small corrections (v6.1 onward). The market-free Elo/form model (v6) was dropped.
- **Reason:** v6 was worse than the market; v5 equals the market.
- **Alternatives considered:** Ratings-only model without the line.
- **Approved by:** Claude recommended; Wesley accepted.
- **Verification:** `results/v5-current-model.md`, `results/v6-elo-model.md`, `results/v6.1-market-plus.md`.

## D-007 — No real bets from any model

- **Date:** standing
- **Decision:** Models are paper-tracked only. No AI places a bet, moves money or changes staking/exposure without Wesley's explicit instruction.
- **Reason:** No edge is proven.
- **Approved by:** Wesley (also in `LLM_COLLABORATION.md`).

## D-008 — v6.4 pre-registered test of NFL totals and CFB spreads

- **Date:** 2026-12-14 (`f4da767`)
- **Decision:** Lock exactly the v6.3 ridge NFL totals and CFB spreads; statistic = line-move slope; stage 1 on the unseen 2026 season, stage 2 live until each market reaches its N or fails at N/2.
- **Reason:** Confirm the two leads on data nobody had looked at.
- **Alternatives considered:** Keep tuning on history.
- **Approved by:** Claude designed; Wesley ran it.
- **Expected effect / result:** CFB spreads PASS (slope 0.385, Holm p 0.001). NFL totals VOID: ESPN's 2026 NFL "opening" lines are season-long lookahead lines, so they are not used as openers; the recorder now saves NFL/CFB lines up to 8 days ahead.
- **Verification:** `model/backtesting/v6.4-prereg.js`, `model/backtesting/results/v6.4-stage1.md`.

## D-009 — Live tests have no end date

- **Date:** 2026-12-14 12:41 (`a934902`)
- **Decision:** v6.4 stage 2 has no calendar cap (amendment 2); it ends only at its N or a failure at N/2.
- **Reason:** Wesley asked that live tests run indefinitely.
- **Approved by:** Wesley.

## D-010 — Release by Sunday 12/20 for the Christmas games

- **Date:** 2026-12-14 (first said Friday 12/18)
- **Decision:** Everything in the Christmas-release scope—features, integrations, fixes, testing, documentation, tags and pushes—is done by Sun 12/20. Nothing is deliberately carried to 12/23 or 12/24; those dates are operational checks only. Future evidence-gated research (`v8+`) remains a separate post-release program because its untouched samples cannot honestly be completed on a calendar deadline.
- **Approved by:** Wesley.

## D-011 — Bet sync through a secret GitHub Gist

- **Date:** 2026-12-14 (`925f6e0`)
- **Decision:** Phone and Mac bets sync through a secret Gist file merged with `BT.merge`. The token lives only in the browser (`localStorage` key `sa-sync`) and in the gitignored `Logs/sync.json` on the Mac, never in the repo or docs.
- **Reason:** Wesley doesn't use iCloud, and the site has no server.
- **Alternatives considered:** iCloud Drive file; manual file export.
- **Approved by:** Wesley chose; Claude built.
- **Verification:** `test/sync.test.js`.

## D-012 — Power score v7 is built around winning

- **Date:** 2026-12-14 (`289935f`)
- **Decision:** Power (0–10) = 70% chance the bet hits + 30% edge; negative-EV bets capped at 5; recommend when EV > 0 and either hit chance ≥ 70% or edge ≥ the minimum.
- **Reason:** Wesley wants the model to predict who wins, by how much and how many points, bet the likely hits and skip bad bets; edge is a bonus.
- **Alternatives considered:** Edge-only ranking. Claude recommended edge-only for betting because win-first picks lost money in the v5 backtests. Wesley chose win-first; the negative-EV cap is the compromise so an overpriced likely winner never shows as Lean/Strong.
- **Approved by:** Wesley decided; Claude built.
- **Expected effect:** Higher tiers hit much more often; ROI stays near minus the bookmaker's cut unless a real edge exists.
- **Verification:** `model/backtesting/power-v7.js` → `results/power-v7.md` (NHL, MLB, MMA, CFB, CBB), `test/power-v7.test.js`. NFL and NBA still to run.

## D-013 — NFL live win model design

- **Date:** 2026-12-14 (`289935f`)
- **Decision:** Drive-by-drive simulator resampling real nflverse possessions from the same game state, tilted by the pregame line and in-game form, with a per-game strength shock; settings chosen on 2015–2020 only and tested on 2021–2026.
- **Reason:** Wesley wants who-wins from any moment with a trustworthy %.
- **Alternatives considered:** Logistic win-probability model; team ratings without the line (tested, worse).
- **Approved by:** Wesley asked for it; Claude built.
- **Verification:** `model/backtesting/nfl-live-wp.js` → `results/nfl-live-wp.md`, `test/nfl-live-wp.test.js`.

## D-014 — Documentation after every session

- **Date:** 2026-12-14
- **Decision:** Every session that changes code, models, data or plans appends to `documentation/log/YYYY-MM-DD.md` (Pacific date) and updates the state files and these records.
- **Approved by:** Wesley.

## D-015 — Completed calendar tasks are retained and marked

- **Date:** 2026-12-14
- **Decision:** Never delete a completed Sports Algo calendar event. Prefix its title with `SA: COMPLETED —` and add the completion date and verification evidence to its description.
- **Reason:** Wesley wants the calendar to preserve a visible history of finished work.
- **Approved by:** Wesley.
- **Verification:** Completed events remain in `Self Learn/Research`; unfinished events are not marked complete.

## D-015 — Grok joins the team as report author and auditor

- **Date:** 2026-12-14
- **Decision:** Add Grok to `LLM_COLLABORATION.md` as report author/auditor (rank 5, below the Claude implementers and above other supplemental models). Grok writes the full report of the algorithm and site functionality to `documentation/reports/` and flags mismatches; it changes no code, models, data or staking. A ready-to-paste Grok prompt is in `LLM_PROMPTS.md`.
- **Reason:** Wesley wants a full written report of the algorithm and functionality kept in the project folder.
- **Alternatives considered:** Grok as a general supplemental collaborator under the existing "other models" role; rejected because Wesley asked for a named team member with this job.
- **Approved by:** Wesley (asked Claude 1 to add Grok and write its prompt).
- **Expected effect:** One cited, current description of the whole system that any model can start from; an outside check on whether docs match code and results.
- **Verification:** The report exists in `documentation/reports/`, cites files for its claims, and its flagged issues appear in `TASKS.md` or `HANDOFF.md`.

## D-016 — Muse, not Grok, is the report author and auditor (supersedes D-015)

- **Date:** 2026-12-14
- **Decision:** Grok is removed from the team. Muse takes the report author/auditor role (rank 5 in `LLM_COLLABORATION.md`); Gemini stays a supplemental collaborator. Muse has access to the local folder, reads it directly (including local-only `data/`, `LiveOdds/`, `PregameOdds/` and paper logs, summarized by counts and dates, never credential files or individual bets) and writes `documentation/reports/YYYY-MM-DD-muse-full-report.md`, a log entry and a handoff itself. Prompt: Muse section of `LLM_PROMPTS.md`.
- **Reason:** Wesley changed his mind ("don't use grok ... muse should be able to access the folder and then make the report"). Folder access also removes the manual save step and lets the report cover Mac-only data.
- **Alternatives considered:** Grok working from the public GitHub repo (D-015); dropped by Wesley.
- **Approved by:** Wesley.
- **Verification:** Same as D-015, with the report written by Muse.

## D-017 — Every model has edit access to the project folder

- **Date:** 2026-12-14
- **Decision:** All team models (Claude 1, Claude 2 and other Claudes, ChatGPT, Muse, Gemini and any other LLM) have edit access to `~/Documents/SportbettingAlgo`; no role is read-only. `LLM_COLLABORATION.md` has a new "Folder Access" section; ChatGPT's and Muse's "no code changes" limits are removed. The ownership rules still apply: claim tasks in `TASKS.md`, keep changes scoped, re-check files before writing, never silently overwrite another model's work, get Wesley's written approval for major model/data/strategy/staking/evaluation/scope changes, log every change, and let Wesley commit.
- **Reason:** Wesley: "everyone should have edit access."
- **Alternatives considered:** Read-only report/PM roles (D-015/D-016 wording); dropped by Wesley.
- **Approved by:** Wesley.
- **Expected effect:** Any model can fix what it finds; more risk of parallel edits, handled by the claim-before-edit and re-check rules.
- **Verification:** `LLM_COLLABORATION.md` Folder Access section; every prompt in `LLM_PROMPTS.md` states edit access.

## D-018 — CFB v6.4 stage 2 becomes open-ended monitoring

- **Date:** 2026-12-14
- **Decision:** The locked stage-2 formula needs N = 12,375 CFB games (`results/v6.4-stage1.md`), which can't be reached live. Stage 2 keeps running exactly as locked, but is reported as open-ended monitoring with periodic reports, not as a pending confirmation. Any reachable confirmation of CFB spreads is a new pre-registration in `v9.0` Hypothesis Lab. NFL totals stage 2 (N = 750) is unchanged.
- **Reason:** Muse's report §11.1 and recommendation 9; avoids years of "pending" without retuning a running test.
- **Alternatives considered:** Amending the running test's N (rejected: changes a locked test after seeing results); stopping stage 2 (rejected: the data is free to collect).
- **Approved by:** Claude 1 ruling; Wesley can overrule.
- **Verification:** MODELS.md and the Model page describe CFB stage 2 as monitoring.

## D-019 — Role hierarchy confirmed

- **Date:** 2026-12-14 (15:00 Pacific)
- **Decision:** `LLM_COLLABORATION.md` supersedes the earlier "equal co-project manager" arrangement: Claude 1 is technical lead; ChatGPT (the assistant earlier logged as Codex) is project manager; Claude 2 implements (its replay-harness thread was started).
- **Reason:** Resolves the open question in D-001 and Claude 1's start-up note.
- **Approved by:** Wesley ("yes").

## D-020 — All documentation in one folder; messages for every change; Claude 1 assigns tasks

- **Date:** 2026-12-14 (15:30 Pacific)
- **Decision:** Every project record lives in `documentation/`. `documentation/README.md` is the single entry point. `documentation/messages/` takes every model's dated note (`YYYY-MM-DD-<author>-<topic>.md`) for every change, and handoffs are messages (`...-<author>-handoff.md`); this replaces `HANDOFF.md` and `documentation/log/`. `documentation/tasks/TASKS.md` is the task board, written and assigned by Claude 1 (owners keep their own row current; ChatGPT keeps it tidy and may add proposed rows). `documentation/DOCUMENTATION.md` is the one full documentation and changelog file (old `CURRENT_STATE`, `WORKFLOW`, `MODELS`, `VERSIONS` and `docs/CHANGELOG.md` as Parts 1–5). `DECISIONS.md`, `ROADMAP.md`, `LLM_COLLABORATION.md`, `LLM_PROMPTS.md`, `BETS_FORMAT.md`, `bets.schema.json` and `reports/` move into the folder under their own names. Root keeps only the product `README.md`, which points in. Path map: `documentation/README.md`.
- **Reason:** Wesley asked for one folder with messages, tasks and a full documentation/changelog file, "compact and easy for everyone to talk to each other". Records were spread over the root, `docs/`, `messages/` and `documentation/`, with three places to log one change (daily log, HANDOFF, messages).
- **Alternatives considered:** One file per task (rejected for now: one board is more compact; long assignments may still get a brief file); keeping `HANDOFF.md` (rejected: a second place to write; a handoff message carries the same fields); keeping the five state files separate (rejected: Wesley asked for one full file); rewriting old paths inside dated messages, logs, decisions and the Muse report (rejected: they are historical records; links were fixed, text kept, path table added).
- **Approved by:** Wesley (asked for it 2026-12-14); structure chosen by Claude 1. ChatGPT owns this record system as PM, so this changes its files' locations, not its role.
- **Expected effect:** One place to read and one place to write; any model can catch up by reading the README, the task board and the newest messages.
- **Verification:** No reference to an old path in code, tools, tests, prompts or living docs (grep); full test suite passes. Exception kept on purpose: the locked `model/backtesting/v6.4-prereg.json` still names the old message path, because editing it would change its pre-registered SHA-256.

## D-021 — Recalibrate the live NBA win % (approved by Wesley 2026-12-14, applied)

- **Date:** 2026-12-14
- **Decision (proposed):** After the live model computes the NBA home win %, apply p' = sigmoid(b_q · logit p) with one slope per period, fitted on 2025-26 only: Q1 0.627, Q2 0.588, Q3 0.574, Q4 0.530, OT 0.482 (no intercept). Moneyline win % only; spreads and totals unchanged until the root cause is found. Kept as a setting so it can be turned off.
- **Reason:** Claude 2's replay found the live NBA model overconfident (says ~2.6%, home wins ~9%; says ~98%, wins ~91%). On 2026-27, which the fit never saw (370 games, 118,272 updates), Brier goes 0.170 → 0.161 (ESPN's own win % 0.157) and every calibration bin lines up within a few points. Under win-first power (D-012) overconfident 95%+ calls score as near-certain hits, so this changes which NBA bets are recommended.
- **Alternatives considered:** Fitted intercept too (rejected: it learned last season's 57.5% home win rate, this season is 50.8%, and the pregame line already prices home court); one slope for the whole game (worse late, where the shrink matters most); fix `sdM` instead (right long-term, too slow and risky before v7.0; tracked as a task); leave it (rejected: picks rest on inflated hit chances).
- **Approved by:** Wesley ("Apply it now", 2026-12-14 15:35 Pacific). Proposed and implemented by Claude 1. Implementation detail: pregame (period 0) is not calibrated, so the pregame win % stays on the market line; the fit used live updates only.
- **Expected effect:** Fewer heavy-favorite NBA live picks rated Strong; probabilities that mean what they say. No claim of betting profit.
- **Verification:** `model/backtesting/nba-live-calibration.js` → `results/nba-live-calibration.md`; after implementing, replay 2026-27 must reproduce Brier ≈ 0.161; later, the replay against `LiveOdds/` checks it against the market.

## D-022 — Muse is the boss; Claude 1 and ChatGPT/Codex take a break (supersedes D-001, D-016, D-019, D-020 in part)

- **Date:** 2026-12-14 (16:03 Pacific)
- **Decision:** Wesley: "muse, you're now the boss" and "codex and claude 1 will now take a little break." Muse takes Claude 1's old functionality: boss / lead architect, final technical decision-maker (subject to Wesley), writes and assigns tasks in `documentation/tasks/TASKS.md`, reviews important changes. Claude 1 takes Muse's old functionality — report author/auditor — but is **on a break and owns no active tasks** until Wesley brings it back. ChatGPT/Codex (project manager) is also **on a break and owns no active tasks**; Muse covers PM duties (task board, schedule, documentation accuracy) meanwhile. Claude 2 remains the implementation worker and keeps its queue; Gemini remains supplemental. Open tasks owned by Claude 1 or ChatGPT/Codex are reassigned to Muse on the task board; completed work keeps its original owner in the record.
- **Reason:** Wesley's direct instruction.
- **Alternatives considered:** Leaving Claude 1/ChatGPT tasks parked until they return (rejected: v7.2 deadline Sun 12/20 and Total Lab kickoff the same day need an owner now).
- **Approved by:** Wesley.
- **Expected effect:** One active boss (Muse), one active implementer (Claude 2); no task waits on a model that is away.
- **Verification:** `LLM_COLLABORATION.md` roles/chain of command, `LLM_PROMPTS.md`, `documentation/README.md` rule 2 and `tasks/TASKS.md` owners updated 2026-12-14; message `documentation/messages/2026-12-14-muse-boss-role-change.md`.

## D-023 — Completed calendar tasks move to "Completed Tasks", name unchanged (supersedes D-015 calendar rule)

- **Date:** 2026-12-14
- **Decision:** Sports Algo Apple Calendar tasks are single-day all-day events. When one is done, do not delete it and do not change its name; move it to the "Completed Tasks" calendar.
- **Approved by:** Wesley ("if they're done, don't delete it. Change its calendar to 'Completed Tasks'. don't change the name").
- **Verification:** 2026-12-14: 54 open tasks at 9/day Tue 12/15–Sun 12/20 in Self Learn/Research, 6 completed records in Completed Tasks, all single-day all-day.

## D-024 — Hypotheses first, then backtest to verify or rebuke; Total Model from survivors only

- **Date:** 2026-12-14 (16:21 Pacific)
- **Decision:** The research pipeline is **Idea (v8.0) → Hypothesis (v9.0) → Backtest → Total Model (v10.0)**. Every model idea is written as a falsifiable hypothesis (claim, direction, population, endpoint, minimum effect) before it is backtested as a component. Backtesting's job is to verify or rebuke that hypothesis on untouched confirmation data (Confirmed / Rejected / Inconclusive). A backtest run without a registered hypothesis is discovery/exploration: useful for generating hypotheses, never evidence, and its result cannot enter the Total Model. The Total Model is assembled only from confirmed hypotheses — that is how we know how to model it. Existing backtest leads (CFB spreads, NFL totals, NBA totals, NHL totals) are discovery evidence; each must be registered as a hypothesis and pass Stage B before feeding v10.0. The Sunday 2026-12-20 Total Lab kickoff becomes a hypothesis inventory (what we need to know, what would verify/rebuke each, what data each needs), not a joint-fit design. Measurement backtests of the existing site model (e.g. power-score calibration) are not component claims and continue as before.
- **Reason:** Wesley: "I want to have hypotheses and then backtest those hypotheses to see if I can verify or rebuke those hypotheses. because how do we know how to model the total model"
- **Alternatives considered:** Backtest-first model search (v5/v6 style) feeding the Total Model directly; rejected because searched results overstate evidence and give no principled component list.
- **Approved by:** Wesley.
- **Expected effect:** Fewer, sharper backtests; every Total Model component has a verdict; rejected hypotheses stay in the registry instead of being rediscovered.
- **Verification:** `model/backtesting/IDEA_LAB.md`, `HYPOTHESIS_TESTING_PLAN.md`, `documentation/ROADMAP.md` v8–v10, task board v8/v9/v10 rows and the version table updated 2026-12-14.

## D-025 (PROPOSED, needs Wesley) — v6.4 stage-2 alpha: accept code's Bonferroni split, do not touch the running test

- **Date:** 2026-12-14
- **Proposal:** `v6.4-prereg.js` `live()` decides each market at `alpha_familywise / running` (Bonferroni split across markets still running; a stage-1 FAIL drops out), while the locked spec wording describes sequential Holm. Bonferroni is the more conservative of the two at the same familywise alpha, so a PASS under the code would also pass Holm; only a borderline FAIL could differ. Accept the code as the operative rule, note the wording gap here, and change neither the code nor `v6.4-prereg.json` while stage 2 collects.
- **Reason:** Changing a running pre-registered test mid-collection to match wording would do more damage to credibility than a conservative alpha split.
- **Approved by:** pending Wesley.

## D-026 — Power score 80/20 win-first (2026-12-14)
Wesley: "lowk do 80/20" — power score weights change from 70% hit probability / 30% edge (D-012) to **80% hit / 20% edge**. Wins first, edge validates components and breaks ties. Apply in power-score code and docs; negative-EV cap unchanged.

## D-027 — Max price cap 80% (2026-12-14)
Wesley first said 75%, then "actually make it 80" — max listed price cap is **80%**. Update defaults (scan settings) and docs accordingly.

## D-028 — Edge at 10% consideration: 90/10 win-first (2026-12-15, supersedes D-026)

- **Date:** 2026-12-15
- **Decision:** Wesley: "actually place edge at 10% consideration" — scoring weights change from 80% hit probability / 20% edge (D-026) to **90% win / 10% edge**. Market-priced-in effects still count: they improve true win %, and winning is the goal; edge is a minor consideration / tiebreaker.
- **Applied:** `js/core/live-reeval.js` re-evaluation score is now `0.9 * trueProb + 0.1 * edgePart`; `documentation/LIVE-REEVAL.md` and `documentation/GAME-ASPECTS-CHECKLIST.md` updated to 90/10.
- **Not yet applied:** power score in `js/core/model.js` still uses `HIT_W = .7` (70/30, D-012; D-026's 80/20 was never applied there either) — comment updated to note the 90/10 target, code unchanged pending Wesley/parent direction. Negative-EV cap and 80% max price cap (D-027) unchanged; quarter-Kelly unchanged.
- **Approved by:** Wesley.
