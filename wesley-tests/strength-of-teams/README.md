# Strength of Teams

Formerly `wesley-tests/blowout` (renamed 2026-12-15; blowout analysis kept
inside, see `ANALYSIS.md`). Machine-learning regression for mismatch games:
how blowouts affect totals, plus all 9 strength-tier combos.

**Definition (no leakage):** tiers by *pregame* current-season standings
rank (win% before tip, both teams ≥10 games played): **top = rank 1–8,
middle = 9–22, bottom ("under") = 23–30**. All 9 ordered combos
(home tier vs away tier: top_top … bottom_bottom) are reported, home-team
perspective, total diff = actual − closing total. The blowout regression
uses top-8 vs bottom-8 (rank ≤8 vs ≥23). Records/ranks use only earlier
games and update after each game.

## Run

```bash
cd ~/Documents/SportbettingAlgo
node wesley-tests/strength-of-teams/historical.js
```

Options: `--min-games 10`, `--no-write`. Writes `results.json` / `results.csv`
in this folder: 9 tier-combo distributions (overall + per-season),
category distributions, per-season top8-vs-bottom8,
walk-forward ridge folds, final coefficients.

## Model

- `historical.js` — builds pregame rows from `data/clean/nba/games.csv` +
  `model/intra-game/quarters.csv`; distributions for spread, total, margin,
  win/cover/over rates, margin buckets, halftime buckets, 2H−1H, starter
  minutes; ridge regression (λ=10, standardized on train only) walk-forward
  by season (test 2021+, train prior seasons) predicting `total_diff`,
  `margin_top`, `abs_margin`, `second_half_diff`, `starter_min`; logistic
  regression for top-team win probability.
- Features (pregame only): `winpct_diff`, `rank_diff`, `spread_top`
  (negative = top team favored), `total_line`, `home_is_top`, `rest_diff`.
- `model.js` — browser + Node `StrengthOfTeamsModel.predict({...})`
  (`BlowoutModel` alias kept) with coefficients trained on all
  top8-vs-bottom8 games; embeds the historical summary + `TIER_COMBOS`.
- GUI: `../../test-model-strength-of-teams.html` (Building Site, Mod-only, Test Models).

Paper only. Spread/total are market inputs, so this is not standalone edge
proof; see `ANALYSIS.md`.

## True % / price caps (2026-12-15)

Last-15-years closing totals via `last-15-years.js` (Wesley-run); data only
2016-2026 (11 seasons), 2026 partial in reality. Gold fees:
breakeven quoted = true% - 2, paper take = breakeven - 2.

- Top vs top Under: 53.5%, n=1,084, diff -1.83; take <=49.5c, breakeven <=51.5c.
- Bottom home vs top Over: 55.1%, n=799, diff +2.58; take <=51.1c, breakeven <=53.1c.
- Top home vs bottom weak Over: 52.2%, n=732, diff +1.47; take <=48.2c, breakeven <=50.2c.

Exported as `StrengthOfTeamsModel.PRICE_CAPS` in `model.js`. Discovery, paper only.
