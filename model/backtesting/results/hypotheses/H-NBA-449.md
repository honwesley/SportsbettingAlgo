# H-NBA-449 — Applying time-of-season decay to preseason priors (exponential decay over first 25 games) beats a hard cutoff at Game 15.

**Claim:** Smooth exponential decay of preseason priors (half-life 12 games) beats a step-function cutoff by >=0.10 points MAE.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:25Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
