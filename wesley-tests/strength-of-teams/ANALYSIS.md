# Strength of Teams — analysis (blowout analysis kept inside)

Run in VM on repo data 2026-12-15 (Wesley re-runs on Mac to confirm):
`node wesley-tests/strength-of-teams/historical.js`, min 10 pregame games, no leakage.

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


## All 9 tier combos — top / middle / bottom (under), ordered home vs away

Recorded 2026-12-15. Tiers by **pregame** current-season standings rank
(both teams ≥10 games, no leakage): **top = rank 1–8, middle = 9–22,
bottom ("under") = 23–30**. Combo is ordered **home tier vs away tier**,
so e.g. bottom vs middle (bottom at home) is separate from middle vs
bottom. Total diff = actual final total − **closing** total. Home cover =
home team covers closing spread. n total = 11,521.

| Home vs away | n | Home win | Home cover | Over | Spread (home) | Total diff | SD | Margin (home) | \|Margin\| | 2H−1H | Starter min |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| top vs top | 1,084 | 57.9% | 49.7% | 45.9% | -2.89 | -1.83 | 17.49 | +3.13 | 12.21 | -2.14 | 31.65 |
| top vs middle | 1,597 | 70.6% | 50.0% | 50.7% | -6.78 | +1.03 | 17.90 | +6.84 | 12.73 | -3.11 | 30.71 |
| top vs bottom | 732 | 83.1% | 47.5% | 52.2% | -11.74 | +1.47 | 18.53 | +11.63 | 14.61 | -2.34 | 29.36 |
| middle vs top | 1,600 | 45.4% | 50.0% | 49.3% | +1.80 | +0.07 | 17.63 | -1.56 | 11.53 | -2.73 | 30.94 |
| middle vs middle | 2,311 | 56.3% | 48.8% | 51.3% | -2.54 | +1.14 | 18.29 | +2.06 | 11.19 | -2.39 | 30.75 |
| middle vs bottom | 1,338 | 74.3% | 49.3% | 49.2% | -8.35 | +0.05 | 17.75 | +8.46 | 12.94 | -1.63 | 29.72 |
| bottom vs top | 799 | 28.0% | 52.2% | 55.1% | +7.79 | +2.58 | 17.68 | -6.94 | 11.99 | -2.21 | 30.17 |
| bottom vs middle | 1,366 | 36.8% | 47.9% | 48.9% | +4.39 | +0.29 | 18.22 | -4.65 | 12.12 | -2.82 | 30.13 |
| bottom vs bottom | 694 | 52.0% | 46.5% | 49.4% | -2.01 | +0.32 | 18.54 | +1.24 | 11.10 | -2.17 | 29.81 |

### What the 9 combos say

- **Strongest over lean: bottom (home) vs top** — over 55.1%, total diff
  **+2.58** vs closing (n=799). Combined with top vs bottom +1.47 / 52.2%
  (n=732), mismatch games lean over either venue; the pooled top8-vs-bottom8
  figure above is +2.05 / 53.7% (n=1,531). Venue split is descriptive, not
  yet a confirmed venue effect.
- **Strongest under lean: top vs top** — over only 45.9%, total diff
  **−1.83** (n=1,084). Elite-vs-elite games land under the closing total.
- Middle vs middle also leans over (+1.14, 51.3%, n=2,311, the biggest
  bucket); top vs middle +1.03 / 50.7%. Middle vs bottom (+0.05),
  middle vs top (+0.07), bottom vs middle (+0.29) and bottom vs bottom
  (+0.32) are ~flat vs closing — no totals lean there.
- **Covers are priced in everywhere:** home cover 46.5–52.2% across all 9
  combos, no combo is a cover edge on tier alone. Home win% is just the
  strength gradient (top vs bottom 83.1% home win, bottom vs top 28.0%).
- Blowout size: |margin| biggest in top vs bottom (14.61), smallest in
  bottom vs bottom (11.10) and middle vs middle (11.19). Starter minutes
  lowest in top vs bottom (29.36), highest top vs top (31.65).
- 2H−1H is negative in every combo (−1.63 to −3.11); no combo shows a
  special second-half collapse beyond the usual drop.

Hypothesis first (D-024), paper only: mismatch-over and top-vs-top-under
are leads to register/forward-test, not proven priced edges (closing-line
sample, alternate prices/fees unknown).

## Registered 2026-12-15 (draft/discovery, NOT confirmed)

- **H-NBA-1174 top vs top Under**: n=1,084, diff -1.83, Over 45.9%. Excl 2026 partial n=1,069 mean -1.65, 8/10 seasons negative.
- **H-NBA-1175 bottom home vs top Over**: n=799, diff +2.58, Over 55.1%. Excl 2026 n=780 mean +2.37, 9/10 seasons positive.
- Per-season script: `node wesley-tests/strength-of-teams/per-season-stability.js`
- Tiny reports: `model/backtesting/results/hypotheses/H-NBA-1174.md`, `H-NBA-1175.md`. Registry now 1,175, both status draft. D-024: discovery only, forward/paper confirmation required before any model use.

## True % / caps update 2026-12-15 (last-15-years closing totals)

Wesley ran `node wesley-tests/strength-of-teams/last-15-years.js`. Data only
2016-2026 (11 seasons), so "last 15 years" = all available; 2026 is partial
in reality despite script labeling it complete. Gold fees: breakeven=true%-2,
paper take=breakeven-2.

- Top vs top Under: 53.5% (580/1,084, 7 pushes), diff -1.83; take <=49.5c, breakeven <=51.5c.
- Bottom home vs top Over: 55.1% (440/799, 5 pushes), diff +2.58; take <=51.1c, breakeven <=53.1c.
- Top home vs bottom weak Over: 52.2% (382/732, 5 pushes), diff +1.47; take <=48.2c, breakeven <=50.2c.

Replaces last-5-season true% (52.0 / 55.9 / 51.4) in Mod Recommended Bets,
Strength page/model, Test Models edge label, and strategy doc. Paper/discovery only.
