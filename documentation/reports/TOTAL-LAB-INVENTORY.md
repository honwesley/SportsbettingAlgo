# Total Lab Joint-Fit Inventory (2026-12-14)

Pipeline: Idea -> Hypothesis -> Backtest (verify/rebuke) -> Total Model from confirmed only (D-024).
Power ranking 80/20 win-first (D-026), max price 80% (D-027). Paper only (D-007).

## Confirmed components (13)
| ID | Component | Evidence |
|---|---|---|
| H-NBA-001 | Opening totals prior formula | CLV +0.93, n=261 |
| H-NBA-011..019 | pace, efficiency, B2B, hot-3PT, missing, tank ingredients | slopes + CLV |
| H-NBA-023 | Playoff rest | cover |
| H-NBA-108/109 | 8+ losing streak snap / winning streak overpriced | cover |
| H-NBA-110 | Altitude B2B overs | cover |
| H-NBA-115/270 | Fitted totals weights | CLV +1.20 OOS, paper-tracking |
| H-NBA-1153 | Fitted spread (missing/rest) | CLV +2.05, cover 60.8%, n=74 OOS |
Watchlist: H-NBA-021 long road trips (51.5-52.5%).

## Missing for Total Model
1. NBA live component: root cause beyond D-021 calibration; needs recorder live archive (collecting since 2026-12-14).
2. Props / quarters / team totals: no historical lines; recorder unlocks.
3. Joint fit: correlation-aware weights across totals+spread+streak/rest/altitude; family caps (Gemini weighting), shrinkage, threshold + stake sizing as hypotheses.
4. Live paper confirmation: H-NBA-270 + H-NBA-1153 fresh bets, target 50-100 each, CLV CI above 0.
5. Other leagues after NBA complete (Wesley NBA-first): CFB spreads + NFL totals stage-2 collecting.

## Joint-fit design (to freeze before fitting)
- Inputs: confirmed component corrections only; no unconfirmed features.
- Fit: ridge on opening-line CLV, walk-forward by season, family weight caps, shrinkage to component priors.
- Gate: OOS CLV CI > 0 and cover > 52.5% at frozen threshold; then paper; then deploy both website + mobile.
- Deploy rule: everything ships to both full website and mobile app.

## Staking tiers (paper, 2026-12-14)
Totals: |corr| 2-2.5 = 1u, 2.5-3 = 1.5u, 3+ = 2u. Spread: 1-1.5 = 1u, 1.5+ = 1.5u.
Quarter-Kelly cap, max price 80% (D-027). Thresholds: totals 2, spread 1 (win%/CLV monotonic OOS).
