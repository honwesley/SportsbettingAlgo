# Quarter Pace ML rebuild — walk-forward results

Generated 2026-12-17T09:22:42.790Z by model/intra-game/qp-ml.js. 13254 games with quarters and a closing total; test seasons 2019–2026 (each trained only on earlier seasons).

## afterQ1 (n=9321 test games)

| model | MAE | RMSE | log loss | Brier | z-SD (1.00 = calibrated spread) | seasons beating current: MAE | seasons beating current: log loss |
|---|---|---|---|---|---|---|---|
| current | 12.54 | 15.92 | 0.6921 | 0.2495 | 1.07 | - | - |
| current_sd | 12.54 | 15.92 | 0.6919 | 0.2494 | 1.00 | 0/8 | 7/8 |
| reset | 12.55 | 15.90 | 0.6923 | 0.2496 | 1.00 | 5/8 | 5/8 |
| ridge | 12.54 | 15.88 | 0.6914 | 0.2491 | 1.00 | 6/8 | 5/8 |
| net | 12.53 | 15.89 | 0.6914 | 0.2491 | 1.00 | 5/8 | 5/8 |
| mix | 12.54 | 15.90 | 0.6915 | 0.2492 | 1.00 | 4/8 | 6/8 |

Gain of the best fitted model over current: MAE 0.006 points. Winner (must beat current on log loss overall and in 75%+ of seasons, MAE within 0.02): **mix**

## halftime (n=9321 test games)

| model | MAE | RMSE | log loss | Brier | z-SD (1.00 = calibrated spread) | seasons beating current: MAE | seasons beating current: log loss |
|---|---|---|---|---|---|---|---|
| current | 10.61 | 13.59 | 0.6910 | 0.2489 | 1.09 | - | - |
| current_sd | 10.61 | 13.59 | 0.6904 | 0.2486 | 1.00 | 0/8 | 7/8 |
| reset | 10.60 | 13.54 | 0.6901 | 0.2485 | 1.00 | 4/8 | 5/8 |
| ridge | 10.60 | 13.54 | 0.6898 | 0.2484 | 1.00 | 3/8 | 5/8 |
| net | 10.60 | 13.56 | 0.6899 | 0.2484 | 1.00 | 3/8 | 5/8 |
| mix | 10.61 | 13.58 | 0.6904 | 0.2486 | 1.00 | 4/8 | 3/8 |

Gain of the best fitted model over current: MAE 0.013 points. Winner (must beat current on log loss overall and in 75%+ of seasons, MAE within 0.02): **current**

## afterQ3 (n=9321 test games)

| model | MAE | RMSE | log loss | Brier | z-SD (1.00 = calibrated spread) | seasons beating current: MAE | seasons beating current: log loss |
|---|---|---|---|---|---|---|---|
| current | 7.81 | 10.34 | 0.6790 | 0.2429 | 1.17 | - | - |
| current_sd | 7.81 | 10.34 | 0.6781 | 0.2425 | 0.98 | 0/8 | 5/8 |
| reset | 7.89 | 10.29 | 0.6844 | 0.2456 | 0.98 | 0/8 | 2/8 |
| ridge | 7.85 | 10.27 | 0.6812 | 0.2441 | 0.99 | 3/8 | 3/8 |
| net | 7.85 | 10.27 | 0.6812 | 0.2441 | 0.99 | 3/8 | 3/8 |
| mix | 7.81 | 10.29 | 0.6778 | 0.2424 | 0.99 | 3/8 | 4/8 |

Gain of the best fitted model over current: MAE 0.003 points. Winner (must beat current on log loss overall and in 75%+ of seasons, MAE within 0.02): **current**

## Against the real live line at recorded breaks

37 clean breaks with a live line and a final score (2026-12-15, 2026-12-16). Models trained only on games before 2026-12-15.

| model | Brier raw | Brier shrunk (0.30) | coin | paper bets | won | ROI after fee |
|---|---|---|---|---|---|---|
| current | 0.261 | 0.251 | 0.250 | 1 | 0 | -100.0% |
| current_sd | 0.259 | 0.251 | 0.250 | 0 | 0 | - |
| reset | 0.260 | 0.251 | 0.250 | 0 | 0 | - |
| ridge | 0.265 | 0.252 | 0.250 | 0 | 0 | - |
| net | 0.264 | 0.252 | 0.250 | 0 | 0 | - |
| mix | 0.263 | 0.251 | 0.250 | 1 | 0 | -100.0% |

With this few breaks one or two results swing the ROI by 10+ points; it is not evidence of an edge either way.

## Decision (2026-12-17)

- Every fitted model (ridge, neural net, regulation + overtime mixture) lands within 0.01-0.04 points of MAE of the hand-set model. In-game score state beyond the closing total carries almost no extra information about the rest of the game; this is the ceiling for quarter scores + closing line.
- The hand-set coefficients were themselves fit on all of these games, so "current" is flattered here; the fitted models still could not beat it by a margin worth switching for.
- The one consistent fix: the old spreads (14.9 / 12.44 / 8.8) were too narrow (z-SD 1.07 / 1.09 / 1.17), so every probability was overconfident. Widening them (current_sd) wins log loss in 7/8, 7/8 and 5/8 seasons. Applied to js/core/quarter-pace.js: 15.9 / 13.5 / 10.3.
- Against real live lines the models are all a coin flip. Any edge has to come from the market being slow or wrong at a break (stale lines, alt strikes), not from a better scoring forecast.

