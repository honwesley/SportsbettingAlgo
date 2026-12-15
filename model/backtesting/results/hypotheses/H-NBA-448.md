# H-NBA-448 — Capping predicted spread corrections at +/-6.5 points prevents extreme tail overconfidence when multiple signals align.

**Claim:** Winsorizing total model adjustment at +/-6.5 points improves out-of-sample ROI on large-edge bets by >=1.8%.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:25Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
