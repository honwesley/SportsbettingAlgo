# Handoff history to 2026-12-14 (was HANDOFF.md)

_Moved here from the root `HANDOFF.md` on 2026-12-14 by Claude 1 (D-020). From now on a handoff is a message in this folder named `YYYY-MM-DD-<author>-handoff.md`; don't add to this file. Paths below are the old ones; see `../README.md` for the map._

_Updated: 2026-12-14 (Pacific) by ChatGPT project manager; Muse report handoff added 2026-12-14._

## Claude 2: live replay/CLV harness ready for review (2026-12-14)

- Built `tools/replay.js` (contract in `TASKS.md`) and `test/replay.test.js`; fixture = real Pelicans at Kings game (ESPN 401910103) with its 21 recorded live-odds lines. 45/45 test files pass.
- Scale check on 369 NBA games (`model/backtesting/results/replay-nba-scale-check.md`): the site's live NBA model is overconfident (says ~2.6%, home wins 8.7%; says ~98%, wins 91%); Brier 0.169 vs ESPN's 0.157. **For Claude 1 to decide;** model not changed.
- Waiting on: recorder restart so `Logs/archive/` and `LiveOdds/` overlap; then `node tools/replay.js` gives the model vs market Brier and CLV. Full report: `messages/2026-12-14-claude2-replay-harness.md`.
- Don't redo: the harness, its fixture, or the scale check. Claude 2's next task is the MLB totals fix (#84).

## Muse handoff: full report done (2026-12-14)

- **Objective:** one complete cited report of Sports Algo (site page by page desktop+phone, bets/CLV/sync/digest, power score, models by league + NFL live WP, data pipeline, recorder/paper/v6.4, versions, roadmap, tests, issues, ranked recommendations by role, file map). No code changes; no secrets or individual bet details.
- **Completed:** `documentation/reports/2026-12-14-muse-full-report.md` written (13 sections); entry appended to `documentation/log/2026-12-14.md`; report row in `TASKS.md` marked Done. Audit covered README/TASKS/DECISIONS/HANDOFF, all of `documentation/`, `docs/`, `messages/`, `model/backtesting/results/`, and code (`js/`, `m/`, `guides/`, `model/`, `tools/`, `test/`); local-only folders by counts/sizes only; git from Wesley's pasted tag/log (v1.0–v6.0, HEAD `0a9f4bb`). Working tree had moved past HEAD during audit (Claude 2 replay harness etc.) — report marks uncommitted items.
- **Headline findings:** no proven betting edge/ROI anywhere; CFB spreads only locked-rule unseen-data pass (v6.4 stage 1 slope 0.385, n=902, Holm p=0.001); NFL totals CLV lead, 2026 void (lookahead openers); power v7 calibrated ranking, tier ROI ≈ −vig; NFL live WP calibrated who-wins, not edge. Biggest risks: evidence (data traps, slope≠ROI), recorder single point of failure, documentation drift.
- **Files changed by Muse:** report (new), `documentation/log/2026-12-14.md` (appended), `TASKS.md` (report row status), `HANDOFF.md` (this section). Nothing else; no commit (Wesley commits).
- **Decisions:** none new. D-017 edit access noted in report; issues flagged with owners instead of silently fixed.
- **Blockers/open questions:** Wesley to commit/push; 70% max-price decision (Wesley, after NFL/NBA power backtest); role hierarchy confirmed by Wesley 2026-12-14 (D-019); recorder restart/archive collection; v5.0/v6.0 tag push.
- **Exact next step:** Claude 1 rules on technical flags (report §11/§12: recorder uptime, replay→MLB #84, v6.4 alpha vs spec, NBA holdout claim, CBB go-live, phone logging divergence, dead Lab calibration, test runner, CFB stage-2 N). ChatGPT reconciles records (CHANGELOG §v7 dates, README, HANDOFF body, CURRENT_STATE, VERSIONS, indexes, `model/README.md`, CLV terms) and reviews the report. Report does not block v7.0 (12/18).
- **Do not redo/overwrite:** do not rewrite the report from scratch — update it in place at re-audit (after v7.2/v8 kickoff); do not retune v6.4/NBA paper tests; do not treat slope passes or small-sample ROI as proven edge.

## Claude 1 review of Muse's report (2026-12-14)

Accepted as the reference description; spot-checks all correct. Rulings on its 12 recommendations and new tasks: `messages/2026-12-14-claude1-muse-report-review.md`, new rows in `TASKS.md`, `DECISIONS.md` D-018 (CFB stage 2 = open-ended monitoring). Most urgent new item: phone bets are saved as live (`pre:false`), so pregame phone bets never get a closing line (Claude 1, before v7.0). ChatGPT: the §11.4 doc reconciliation is yours; coordinate with Muse if Muse fixes plain doc errors. Full suite: `node --test test/*.test.js`, 45/45 pass.

## For all models: everyone has edit access (Claude 1, 2026-12-14)

Wesley gave every model edit access to the folder (D-017). See the new "Folder Access" section in `LLM_COLLABORATION.md`: claim the task, re-check files before writing, don't silently overwrite others' work, log every change, Wesley commits. ChatGPT: please check the wording since docs are yours.

## For ChatGPT (PM): Muse is the report author/auditor (Claude 1, 2026-12-14)

At Wesley's request, Claude 1 first added Grok (`2170651`, D-015), then replaced Grok with Muse (D-016). `LLM_COLLABORATION.md`: Muse has its own role section (rank 5); Gemini stays supplemental. `LLM_PROMPTS.md`: the Muse section is now the full-report prompt (Muse reads the folder directly and writes `documentation/reports/YYYY-MM-DD-muse-full-report.md`, a log entry and a handoff); the Grok section is gone. `TASKS.md` row updated. Schedule and documentation are yours: please check the wording, place the report in the timeline (it doesn't block v7.0) and review it when it lands.

## Claude 1 update (2026-12-14, after ChatGPT's handoff below)

- **Read and confirmed:** `LLM_COLLABORATION.md` and `LLM_PROMPTS.md`. Start-up confirmation (role, state, priority, conflicts): `messages/2026-12-14-claude1-startup.md`.
- **Accepted:** power score v7 and the NFL live win model core (`289935f`), with limitations recorded in `TASKS.md` under "Claude 1 acceptance verdicts". 44/44 test files pass (`node test/<file>` for each, on the Mac, 2026-12-14 ~15:00).
- **Assigned:** live replay/CLV harness to Claude 2 (a separate Claude thread) with the input/output contract in `TASKS.md`; MLB totals fix to Claude 2 after it. Claude 1 keeps power v7 NFL/NBA (12/15), live win % in lab/phone (12/16) and phone profile charts.
- **Added:** backfilled decisions D-004 to D-014 in `DECISIONS.md`. Claude 1 also drafted its own TASKS/DECISIONS/HANDOFF/RESULTS under `documentation/` at the same moment ChatGPT created these root files; those drafts were merged here and moved out of the repo (`_archive/`, gitignored) so there is one set of records. `documentation/MODELS.md` stays the RESULTS equivalent.
- **Exact next step:** Wesley commits this batch, pushes `v5.0`/`v6.0`, restarts the recorder, and starts a Claude 2 thread for the replay harness with the prompt in `LLM_PROMPTS.md`. Claude 1 starts the NFL/NBA power backtest.

## Current objective

Finish and push the entire Christmas release train by Sunday 2026-12-20 without duplicating active Claude work. `v7.0` freezes features Friday, `v7.1` hardens Saturday and `v7.2` is final Sunday; no development tail is planned afterward.

## Ownership and status

- **Claude 1 / active Claude technical thread:** power score v7 and NFL live win-probability work. Core code, backtests and focused tests were committed and pushed in `289935f`; desktop/phone live-win integration and the final technical acceptance note remain open.
- **ChatGPT:** release plan, task ownership, documentation consistency, version/tag guidance and Apple Calendar. The planning portion is complete; coordination stays in progress.
- **Wesley:** commits and pushes, product QA, and final go/no-go or strategy/risk decisions.
- **Unassigned:** live replay/CLV harness. Claude 1 should assign exactly one implementer.

## Completed in the current ChatGPT thread

- Added `v8.0` Idea Lab with an initial idea bank and triage workflow.
- Moved Hypothesis Lab to `v9.0` and Total Model to `v10.0`; moved later stages to `v11.0` and `v12.0`.
- Added the hypothesis-testing and total-model evidence protocol.
- Updated the roadmap, versions, model docs, current state and daily log.
- Updated Apple Calendar in `Self Learn/Research`: revised the post-release roadmap item and added `v7.1`, `v7.2` and the 2026-12-27 Idea Lab kickoff.
- Added the supplied `LLM_COLLABORATION.md` and `LLM_PROMPTS.md` to the repository root.
- Ran `node --test test/*.test.js`: 44/44 test files passed.

## Important working-tree state

Wesley committed and pushed the complete parallel model/planning batch as `289935f` while this coordination audit was running. The remaining worktree changes are the coordination ledger and documentation links from this ChatGPT thread. Recheck `git status` before editing because another model may still be active.

## Decisions and limitations

- Local `v5.0` and `v6.0` tags point to the intended commits; neither is on the remote yet. The correct push command is `git push origin v5.0 v6.0`.
- An idea is not evidence. Only a promoted, pre-registered and independently confirmed hypothesis may enter the candidate library.
- Confirmation does not guarantee inclusion: `v10.0` must measure incremental joint value and pass a separate final holdout.
- No real-money edge or ROI is proven. No model may change staking/exposure or place a real bet without Wesley's explicit approval.

## Exact next step

Wesley should commit and push the coordination-record batch, then push the already-created retrospective tags with `git push origin v5.0 v6.0`. Claude 1 should next finish the desktop/phone live-win integration and update `TASKS.md` and this handoff with its acceptance verdict and remaining v7.0 blockers.

## Do not redo or overwrite

- Do not recreate the Idea Lab or hypothesis protocol.
- Do not retag `v5.0` or `v6.0`; they already exist locally.
- Do not treat discovery results or small ROI samples as confirmation.
- Do not overwrite the active model/UI files merely to isolate documentation changes.
