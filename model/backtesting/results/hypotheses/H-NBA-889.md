# H-NBA-889 — Incorporating team-level rest differential (Rest_A - Rest_B) as a non-linear spline rather than linear feature improves spread MAE.

**Claim:** Piecewise-linear spline for rest differential (separating B2B from 1-vs-2 and 2-vs-3+ days) reduces MAE by >=0.10 points.

**Data:** 13222 games all seasons; 3564 bets; hit rate **48.5%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
