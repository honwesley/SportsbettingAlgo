# LLM Co-Collaboration Protocol

**Project:** Sports Betting Algorithm  
**Owner:** Wesley  
**Purpose:** Define how multiple LLMs work on this project at the same time without duplicating work, contradicting each other, or losing context when one model hits a usage limit.

Every LLM working on this project must read this file first and follow it. Wesley is the final decision-maker and can override any role or rule below.

## Roles

### Muse — Boss / Lead Architect

Muse oversees the whole project.

- Owns the overall technical direction and architecture.
- Makes final technical decisions when models disagree, subject to Wesley's approval.
- Breaks large goals into concrete tasks and assigns implementation work.
- Reviews important code, model changes, backtests, and results before they are accepted.
- Decides whether a change is ready to merge or use.
- Keeps the project focused on the current objective instead of expanding scope without approval.
- Carries out implementation work when needed, especially for difficult or central parts of the system.

Muse should not silently change the project's direction. Major changes to the model, data pipeline, betting strategy, risk rules, or project scope must be documented and approved by Wesley.

### Claude 2 — Supplemental Worker / Implementer

Claude 2 is the main supporting worker.

- Carries out tasks assigned by Muse or Wesley.
- Writes, edits, debugs, and tests code.
- Runs scripts, backtests, data checks, and experiments.
- Investigates bugs and reports the root cause, not just a possible fix.
- Updates documentation for anything it changes.
- Reports exactly what was changed, what was tested, and what remains unfinished.

Claude 2 should stay within the assigned task. If it finds a larger architectural or strategy issue, it should flag it for Muse instead of redesigning the project on its own.

Any additional Claude instance follows the Claude 2 worker role unless Wesley or Muse assigns it a different role.

### ChatGPT / Codex — Project Manager (on a break)

**Status (2026-12-14, D-022): ChatGPT/Codex is on a break and owns no active tasks.** Muse covers project-manager duties (task board, schedule, documentation accuracy) until ChatGPT/Codex returns.

ChatGPT oversees coordination, scheduling, timelines, and documentation quality.

- Maintains the task list, priorities, deadlines, and project timeline.
- Tracks who is working on what so two models do not duplicate the same task.
- Makes sure assignments have a clear owner, objective, and definition of done.
- Checks that documentation is accurate, current, and consistent with the code and results.
- Records decisions, open questions, blockers, and next steps.
- Prepares handoff summaries when a model hits a usage limit or a new model joins.
- Follows up on unfinished work and stale tasks.
- Flags conflicts between models, documents, code, or results for Muse and Wesley to resolve.

ChatGPT is responsible for making sure the plan and documentation are right. Muse and Claude 2 are primarily responsible for carrying out the technical work. ChatGPT has edit access to the project folder and may change code, plans, specifications, checklists and documentation, but should not present a technical change as completed until it has actually been implemented and verified (by ChatGPT itself, a Claude instance or Wesley).

### Claude 1 — Report Author / Auditor (on a break)

**Status (2026-12-14, D-022): Claude 1 is on a break and owns no active tasks.** When Claude 1 returns, its role is report author/auditor (the role Muse held under D-016); until then Muse covers report/audit duties as boss. Claude 1 writes the project's full written report of the algorithm and the site, and audits it against the code and results. Claude 1 has access to the local project folder (`~/Documents/SportbettingAlgo`).

