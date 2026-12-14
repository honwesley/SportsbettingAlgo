# Documentation for any AI or person picking up this project

This folder is the hand-off record for Sports Algo. It exists so that Wesley can switch between AI assistants (Claude, ChatGPT, Grok, Codex, anything else) and the next one can pick up the work without asking him again.

**Start here, in this order:**
1. [`LLM_COLLABORATION.md`](../LLM_COLLABORATION.md): roles, chain of command, ownership, verification and handoff rules for every model.
2. [`TASKS.md`](../TASKS.md): current owners, status, definitions of done and next actions.
3. [CURRENT_STATE.md](CURRENT_STATE.md): what the site and the model are right now, where every file lives, and what is in progress.
4. [WORKFLOW.md](WORKFLOW.md): how Wesley works (git, versions, data rules, how model work is run). Follow these rules.
5. [MODELS.md](MODELS.md): every model version tried, what each found, and what is proven and what isn't.
6. [VERSIONS.md](VERSIONS.md): every site version since the first commit, with its git tag and commit.
7. [`HANDOFF.md`](../HANDOFF.md), [`DECISIONS.md`](../DECISIONS.md), then [log/](log/): the latest cross-model handoff, approved decisions and daily history.

Other places with detail (this folder points to them; it doesn't replace them):
- `docs/CHANGELOG.md`: the user-facing changelog, newest first. Full detail of every feature.
- `docs/ROADMAP.md`: the north star and the v5-onward plan.
- `docs/BETS_FORMAT.md`, `docs/bets.schema.json`: the bet file format.
- `reports/`: full written reports of the algorithm and the site (Grok writes them; see `reports/README.md`).
- `messages/`: hand-off notes and briefs between AI assistants (model work especially). `messages/README.md` lists them; `messages/2026-12-14-claude-model-status.md` is the model summary.
- `model/README.md`, `model/backtesting/README.md`: the data pipeline and the backtests.
- `README.md` (repo root): the full feature list of the site.

## How to update this folder (rule for every AI, every work session, forever)

Wesley asked (2026-12-14) that this be done after every piece of work, by whichever AI does it.

1. **Append to today's log.** Open `log/YYYY-MM-DD.md` for today's date in Pacific time (create it from the template below if it doesn't exist). Add a section for your work: what was asked, what you changed (every file), what you found (numbers, verdicts), what's left, and who did it (which AI). Never rewrite or delete another session's section; add below it.
2. **Update CURRENT_STATE.md** if anything structural changed: a new page, folder, tool, data source, model status, rule or open task. Change the date at the top.
3. **Update MODELS.md** when a model result comes in (new version, new verdict, a result that turned out wrong).
4. **Update VERSIONS.md** when Wesley names or tags a new version (and keep `docs/CHANGELOG.md` updated too, as before).
5. Don't commit. Wesley commits himself. End your reply with the ready-to-paste commands in WORKFLOW.md.

Template for a new day's log:

```markdown
# YYYY-MM-DD (Day of week)

## <short title of the work> (<which AI>)
- Asked: ...
- Changed: `path/one`, `path/two`
- Found / result: ...
- Left to do: ...
- Commit: <hash and message once Wesley commits, if known>
```

Dates are Pacific time (Wesley is in California). Commit times in `git log` on his Mac are Pacific.
