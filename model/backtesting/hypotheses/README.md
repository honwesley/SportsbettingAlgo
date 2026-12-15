# NBA hypotheses — one by one

The NBA model is a stack of hypotheses (200+ eventually). Each one gets:
1. A registry entry (`registry.json`): ID, falsifiable claim, mechanism, direction, inputs, population, endpoint, minimum effect, verdict rule. Frozen before testing.
2. One backtest on all available NBA data (walk-forward, no leakage), run on Wesley's Mac.
3. One tiny report: `results/hypotheses/H-NBA-NNN.md` — claim, data, result, verdict (Confirmed / Rejected / Inconclusive), what it means for the model.
Only Confirmed hypotheses enter the NBA model. Rejected stay in the registry so they are not retested silently.
Order: Wesley writes/approves hypotheses; Muse tests them one by one in ID order.
