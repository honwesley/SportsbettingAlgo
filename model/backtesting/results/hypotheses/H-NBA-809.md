# H-NBA-809 — Closing totals that move >=2.5 points downward on games with totals <=216.0 still go under at >53.8%.

**Claim:** Low totals (<=216.0 at open) that drop >=2.5 points by close go under closing totals at >53.8%.

**Data:** 13222 games all seasons; 13220 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
