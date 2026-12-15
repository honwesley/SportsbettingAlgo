# The Straddle — Analysis (closing total only)

Created 2026-12-15. Wesley's idea. Closing total only — no opening series
(Wesley, 2026-12-15: "only closing total"). Paper only; no real bets.

## Question

How often does the actual final total land **within ±x points of the closing
total**, and therefore how often does it land **outside** that band
(way over OR way under, not close to the number)?

If a market prices an outside/inside band (alternate totals, band/range
props, prediction-market total ranges) wrong versus the historical
frequency, the outside bet could have edge. A standard over/under does
not pay this bet directly.

## Method

For every completed game, compute:

```
diff = actual total points − closing total
```

For each integer x = 0..60, compute the fraction of games with
`|diff| <= x`. That fraction is the within-band frequency; the
outside-band frequency is `1 − within`.

Script: `total-band-graph.js` in this folder. It writes a self-contained
`total-band-graph.html` with an inline SVG line graph, dots and a values
table at x = 0, 1, 2, 3, 5, 10, 18, 36, and prints the same fractions to
the terminal.

### Graph axes

- **x axis:** ±x points from the closing total, integer, 0 to 60.
- **y axis:** fraction of games historically landing within ±x,
  decimal 0 to 1 (not percent). Starts at 0, rises toward 1.
- Outside-band fraction at any x = `1 − y`.

## Data

Closing total only, two series:

1. **Closing total, all seasons (2016+)** — `data/clean/nba/games.csv`,
   `total_line` vs `total_points`, completed games. n = 13,221.
2. **Closing total, 2023+ sample** — `data/clean/nba/open_lines.csv`,
   `total_close`, same-book, Betfair excluded, joined to `games.csv`
   for the actual total. n = 3,018. Kept as a recent-seasons check
   against the all-seasons series.

No opening-total series in this analysis or graph.

## Known results so far

From earlier runs on 2026-12-15 (`total-band.js`, closing histogram):

- Actual − closing total, all seasons 2016–2026: **mean +0.42 pts,
  SD 18.05, n = 13,221**. Bell curve centered near zero: the closing
  line is right on average, wild per game — about 1/3 of games land
  18+ points away, some 40–60 away.
- Within-band fractions, closing total:

  | ±x | within, 2023+ (n=3,018) | within, all seasons (n=13,221) | outside, all seasons |
  |---|---|---|---|
  | 1 | 0.045 | 0.052 | 0.948 |
  | 2 | 0.088 | 0.097 | 0.903 |
  | 3 | 0.130 | 0.140 | 0.860 |
  | 5 | 0.228 | 0.227 | 0.773 |
  | 10 | 0.421 | 0.432 | 0.568 |

- Side split vs closing total is near even: over 49.9%, under 49.4%,
  push 0.7% (all seasons). Outside the band splits roughly evenly
  over-outside vs under-outside at every band tested.
- Side-prediction context (measured vs the opening total, needs a
  closing-total retest before use here): H-NBA-115 correction sign was
  correct side 55.1% at |correction| ≥ 2 (n=323), 59.2% at ≥ 2.5
  (n=147), 64.6% at ≥ 3 (n=48). The correction is a pregame signal;
  whether it predicts which side of the **closing** band a game falls
  outside on is untested.

## Interpretation

- The closing total is generally correct on average (mean diff +0.42)
  but rarely close: only ~13–14% of games land within ±3 of it, and
  ~57–58% land outside ±10. "Outside the band" is the normal outcome,
  not a rare event — so an outside bet is only good if its price is
  below the historical outside frequency (fair price = 1 − within).
- Because the band frequency is this high and stable across the
  2023+ and all-seasons samples, any edge has to come from a market
  mispricing the band, or from conditions (pace, spread, rest, missing
  players, total level) that widen/narrow the distribution — not from
  the raw base rate alone.
- This is descriptive history, not evidence of a bettable edge. Per
  D-024 it must be registered as a hypothesis and backtested at a real
  available price before entering any model. Paper only.

## Next steps

1. Wesley runs the graph script (below), pastes the terminal output,
   and Muse logs it in the Results section of this file.
2. Fair-price check: for each x, fair outside price = 1 − within
   fraction. Compare against any real band/alternate-total/range
   market price; only interesting if market price < fair − vig buffer.
3. Conditional bands vs closing total: does within/outside frequency
   change with closing total level, spread (blowout), pace, rest/B2B,
   missing players, altitude, playoffs vs regular season?
4. Side split outside the closing band, and whether the H-NBA-115
   correction predicts the outside side vs the closing total.
5. Season stability: within/outside fractions and SD by season.
6. Register as a hypothesis (D-024) before treating any result as
   evidence: idea → hypothesis → backtest → Total Model only if
   confirmed ≥52.5% at a real available price.

