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
