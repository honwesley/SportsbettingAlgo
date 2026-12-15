# H-NBA-794 — Using separate offensive and defensive four-factor interaction terms in a neural network or GBDT overfits compared to regularized ridge.

**Claim:** Deep GBDT (>4 levels) exhibits >=0.25 points worse out-of-sample spread MAE than L2-regularized linear ridge.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
