# H-NBA-248 — Calibrating predicted win probabilities using Platt scaling on historical closing spreads improves moneyline EV.

**Claim:** Isotonic/Platt-calibrated spread-to-moneyline probabilities improve log-loss by >=0.005 over normal-CDF conversion.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T02:49Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
