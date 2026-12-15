# H-NBA-749 — Removing games with >=3 missing starters from base team-rating updates prevents temporary injury absences from corrupting team strength.

**Claim:** Down-weighting depleted-roster games during rolling team rating updates reduces spread MAE by >=0.15 points.

**Data:** 13222 games all seasons; 2758 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
