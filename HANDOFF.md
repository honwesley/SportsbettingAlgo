# Latest cross-model handoff

_Updated: 2026-12-14 (Pacific) by ChatGPT project manager._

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
