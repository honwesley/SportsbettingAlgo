# H-NBA-683 — Training separate total models for high-pace matchups vs slow-pace matchups beats a single global total model.

**Claim:** Regime-segmented total models (split by projected game possessions) reduce closing-total MAE by >=0.12 points.

**Data:** 13222 games all seasons; 2758 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
