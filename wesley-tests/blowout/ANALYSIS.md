# Blowout — analysis

Run in VM on repo data 2026-12-15 (Wesley re-runs on Mac to confirm):
`node wesley-tests/blowout/historical.js`, min 10 pregame games, no leakage.

## Top-8 vs bottom-8 (n=1,531)

- Top team wins **77.3%**, but covers only **47.0%** — market prices the
  mismatch in (mean spread −9.68, median −10, SD 4.57).
- Totals go **over 53.7%**; actual − listed mean **+2.05** (SD 18.09),
  listed mean 222.91, actual mean 224.95. Compare top8-vs-top8 over 45.9%
  (diff −1.83) and bottom8-vs-bottom8 over 49.4% (+0.32): mismatch games
  lean over vs the listed total, elite-vs-elite lean under.
- Margin (top perspective) mean +9.18, SD 13.59, median +9; absolute margin
  mean 13.24. Buckets: 0–5 22.4%, 6–10 25.9%, 11–15 19.5%, 16–20 13.6%,
  21–30 12.1%, 31+ 6.5%. So a 21+ blowout happens ~18.6% of the time, and
  the game is still within 5 about 22% of the time.
- 2H−1H mean −2.27 (mismatch), similar to other categories (−2.1 to −2.5):
  no extra second-half scoring collapse just from the matchup.
- Starter minutes fall with halftime margin inside mismatch games:
  half margin 0–5 → 30.65 min, 21+ → 26.97 min. But 2H−1H by half bucket is
  non-monotonic (0–5: −2.75, 16–20: −0.32, 21+: −1.57) because blowout
  first halves score more (Q3 mean rises to 58.6 at 21+ vs 55.4 at 0–5).

## Regression (walk-forward, test 2021–2026, train prior seasons)

- `total_diff`: MAE ≈ baseline most years, R² ≈ 0 (−0.03 to +0.02),
  directional 50–59% when |pred|≥1. The +2 over lean is mostly a constant,
  not predictable game-by-game from these features.
- `margin_top` / `abs_margin`: real signal (R² ~0.04–0.16 in 2021–2025),
  driven mainly by `spread_top` — i.e. the market already knows.
- `second_half_diff`: R² negative every fold — pregame features do not
  predict the 2H drop. `starter_min`: weak/mixed.
- Logistic top win: accuracy 69–86% by season, predicted vs actual close
  (e.g. 2024 pred 81.5% actual 84.4%).

## Read

Win-first: top team is a strong win bet (77%) but a bad cover bet (47%).
The only totals hint is the +2.05 mean / 53.7% over in mismatches — before
fees/vig and not confirmed out-of-sample as a priced edge (closing-line
sample, alternate prices unknown). Hypothesis first (D-024), paper only,
forward-test before any use. Do not bet the cover on rank alone.
