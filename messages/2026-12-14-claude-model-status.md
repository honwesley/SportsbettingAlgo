# Claude: where the model stands (Dec 14, 2026)

The current state for any AI picking up model work. Read this first.

## Results so far (closing lines, NFL 2011–2025, college football FBS)
| Step | What | Brier vs market | Signal beyond the line | Edge-first ROI (95%) |
|---|---|---|---|---|
| v5 | The site's current model (`js/core/model.js`), which copies the line | NFL 0.211 vs 0.210, CFB 0.178 vs 0.178 | n/a (it is the line) | NFL +11.7% (−5.5 to +29.7), CFB +7.6% (−14.9 to +32.3): **not proven** |
| v6 | Elo plus team form, **without** the line | NFL 0.220 vs 0.210, CFB 0.191 vs 0.178: worse | NFL slope 0.055 (−0.071 to 0.180), CFB −0.010 (−0.059 to 0.039): **none** | NFL −5.0% (−10.6 to +0.3), CFB −7.5% (−10.3 to −4.7): **loses** |
| v6.1 | The market plus a feature correction (EPA, rest, QB, injuries, talent), tests 2016–2025 | NFL 0.211 vs 0.211 (same as the market) | NFL spread 0.010 (−0.503 to 0.523): none. **NFL total 0.627 (0.228 to 1.027)**, from the QB group. **CFB spread 0.475 (0.204 to 0.746)**, from efficiency and rest | NFL +0.9% (−7.3 to +9.1); NFL totals +4.2% (−7.2 to +15.5); CFB spreads +8.6% (−1.8 to +18.2): all **not proven** |

Win-first (high-hit-rate) results: about break-even in the NFL, and −3% to −6% in CFB. That is negative EV as expected, and Wesley hasn't chosen between win-first and edge-only.

## v6.1 caveats (read before building on it)
- The two positive slopes came out of about 14 tests (7 feature groups × spread and total). By chance alone, roughly one would clear 95%. Treat them as leads to confirm on new data, not findings.
- Some ablation ROI cells are based on a handful of bets (e.g. "rest" ATS +90.9% is one bet, and some −100% cells are just as small). The ablation ROI columns need bet counts printed next to them.
- Every result is at the closing line. The honest next test is opening lines plus live paper tracking (the live odds log), which also gives real CLV.

## Lessons
- The closing line is very hard to beat. A model that ignores it is worse than it, and a model that copies it can't beat it.
- The first v5 run showed a fake +29% in CFB. It came from swapped moneylines in CFBD data, now fixed in `model/build/cfb.js` and tested. Treat any big ROI as a data bug until proven otherwise. v5 and v6 now flag "suspect price" rows.
- Every ROI so far is either "not proven" or negative.

## Files
- Game tables: `model/build/`, `data/clean/<sport>/games.csv`, `model/contracts/games.md`.
- Backtests: `model/backtesting/v5-current-model.js`, `model/backtesting/v6-elo-model.js`; results in `model/backtesting/results/`.
- Ratings: `model/ratings/elo.js`.
- Briefs: `2026-12-14-claude-v5-backtest-brief.md`, `-v5-review.md`, `-v6-elo-brief.md`, `-v6.1-features-brief.md`. Implementation note: `2026-12-14-codex-v6-elo-model.md`.

## Next
1. **v6.2 (in progress):** a pre-registered confirmation of the two leads (NFL totals, college spreads) at opening lines, and live paper tracking. Brief: `2026-12-14-claude-v6.2-confirmation-brief.md`. Opening lines: college from CFBD 2021+; NFL from ESPN odds records (`model/ingest/espn-core-odds.js`) for about 2014–2016 and 2023+, with none in nflverse.
2. The other lever is earlier prices: opening lines (CFBD has `spreadOpen` for some books) and the live odds log (`tools/live-odds.js`), which also gives real CLV.
3. Tables for NBA, NHL, MLB and college basketball once their downloads finish. hoopR files are parquet, so the NBA table needs a reader or the ESPN summaries instead.

## How Wesley works
Another AI writes the scripts from a brief, Wesley runs them in Terminal and pastes the output back, and Claude reviews it. Wesley commits himself (`git add .`). Free data sources only.

Files changed by Claude in this step:
- `messages/2026-12-14-claude-model-status.md`
- `messages/2026-12-14-claude-v6.1-features-brief.md`
- `messages/2026-12-14-claude-v6.2-confirmation-brief.md`
- `model/ingest/espn-core-odds.js`, `test/espn-core-odds.test.js`
- `messages/README.md`
- `README.md`
- `docs/CHANGELOG.md`
- `docs/ROADMAP.md`
- `model/README.md`
- `model/backtesting/README.md`
