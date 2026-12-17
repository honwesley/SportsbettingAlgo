# Quarter Pace research, 2026-12-17: Line Move, chained quarters, extreme quarters

Scripts (all re-runnable on the Mac):
- `node model/intra-game/qp-lm.js` → `results/qp-lm.md` (Line Move vs each quarter, chained Q1→Q2→Q3→Q4 models, extreme-quarter terms)
- `node model/intra-game/qp-edge-search.js` and `--smart` → `results/qp-edge-search*.md` (slice search with held-out seasons)
- `node model/intra-game/qp-ml.js` → `results/qp-ml.md` (ridge / neural net / overtime mixture rebuild)

## 1. Line Move vs each quarter
13,221 games (2016–2026); 3,548 with a walk-forward Line Move prediction (Feb 2024 on).
- Correlation of every Line Move signal (factor score, predicted move, actual move, leftover move) with Q1, Q2, Q3, Q4+OT pace and with final − close: all between −0.03 and +0.03, which is noise at these sample sizes.
- What the market did before tip (moved up or down, or "should have moved more") says nothing about how the quarters go. The close already absorbs it.

## 2. Chained quarter model (Q2 depends on Q1, Q3 on Q1+Q2, Q4/OT on all three)
Walk-forward by season, 2019–2026 (9,288 test games), with and without Line Move:
- Chain, chain + Line Move, and the current Quarter Pace model are within 0.03 points of MAE at every break. Line Move adds nothing (wins 2–5 of 8 seasons: a coin).
- Quarter-to-quarter carry is tiny: Q1→Q2 r = +0.05, Q1→Q3 +0.02, Q3→Q4 +0.05.

## 3. Extreme quarters (Wesley: "79 is a crazy pace and unsustainable")
Right about the pace, but the history says it resets to normal; it doesn't swing below normal:

| Q1 pace vs close/4 | games | rest of game vs the close's pace |
|---|---|---|
| ≤ −15 | 375 | −1.25 |
| −3 to +3 | 3,818 | +0.15 |
| +10 to +15 | 1,013 | +0.67 |
| ≥ +15 | 532 | +0.46 |

- A hot Q1 does not continue, but the rest of the game scores at the normal closing pace (slightly above it), not below. That's exactly what Quarter Pace already assumes (the "reset").
- Nonlinear "extreme quarter" terms (hinges past ±10 and ±18) made the walk-forward model **worse** (lost 7 of 8 seasons after Q1, 8 of 8 at halftime).
- So after an extreme Q1 the Under is a bet only when the live book is ABOVE the reset (banked + ¾ × close): with the line 3 points above the reset, Under hit 55–56% historically; 6 points above, 64–65%. At the reset it is 49%.

**Worked example: Lakers @ Timberwolves, 12-16.** Close 222.5, Q1 = 79 (+23.4 vs 55.6). Reset = 79 + 166.9 ≈ 245.3 after the usual shading. A book at ~245 is right on the reset, so historically that's a coin flip (49%). The game finished 239 because the remaining three quarters scored 160 vs 166.9 expected, a −7 miss that is well inside the normal ±16 spread after Q1. The Under won, but by noise, not because of a pattern we could have bet. (Our feed's 239.5 was frozen for 20 points, so the recorder never saw the 245.)

## 4. Slice search vs a proxy live line
No historical live lines exist, so slices are graded vs a proxy (the reset, or the current Quarter Pace fair, shifted so it's 50/50 overall). The real book on 39 recorded breaks sat 0.5–2.4 points from the reset, with a 3–4 point spread, so the proxy is rough.
- 2,964 slice × side tests (stage × pace, last quarter, margin, margin vs spread, favorite leading, close level, Line Move quintile, spread, and every pair), discovery 2016–22, held out 2023–26.
- Naive proxy: 48 finds vs about 15 expected by luck; 4 held up. Smart proxy (Quarter Pace fair): 15 finds vs 15 expected by luck, which is pure noise; 1 held up.
- The only slice that survived both: **after Q3, blowout (|margin| ≥ 20) and Q3 was 8–15 points under the close's quarter pace → Under.** 150 discovery breaks at 61–63%, 76 held-out at 63–66%. About one lucky survivor is expected by chance, and live books may already shade blowouts (on our recorded breaks the after-Q3 line sat 2.4 below the reset). The watcher now tags it as `research_flags: ["blowout-cold-q3-under"]` for paper tracking only.

## Bottom line
There is no backtested edge here that holds up honestly. Pregame information (Line Move included) is already in the close, and in-game quarter scores carry almost nothing beyond "reset to the close's pace". The one place money can be made is when the live book itself is off the reset: stale, slow, or extrapolating a hot quarter. Measuring that needs recorded live lines (the watcher and the Kalshi ladder now save them) for a few hundred breaks.
