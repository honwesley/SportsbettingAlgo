# H-NBA-263 — Separating garbage-time possessions (margin >20 with <5:00 in Q4) when calculating team pace improves total predictions.

**Claim:** Filtering out garbage-time possessions from rolling pace reduces closing-total MAE by >=0.18 points.

**Data:** 13222 games all seasons; 2758 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T02:49Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