## Results

Run:

```bash
cd ~/Documents/SportbettingAlgo
node wesley-tests/bet-outside-totals/total-band-graph.js
open wesley-tests/bet-outside-totals/total-band-graph.html
```

### Wesley's run, 2026-12-15 (logged)

Band fractions (fraction within ±x of listed total):

```
Opening total (2023+) n=3018 ±0=0.000 ±1=0.037 ±2=0.080 ±3=0.127 ±5=0.218 ±10=0.418 ±18=0.679 ±36=0.950
Closing total, same sample (2023+) n=3018 ±0=0.000 ±1=0.045 ±2=0.088 ±3=0.130 ±5=0.228 ±10=0.421 ±18=0.693 ±36=0.959
Closing total, all seasons (2016+) n=13221 ±0=0.007 ±1=0.052 ±2=0.097 ±3=0.140 ±5=0.227 ±10=0.432 ±18=0.694 ±36=0.956
```

Opening vs closing dispersion, same sample 2023+ (`dispersion.js`, n=3,075;
diff = actual total − listed total; robust rows resist outliers):

| measure | OPEN | CLOSE | diff |
|---|---|---|---|
| mean diff | 0.49 | 0.41 | +0.09 |
| SD (outlier-sensitive) | 18.37 | 17.89 | +0.48 |
| median diff | 0.50 | 0.50 | 0.00 |
| MAD (median \|diff−median\|) | 12.00 | 12.00 | 0.00 |
| scaled MAD (1.4826×MAD ≈ SD) | 17.79 | 17.79 | 0.00 |
| Q1 | −12.50 | −12.50 | 0.00 |
| Q3 | 12.50 | 12.50 | 0.00 |
| IQR (Q3−Q1) | 25.00 | 25.00 | 0.00 |
| \|diff\| median (p50) | 12.50 | 12.50 | 0.00 |
| \|diff\| p90 | 30.50 | 29.50 | +1.00 |
| \|diff\| p95 | 36.50 | 34.50 | +2.00 |
| \|diff\| p99 | 48.50 | 47.50 | +1.00 |
| \|diff\| max | 63.5 | 64.5 | −1.0 |
| trimmed SD (drop top 1% \|diff\|, n=3,049 each) | 17.75 | 17.26 | +0.49 |
| % outside ±10 | 58.4 | 57.9 | +0.5 |
| % outside ±18 (~1 SD) | 32.5 | 30.8 | +1.7 |
| % outside ±36 (~2 SD) | 5.2 | 4.0 | +1.2 |

Paired per game: |open diff| larger in 1,454 games, |close diff| larger
in 1,220, equal 401.

Logged interpretation: the bulk of the distribution is identical for
opening and closing — MAD, scaled MAD, Q1/Q3, IQR, and median |diff|
are all exactly equal, and the band curves lie nearly on top of each
other. The opening total's higher SD (18.37 vs 17.89) is not bulk
dispersion; it is fatter tails: |diff| p90/p95/p99 are all higher for
opening, % outside ±18 is 32.5% vs 30.8% and outside ±36 is 5.2% vs
4.0%, and the SD gap persists after trimming the top 1% (17.75 vs
17.26), so it is a broad tail effect, not a few extreme outliers (max
is actually slightly higher for closing). Per game, the opening diff is
the larger miss more often (1,454 vs 1,220). Closing line movement
mainly trims tail misses; it does not narrow the typical game.

## Log-scale version

`total-band-graph-log.js` — same data/series as `total-band-graph.js`,
x axis logarithmic from 1 to 60 (ticks 1, 2, 3, 5, 10, 18, 36, 60;
±0 cannot be shown on a log axis, so it starts at x=1), y decimal 0–1.
Outputs `total-band-graph-log.html`:

```bash
node wesley-tests/bet-outside-totals/total-band-graph-log.js
open wesley-tests/bet-outside-totals/total-band-graph-log.html
```

## The Straddle — model + forward test (2026-12-15)

Named **The Straddle** (Wesley). Bet Over (listed+X) AND Under (listed−X);
wins outside the ±X band. `model.js` in this folder: fair outside prob from
the empirical closing fractions above (interpolated; Normal mean +0.42/SD 18.05
tail + side split), fair combined price = outside prob, EV vs entered alternate
prices, equal-payout split, quarter-Kelly, TAKE (edge ≥2 pts)/WATCH/PASS.
Forward test on website: **Test Model** menu → `test-models.html` →
`test-model-bet-outside.html`; entries logged in browser localStorage, exportable JSON.
Profitable only if combined alternate prices sum below fair outside prob — vig both legs is the hurdle. Paper only.
