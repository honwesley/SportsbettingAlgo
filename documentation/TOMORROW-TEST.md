# Tomorrow's model test — run sheet (Wesley, 2026-12-15)
Quarter-Kelly always for now. Paper only; log only when online/confirmed,
no offline fills. Live signal → enter current live price → re-evaluate
(win-first 80/20, max price 80%) before any paper take.

When Mac is back, in order:
```bash
cd ~/Documents/SportbettingAlgo
node test/live-reeval.test.js
node test/upset-stats.test.js
node test/mlp.test.js
node test/fit-aspects.test.js
node model/backtesting/hypotheses/upset-report.js
node tools/nba-picks.js
node tools/paper-nba-fitted.js
caffeinate -i node tools/record-picks.js
```
That gives totals+spread paper picks, derived ML, upset watch, live re-eval.

NN next step (after tomorrow's test, not blocking it): export a features
CSV with `season,target` + aspect columns from
`model/nn-aspects/aspects.json`, then:
```bash
node model/nn-aspects/fit-aspects.js <features.csv>
```
Walk-forward by season, 5-seed ensemble per aspect vs ridge linear on
same folds; HYP=1 only if NN beats linear OOS and directional >=52.5%.

Then Wesley pushes himself:
```bash
git add .
git commit -m "Live re-eval, upset stats, per-aspect NN fitter"
git push
```
