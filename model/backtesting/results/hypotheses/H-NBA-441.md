# H-NBA-441 — Decomposing team ratings into separate home and away offensive/defensive components beats static home-court advantage.

**Claim:** Team-specific home/away ORtg and DRtg priors reduce closing-spread MAE by >=0.16 points vs a global HCA constant.

**Data:** 13222 games all seasons; 13220 bets; hit rate **49.7%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Rejected.**

Run 2026-12-15T03:25Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
