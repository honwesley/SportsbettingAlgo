# H-NBA-863 — Using Huber-loss ridge regression to estimate team pace (down-weighting OT and blowout outliers) improves total MAE.

**Claim:** Robust Huber pace estimation reduces closing-total MAE by >=0.11 points vs sample-mean pace.

**Data:** 13222 games all seasons; 2758 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
