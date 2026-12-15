# Per-Aspect Neural Networks (preliminary, Wesley 2026-12-15)

Hypothesis (register before fitting, D-024): **H-NBA-NN**
Each game aspect gets its own small neural net; aspect outputs combine
into totals/spread/ML corrections. Per-aspect nets beat single joint fit
OOS on CLV without overfitting.

Aspects: pace, efficiency, shooting-luck, rest/schedule, missing-players,
tanking/motivation, record/upset, venue/altitude, market/timing, live-state.

## Anti-overfitting rules (hard)
1. Walk-forward only: train past seasons, test next season, never shuffle.
2. Small nets: 1 hidden layer, ≤8 units, dropout 0.2, L2 weight decay.
3. Early stopping on validation season; max epochs cap.
4. Feature count per aspect ≤12; no leakage features (pregame only).
5. Ensemble 5 seeds, average; report seed variance.
6. Compare vs fitted linear weights (H-NBA-115) OOS; NN must beat linear
   CLV on unseen season or it does not enter Total Model.
7. Confirmed ≥52.5% / positive CLV unseen; watchlist 51.5–52.5%.
8. Freeze architecture/hyperparams before final test season. No retuning
   on test.

Wait for Mac to fit on real data. Files here are preliminary scaffolding.

Update 2026-12-15 (preliminary, Mac still off): `fit-aspects.js` is now a
real walk-forward fitter, not just a scaffold — features CSV in
(`season,target` + aspect columns), 5-seed ensemble per aspect vs ridge
linear on identical folds, `results.json` + `REPORT.md` out. Synthetic
test (`test/fit-aspects.test.js`) passes; real fit waits for Mac data.
