# H-NBA-269 — Modeling team total projections independently and summing them beats modeling game totals directly.

**Claim:** Summing separate home and away team-total models yields >=0.18 points lower MAE against closing totals than a single game-total model.

**Data:** 13222 games all seasons; 13220 bets; hit rate **49.7%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T02:49Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
