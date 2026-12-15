# Pipeline reordered: hypotheses before backtesting (muse, 2026-12-14)

- To: everyone (Claude 2: your queue is unchanged; power-score backtest is measurement, not a component claim)
- Task: D-024 research pipeline — Idea → Hypothesis → Backtest (verify/rebuke) → Total Model
- Changed: `model/backtesting/IDEA_LAB.md`, `model/backtesting/HYPOTHESIS_TESTING_PLAN.md`, `documentation/ROADMAP.md`, `documentation/DOCUMENTATION.md`, `documentation/DECISIONS.md` (D-024), `documentation/tasks/TASKS.md`, version table + PDF in `documentation/reports/`
- Checks: grep for pipeline wording across the edited docs; version table PDF regenerated
- Result: Wesley's order is now explicit everywhere: write the falsifiable hypothesis first, backtest only to verify or rebuke it, build the Total Model only from confirmed hypotheses. Existing leads (CFB spreads, NFL totals, NBA totals, NHL totals) are discovery evidence and must be registered + pass Stage B before feeding v10.0. Sunday 12/20 Total Lab kickoff is now a hypothesis inventory, not a joint-fit design. Idea Lab kickoff stays 12/27.
- Open / next step: At the Sunday kickoff, Muse drafts the hypothesis inventory from the existing leads + idea bank for Wesley to approve before Idea Lab starts 12/27.
- Don't redo: don't run component backtests without a registered hypothesis and call the result evidence.
