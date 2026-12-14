# Model history and verdicts

Everything is backtested against real sportsbook lines and, where possible, paper-tracked live. **Paper only: no model bets are placed.** Detail for each step is in `messages/` (briefs, reviews, results) and `model/backtesting/results/`. The best single summary is `messages/2026-12-14-claude-model-status.md`.

Terms: **CLV** = closing-line value, how far the line moved toward the pick after it was made. **Line-move slope** = how much of the model's correction the market later moves (above 0 = the model sees where the line is going). **Holm** = correction for running several tests at once.

## Required path for future ideas, hypotheses and the total model
Starting with `v8.0`, every raw idea gets a permanent idea ID, duplicate/mechanism review and free-data, timestamp and leakage checks. Only ideas promoted from `model/backtesting/IDEA_LAB.md` become formal hypotheses. In `v9.0`, each gets an isolated, pre-registered confirmation test. Discovery, hypothesis confirmation, total-model building and the total-model final holdout use separate data zones. Related hypotheses are Holm-corrected as one family. Only Confirmed hypotheses may enter the candidate library; Rejected and Inconclusive hypotheses stay documented and cannot be silently added. In `v10.0`, confirmed candidates are fit jointly, redundant signals are shrunk, the total model is calibrated and locked, and that complete model is tested once on another untouched holdout before live paper tracking. Full protocol: `model/backtesting/HYPOTHESIS_TESTING_PLAN.md`.

## The site's live model (v1 to v4, `js/core/model.js`)
Starts from the pregame line, leans toward the live line, and projects the rest of the game: a time-scaled margin/total model for basketball and football (football drive by drive), Poisson goals with power plays and pulled goalie for hockey, a base-out Markov chain for baseball, a round-by-round finish model for MMA. Live Picks adds stale-feed guards (confirm over two updates, skip the last minute, cap edge at 25 pts, no flip-flops, max price 70%). It is market-anchored; nothing yet shows its live edges win.

**Power score v7 (Dec 14, `power()` in `js/core/model.js`):** 70% the model's chance the bet hits (from projected margin/points) + 30% edge; negative-EV bets capped at 5. Recommendations need positive EV and either 70%+ to hit or the minimum edge. Backtest `model/backtesting/power-v7.js` → `results/power-v7.md`: chances are calibrated; higher tiers hit much more often than the old edge-ranked tiers (MMA Strong/Lean 86-89%, NHL/MLB favorites ~70%), ROI near the bookmaker's cut (MMA Lean +13% on 141 bets, not proven). Pregame spreads/totals stay low (near coin flips).

## Pregame model research (Dec 13 to 14, NFL 2011-2025, CFB FBS 2013-2025)
| Step | What | Result |
|---|---|---|
| v5 | The current model vs 15 seasons of closing lines | Exactly as accurate as the market (Brier NFL 0.211 vs 0.210, CFB 0.178 vs 0.178). Edge-first ROI NFL +11.7%, CFB +7.6%, both intervals include 0: **not proven**. Win-first picks break even (NFL) or lose ~5% (CFB). |
| v6 | Elo + team form without the line | **Worse than the market**, no signal beyond the line, picks lose 5-7.5%. |
| v6.1 | Market line + feature correction (EPA, rest, QB, injuries, talent, weather) | Same accuracy as the market. Two leads from ~14 tests: NFL totals (QB group) and CFB spreads (efficiency, rest). Not proven. |
| v6.2 | Pre-registered confirmation at opening lines | NFL totals **confirmed barely** (mean CLV 0.797 pts, 0.009 to 1.599, 53 bets). CFB spreads not proven overall (2026 holdout positive). Frozen as the paper champion (`tools/paper-v62.js`, Model page). |
| v6.3 NFL | Prior-ridge (weights shrunk toward starting guesses inside fences) vs a small MLP on top; 8 Holm tests | Totals pass (ridge open CLV +1.01, 91 bets); spreads fail; MLP no better. v6.2 stays champion; v6.3 ridge totals shadow-logged (`tools/paper-nfl.js`). Robustness: positive in every opener season and setting, line-move slope 0.37. Edge at the open looks like efficiency/pace, not QB. ROI never proven. |
| v6.3 leagues | Same engine for CFB, NHL, MLB, CBB, MMA (`model/backtesting/league-v6.3.js`) | **CFB** spreads and totals pass Holm (small corrections). **NHL** totals pass on line move only; moneyline no edge. **MLB** totals data failed (SBR lines misaligned); moneyline no edge. **CBB** passes history but fails the 2022 holdout: don't trust. **MMA** no edge. Paper: `tools/paper-league.js --league cfb|nhl`. |
| NBA v1 | 25 features, ridge vs MLP, walk-forward 2016-17 on | No model beats the closing line; MLP worse than ridge. Opening-line lead: unfitted starting weights on totals, mean CLV +0.74 (2023-26, 225 bets), 2026-27 holdout +1.35 on 20 bets (Holm p 0.038, barely). **Not proven.** Paper: `tools/paper-nba.js` (model `start`). Missing lines 2023-24 and 2024-25 until `espn-core-odds.js --sport nba` is run. |
| v6.4 | Pre-registered locked test (spec `model/backtesting/v6.4-prereg.json`, SHA 44031ad7…) of exactly the v6.3 ridge NFL totals and CFB spreads; statistic = line-move slope | **Stage 1 (2026 holdout, never seen):** CFB spreads **PASS**, slope 0.385 (0.114 to 0.508), 902 games, Holm p 0.001. NFL totals **VOID**: ESPN/DraftKings 2026 NFL "open" totals are season-long lookahead lines, so in-season features are hindsight (this also inflates v6.3's 2026 NFL open CLV). **Stage 2 (live):** start line = line at log time, ≥24 h before kickoff, after 2026-12-14T20:30Z; N = 750 NFL, 12,375 CFB (CFB not reachable live in practice); runs indefinitely (Wesley, Dec 14) until N or futility at N/2. Results: `model/backtesting/results/v6.4-stage1.md`. |

## Lessons (keep these)
- The closing line is very hard to beat. A model that ignores it is worse; a model that copies it can't beat it.
- A big ROI is a data bug until proven otherwise (the first v5 run showed a fake +29% in CFB from swapped moneylines; fixed in `model/build/cfb.js`).
- Leads found by looking at results must be confirmed on unseen data under rules fixed in advance.
- Check that "opening" lines really are openers (2026 ESPN NFL ones aren't).
- Wesley's goal (Dec 14) is predicting wins, not only beating the odds; edge-only was the recommendation for betting.

## NFL live win probability (Dec 14, 2026)
- Purpose: who wins from any game moment, with a calibrated %, not edge. Drive simulator in `model/live/`; backtest `model/backtesting/nfl-live-wp.js`; live tool `tools/live-wp-nfl.js`.
- Verdict: calibrated on untouched 2021-2026 (95-99% calls win ~95%, slightly overconfident at the very top). Main settings = pregame line + in-game form (k 1.5, sigma 1.2, form 0.5). Not an edge model: stand-in betting return ~ -3% (the cut).
