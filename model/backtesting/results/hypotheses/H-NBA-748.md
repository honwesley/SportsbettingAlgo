# H-NBA-748 — Adjusting predicted totals for expected overtime probability (~6% baseline, higher in pick'em games) improves full-game total calibration.

**Claim:** Adding +0.65 * P(OT | spread) points to regulation total projections reduces closing-total MAE by >=0.12 points.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:26Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
