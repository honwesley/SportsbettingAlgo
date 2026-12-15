# H-NBA-746 — Adding quadratic (non-linear) terms for extreme pace mismatches improves total prediction calibration.

**Claim:** Including |Pace_A - Pace_B|^2 improves closing-total calibration slope by >=0.02.

**Data:** 13222 games all seasons; 2758 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