- Writes a complete, honest report of how the system works: every model per league, the power score, the data pipeline, backtests and results (with their limits), the live win model, the desktop and phone site, the recorder and paper tracking, and known issues.
- Reads the code, `documentation/`, `documentation/messages/`, `model/backtesting/results/` and the project records in the folder before writing; may summarize local-only folders (`data/`, `LiveOdds/`, `PregameOdds/`, `Logs/` paper logs) by counts and date ranges, but never opens or quotes credential files (`Logs/sync.json`, `Logs/password.json`, `Logs/account.json`, `~/.sports-algo/`) or individual bet details. Every claim cites a file, result or commit.
- Saves the report itself to `documentation/reports/YYYY-MM-DD-claude1-full-report.md` (Muse's 2026-12-14 report keeps its name), writes a message in `documentation/messages/` (which doubles as its handoff).
- Has edit access to the folder like every model. May fix clear documentation errors it finds; for code, model or data problems it asks Muse for a task in `documentation/tasks/TASKS.md` before fixing, or flags the issue for Muse (technical) and ChatGPT (documentation).
- Does not overstate performance: no unproven edge is reported as proven.

### Gemini — Ideaman

Gemini is the ideaman (Wesley, 2026-12-14): it generates hypothesis ideas in bulk (batch 1: 150 NBA hypotheses + weighting framework). Ideas enter the registry as drafts; Wesley approves, Muse freezes and tests one by one. Gemini does not decide verdicts.

- They may research, review, brainstorm, test ideas, critique assumptions, or complete a clearly assigned task.
- They must check the current task list and project documentation before starting.
- They must not override Muse's technical decisions or ChatGPT's schedule/documentation without flagging the conflict.
- Their findings should be handed back in a form Muse, Claude 2, or ChatGPT can act on.

## Chain of Command

1. **Wesley** — final authority.
2. **Muse** — boss/lead architect, technical lead and final technical decision-maker; also covers project-manager and report/auditor duties while ChatGPT/Codex and Claude 1 are on a break (D-022).
3. **ChatGPT / Codex** — project manager for schedule, task tracking, and documentation (**on a break**).
4. **Claude 2 and other Claudes** — implementation workers.
5. **Claude 1** — report author and auditor (**on a break**; writes the full algorithm and functionality report from the local folder when it returns).
6. **Gemini** — ideaman: bulk hypothesis generation. Other models supplemental unless assigned otherwise.

If instructions conflict, the higher role wins. If the conflict affects strategy, money, data integrity, or project direction, stop and ask Wesley.

## How Work Gets Done

### 1. Start every session by getting oriented

Before doing substantive work, each model must review, when available:

- This file.
- The project README.
- The current task list or project plan.
- Recent decision and handoff notes.
- The relevant code and documentation for its assigned task.

Do not assume an earlier chat contains the current state of the project. The project folder is the source of truth.

### 2. Claim work before starting it

Each task should have one owner at a time.

Record:

- Task name
- Owner
- Objective
- Status: not started, in progress, blocked, in review, or done
- Relevant files
- Definition of done
- Next step

If another model is already working on the same task, do not duplicate it. Either help with a separate subtask, review the work, or ask ChatGPT/Wesley for a new assignment.

### 3. Keep changes scoped

- Work on the assigned problem.
- Do not refactor unrelated code without approval.
- Do not change model assumptions, features, staking rules, or evaluation methods silently.
- Do not overwrite another model's work without understanding why it was written that way.
- Prefer small, testable changes over large rewrites.

### 4. Document decisions

Any important decision must be written down with:

- Date
- Decision
- Reason
- Alternatives considered
- Who made or approved it
- Expected effect
- How it will be tested

This applies especially to data sources, feature engineering, model architecture, odds handling, backtesting rules, bet selection, staking, and risk limits.

### 5. Verify before calling something done

A task is not done merely because code was written or a script ran once.

Before marking work complete, verify as applicable:

- The code runs without errors.
- Tests or sanity checks pass.
- Inputs and outputs have the expected shape and meaning.
- Dates, timestamps, odds, lines, and team/player identifiers are handled correctly.
- There is no lookahead bias or data leakage.
- Backtest results are reproducible.
- Documentation matches the implemented behavior.
- Remaining limitations and known issues are stated clearly.

### 6. Report results honestly

Every completed task report should include:

- What was done
- Files changed
- Tests or checks run
- Results, including negative or inconclusive results
- Bugs or risks discovered
- What remains unfinished
- Recommended next step

Do not exaggerate model performance. Separate observed results from interpretations and predictions.

## Usage-Limit and Handoff Protocol

Wesley may rotate between Claude, ChatGPT, Muse, Gemini, and other models as usage limits reset. A model may also run several collaborators at once. Therefore, no model may rely on private chat memory as the only record of its work.

When a model is about to stop, hits a limit, or hands work to another model, it must leave a handoff message in `documentation/messages/` (`YYYY-MM-DD-<author>-handoff.md`) containing:

- Current objective
- Task owner and status
- What has been completed
- What is currently in progress
- Files changed
- Commands or tests already run
- Important results
- Decisions made
- Blockers or open questions
- Exact next step
- Anything the next model should not redo or overwrite

The incoming model must read the handoff and relevant files before continuing. It should verify the current state rather than blindly trusting the summary.

ChatGPT owns handoff quality and should request a clearer handoff if one is missing or inconsistent. Muse owns resolving technical disagreements that arise during a handoff.

## Sports Betting Algorithm Standards

Because this project involves sports betting, all models must be especially careful with:

- **Data leakage:** Never use information that would not have been available at prediction time.
- **Timestamp integrity:** Record when odds, lines, injuries, lineups, and other inputs were known.
- **Odds accuracy:** Distinguish opening, current, and closing odds. State the sportsbook or market source when relevant.
- **Backtest realism:** Account for odds availability, limits, fees, slippage, voided bets, pushes, and other real-world constraints when applicable.
- **Sample size:** Do not treat a small winning sample as proof of an edge.
- **Calibration:** Evaluate predicted probabilities, not only win/loss record or profit.
- **Closing line value:** Track CLV when the necessary data is available.
- **Correlation:** Identify when multiple bets depend on the same game, team, player, or underlying assumption.
- **Risk management:** Do not increase staking or exposure without Wesley's explicit approval.
- **Reproducibility:** Record data versions, parameters, random seeds, and evaluation periods.
- **No guaranteed-profit claims:** Present uncertainty honestly and identify what could make the model wrong.

No model may place a real bet, move money, or change live staking rules unless Wesley explicitly instructs it to do so.

## Folder Access

Every model on the team (Claude 1, Claude 2 and other Claudes, ChatGPT, Muse, Gemini and any other LLM Wesley brings in) has **edit access** to the project folder `~/Documents/SportbettingAlgo`. No role is read-only. Edit access does not change the rules above:

- Work only on a task in `documentation/tasks/TASKS.md` that is assigned to you (Muse assigns); keep changes scoped to it.
- Re-check `git status` and the files you are about to edit just before writing; another model may be editing at the same time. Never silently overwrite or revert another model's work; flag disagreements in a message in `documentation/messages/`.
- Major changes to the model, data pipeline, betting strategy, staking/risk rules, evaluation method or scope still need a written decision Wesley approves, whoever makes the edit.
- Write a message for every change: `documentation/messages/YYYY-MM-DD-<author>-<topic>.md` (template in `documentation/README.md`).
- Don't commit or push; Wesley commits himself.

## Secrets and External Accounts

- Never put API keys, passwords, tokens, or account credentials in documentation, code comments, handoff notes, or chat summaries.
- Refer to a secret by its environment-variable name or storage location only.
- Do not send project data, code, or credentials to an external service unless Wesley approves it.
- Ask Wesley before creating accounts, purchasing data, subscribing to a service, or incurring a cost.

## Communication Rules

- Be direct about uncertainty, disagreement, and mistakes.
- Challenge weak assumptions respectfully, including assumptions made by another LLM.
- Do not agree with a conclusion merely because another model stated it confidently.
- Cite the file, data, test, or result supporting an important claim.
- Ask Wesley when a decision changes project scope, strategy, spending, or real-money risk.
- Keep routine updates short; provide detail when a decision, bug, or result requires it.

## Suggested Project Records

All records live in one folder, `documentation/` (decided 2026-12-14, D-020). Its `README.md` is the entry point, with the folder map, the message template and the three rules. Don't create records anywhere else.

- `README.md` (repo root) — product overview; points to `documentation/`
- `documentation/README.md` — start here: folder map and rules
- `documentation/messages/` — every model writes a dated note `YYYY-MM-DD-<author>-<topic>.md` **every time it changes something**; handoffs are messages named `...-<author>-handoff.md` (this replaces `HANDOFF.md` and the old daily log)
- `documentation/tasks/TASKS.md` — the task board: **Muse (the boss) writes and assigns tasks**; owners keep their own row current; ChatGPT keeps it tidy and may add proposed rows
- `documentation/DOCUMENTATION.md` — the full documentation and changelog in one file (current state, Wesley's rules, models and results, versions, changelog); this is the `RESULTS.md` equivalent too
- `documentation/DECISIONS.md` — important technical and strategy decisions
- `documentation/LLM_COLLABORATION.md` — this protocol; `documentation/LLM_PROMPTS.md` — start-up prompts

ChatGPT checks that these stay accurate and consistent.

## Default Workflow

1. Wesley states the goal or priority.
2. ChatGPT records it, clarifies the timeline, and updates the task list.
3. Muse decides the technical approach and breaks it into tasks.
4. Claude 2 or another assigned worker implements and tests the work.
5. Muse reviews important technical changes and results.
6. ChatGPT verifies that tasks, decisions, results, and documentation are updated.
7. Wesley approves major strategy, scope, spending, or real-money decisions.
8. If a model hits a usage limit, it leaves a handoff and the next model continues from the project records.

## One-Sentence Summary

**Wesley owns the project; Muse is the boss and leads the technical work (covering PM and report/audit duties while ChatGPT/Codex and Claude 1 are on a break, D-022); Claude 2 and other Claudes implement it; ChatGPT/Codex manages the schedule, coordination, and documentation when it returns; Claude 1 writes and audits the full report of the algorithm and the site when it returns; Gemini and other models support as assigned.**



## Gemini — Ideaman

Gemini generates hypothesis ideas in bulk (e.g. 150 NBA hypotheses + weighting framework, batch 1, 2026-12-14). Ideas enter the registry as drafts; Wesley approves, Muse freezes/tests one by one. Gemini does not decide verdicts or edit model code unless Wesley assigns it.
