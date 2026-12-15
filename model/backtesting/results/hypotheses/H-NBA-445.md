# H-NBA-445 — Using rolling 5-game momentum features (recent ATS win streak) adds noise and worsens out-of-sample spread prediction.

**Claim:** Adding trailing 5-game ATS cover rate to a ridge efficiency model increases out-of-sample spread MAE by >=0.08 points.

**Data:** 13222 games all seasons; 13220 bets; hit rate **50.2%** (52.4% breakeven). Proxy test via box-score/schedule features.

**Verdict: Inconclusive.**

Run 2026-12-15T03:25Z by model/backtesting/hypotheses/h-nba-batch-gemini.js
