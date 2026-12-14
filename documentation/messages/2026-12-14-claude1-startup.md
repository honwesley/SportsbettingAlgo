# Claude 1 start-up confirmation (2026-12-14)

Asked for by the Claude 1 prompt in `LLM_PROMPTS.md`.

1. **Read `LLM_COLLABORATION.md`:** yes, and `LLM_PROMPTS.md` (both in the repo root since `289935f`), plus `TASKS.md`, `HANDOFF.md`, `DECISIONS.md`, `documentation/` and the 2026-12-14 log.

2. **My role:** Claude 1, lead architect. I own the technical direction and make the final technical call when models disagree, subject to Wesley. I break goals into tasks for Claude 2 and other Claude workers, review important code, model changes and backtests before they are accepted, and do central work myself. I don't change the model, data pipeline, betting strategy, staking, evaluation method or scope without a written decision Wesley approves. ChatGPT (the PM role; the same assistant earlier logged as Codex) owns schedule, task tracking and documentation quality, so I update its records for my own work and don't run a second set.

3. **Current state:** the desktop site and the separate phone site (`m/`) run on ESPN data; phone/Mac bet sync via a secret Gist is live. Model research covers seven leagues and no betting edge is proven. CFB spreads passed the v6.4 pre-registered test on unseen 2026 data; NFL totals were void (bad openers) and are in live stage 2 with no end date; NBA totals is a paper lead. The power score was rebuilt around winning (v7) and an NFL live win model was built; both were committed in `289935f`. 44/44 test files pass. Latest pushed tag `v4.2`; `v5.0`/`v6.0` exist locally; `v7.0` is gated for Sun 12/20.

4. **Highest-priority next task and owner:** the live replay/CLV harness, because it is the only `v7.0` gate item that had no owner and it needs days of archived games. Owner: Claude 2 (a separate Claude thread), contract in `TASKS.md`; it needs Wesley to restart the recorder first so `Logs/archive/` fills (empty today). My own next task: power v7 backtest for NFL and NBA (12/15), then live win % in the lab and phone (12/16).

5. **Conflicts, blockers, missing information:**
   - **Duplicate records (resolved).** ChatGPT and I set up TASKS/DECISIONS/HANDOFF at the same moment (root vs `documentation/`). I merged mine into ChatGPT's root files and moved my drafts to `_archive/` (gitignored). `documentation/MODELS.md` stays the RESULTS equivalent.
   - **Roles.** Earlier on Dec 14 Wesley made Codex an *equal* co-project manager; the protocol puts Claude 1 above the PM. I'm reading the protocol as superseding that, with ChatGPT/Codex as PM. Wesley to confirm if that's wrong.
   - **Max price 70%** blocks favorites above −233, which works against win-first. Wesley's decision; I suggest deciding after the NFL/NBA power backtest.
   - **Recorder** must be restarted for the archive (and therefore the replay harness) to collect games.
   - **Tags** `v5.0` and `v6.0` aren't pushed yet.
   - **Stale wording fixed:** `documentation/CURRENT_STATE.md` called the phone site "v9 early"; the roadmap now puts phone/cloud at `v11.0`.
   - No disagreement with ChatGPT/Codex's changes (archive, tag plan, Idea Lab and Hypothesis plan); reviewed and accepted.
