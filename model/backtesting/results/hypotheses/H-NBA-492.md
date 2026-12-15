# H-NBA-492 — Cross-validating hyperparameters using expanding-window time-series splits prevents subtle future leakage vs random k-fold.

**Claim:** Random k-fold CV overstates backtest ROI by >=2.5% compared to strict walk-forward expanding-window CV.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:25Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
