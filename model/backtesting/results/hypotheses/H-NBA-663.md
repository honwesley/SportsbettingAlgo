# H-NBA-663 — Modeling team offensive and defensive ratings using a Kalman filter (dynamic state-space model) beats fixed-window rolling averages.

**Claim:** A Kalman filter tracking daily latent team strength reduces closing-spread MAE by >=0.14 points vs exponential moving averages.

**Data:** 13222 games all seasons; 2758 bets; hit rate **49.8%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
