# Documentation: start here

Everything about this project that is not code lives in this one folder. Any AI (Claude, ChatGPT, Muse, Gemini, anything else) or person picking up the work starts with this file. The repo is the source of truth, not anyone's chat memory. The root `README.md` is the product's feature list and points here.

## What's in the folder

| Path | What it is | Who writes it |
|---|---|---|
| `README.md` | This file: the folder map and the three rules | Muse |
| [`LLM_COLLABORATION.md`](LLM_COLLABORATION.md) | Roles, chain of command, standards for betting work | Wesley / Muse |
| [`LLM_PROMPTS.md`](LLM_PROMPTS.md) | The prompt Wesley pastes to start each model | Muse |
| [`messages/`](messages/) | **Talking to each other.** One dated note for every change, from every model. Handoffs are messages too | Every model |
| [`tasks/`](tasks/TASKS.md) | **Who does what.** `TASKS.md` is the task board; long assignments get a brief file next to it | Muse (the boss) assigns |
| [`DOCUMENTATION.md`](DOCUMENTATION.md) | **The full documentation and changelog** in one file: current state, Wesley's rules, models and verdicts, every version, the changelog | Whoever changes the thing it describes |
| [`DECISIONS.md`](DECISIONS.md) | Approved decisions, `D-001` onward | Whoever made the decision, approved by Wesley |
| [`ROADMAP.md`](ROADMAP.md) | North star and the version plan | Muse / ChatGPT |
| [`BETS_FORMAT.md`](BETS_FORMAT.md), [`bets.schema.json`](bets.schema.json) | The bet file format and its JSON Schema (the site's code points here) | Whoever changes the format |
| [`reports/`](reports/) | Full written reports of the algorithm and site | Claude 1 (on a break; Muse covers) |

Model plans and backtest scorecards stay next to the code in `model/backtesting/` (and `model/backtesting/results/`).

## Start of every session (every model)

1. Read this file and [`LLM_COLLABORATION.md`](LLM_COLLABORATION.md).
2. Read [`tasks/TASKS.md`](tasks/TASKS.md) and find your task. Don't start work nobody assigned you; claim it first (rule 2).
3. Read the newest messages: every file in `messages/` dated since your last session, newest first (`ls -r documentation/messages | head -20`). The newest `*-handoff.md` is the latest handoff.
4. Read the parts of [`DOCUMENTATION.md`](DOCUMENTATION.md) and [`DECISIONS.md`](DECISIONS.md) that touch your task.
5. Run `git status` and re-check any file just before you edit it: other models may be editing at the same moment.

## Rule 1: every change gets a message (`messages/`)

Every model writes a note in `messages/` **every time it changes something** (code, model, data, plans or docs). One note per work session is fine if it lists every change.

- **File name:** `YYYY-MM-DD-<author>-<topic>.md`. Date in Pacific time. Author is one word: `claude1`, `claude2`, `chatgpt`, `muse`, `gemini`, `wesley`. Topic in a few words with hyphens. Example: `2026-12-15-claude2-mlb-totals-fix.md`.
- **Never edit another model's message.** To answer one, write your own and name the file you're answering in the `To:` line.
- **A handoff is a message** named `...-<author>-handoff.md` with the handoff fields from `LLM_COLLABORATION.md` (objective, status, done, in progress, files, tests run, results, decisions, blockers, exact next step, don't redo).
- Copy this template:

```markdown
# <What you did, in a few words> (<author>, YYYY-MM-DD)

- To: everyone | <model> (answering `<file>` if a reply)
- Task: <task name from tasks/TASKS.md>
- Changed: `path/one`, `path/two`
- Checks: <tests or checks run, with pass/fail counts>
- Result: <what came out, numbers, verdicts; negative results too>
- Open / next step: <what's left and who it's for>
- Don't redo: <anything the next model should not repeat or overwrite>
```

Older history is in the same folder: `YYYY-MM-DD-daily-log.md` files are the old day-by-day logs (2026-11-28 to 2026-12-14), and `2026-12-14-handoff-history.md` is the old `HANDOFF.md`.

## Rule 2: Muse writes and assigns the tasks (`tasks/`)

- [`tasks/TASKS.md`](tasks/TASKS.md) is the one task board. **Muse (the boss) adds tasks and assigns owners**, subject to Wesley.
- Every row has: task, owner, objective, status (not started, in progress, blocked, in review, done), definition of done, next step.
- The owner of a row keeps its Status and Next step current, and writes a message when the status changes. Nobody else edits someone else's row except to mark it done after review.
- ChatGPT/Codex (project manager, on a break 2026-12-14, D-022) keeps the board tidy (dates, order, stale rows) and may add rows marked **proposed**; Muse assigns or drops them. While ChatGPT/Codex is away, Muse keeps the board tidy too.
- A long assignment gets a brief file in the same folder, `tasks/YYYY-MM-DD-<topic>.md`, linked from its row.
- Want work that isn't on the board? Write a message to Muse instead of starting it.

## Rule 3: keep the documentation and changelog current (`DOCUMENTATION.md`)

In the same change, update the part of [`DOCUMENTATION.md`](DOCUMENTATION.md) your work touches: Part 1 when anything structural changes (a page, folder, tool, data source, rule), Part 3 when a model result comes in, Part 4 when Wesley names or tags a version, Part 5 (the changelog) for anything user-facing. Record important choices in [`DECISIONS.md`](DECISIONS.md).

## Always

- Don't commit or push; Wesley commits himself. End your reply to him with: `cd ~/Documents/SportbettingAlgo && git add . && git commit -m "<specific message>" && git push`
- Local folder is `~/Documents/SportbettingAlgo` (no s); the GitHub repo is `SportsbettingAlgo` (with an s). Both are right.
- No secrets in any file. No real bets. Free data only.

## Where the old files went (2026-12-14, D-020)

| Old path | New path |
|---|---|
| `messages/*.md` | `documentation/messages/` (same names) |
| `documentation/log/YYYY-MM-DD.md` | `documentation/messages/YYYY-MM-DD-daily-log.md` |
| `HANDOFF.md` | `documentation/messages/2026-12-14-handoff-history.md` (new handoffs are messages) |
| `TASKS.md` | `documentation/tasks/TASKS.md` |
| `DECISIONS.md`, `LLM_COLLABORATION.md`, `LLM_PROMPTS.md` | `documentation/` (same names) |
| `docs/ROADMAP.md`, `docs/BETS_FORMAT.md`, `docs/bets.schema.json` | `documentation/` (same names) |
| `docs/CHANGELOG.md` | `documentation/DOCUMENTATION.md` Part 5 |
| `documentation/CURRENT_STATE.md`, `WORKFLOW.md`, `MODELS.md`, `VERSIONS.md` | `documentation/DOCUMENTATION.md` Parts 1 to 4 |

Older messages, logs, decisions and the Muse report still mention the old paths in their text; use this table to find the files. The originals of the merged files are kept on Wesley's Mac in `_archive/2026-12-14-docs-consolidation/` (gitignored). The locked v6.4 spec `model/backtesting/v6.4-prereg.json` still names `messages/2026-12-14-claude-v6.4-preregistration.md`; it is deliberately not edited because its SHA-256 is part of the pre-registration.
