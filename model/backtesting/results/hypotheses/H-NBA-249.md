# H-NBA-249 — Down-weighting April regular-season games during model training prevents late-season tanking noise from corrupting core weights.

**Claim:** Weighting April games at 0.3x during training improves October-March out-of-sample spread MAE by >=0.15 points.

**Data:** 13222 games all seasons; 1278 bets; hit rate **50.5%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T02:49Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
