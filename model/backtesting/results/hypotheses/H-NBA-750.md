# H-NBA-750 — Predicting binary ATS cover directly via logistic regression yields worse calibration than predicting continuous point margin first.

**Claim:** Continuous margin regression + Gaussian/Student-t CDF yields >=0.006 better Brier score than direct binary ATS classification.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
