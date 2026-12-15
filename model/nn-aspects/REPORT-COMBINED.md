# H-NBA-NN combined ensemble results

Rows: 3018 · Seasons: 2023, 2024, 2025, 2026 · Test n=1675
Aspects used: efficiency, market, missing_players, motivation, pace, record_upset, rest_schedule, shooting_luck, venue
Aspects excluded (no data): live_state

NN stacked: MSE 341.37 corr 0.017 directional 50.0%
Linear:     MSE 431.74 corr -0.006 directional 51.1%
Simple avg: MSE 341.61

- NN |corr|>=1.5: n=0 win=n/a captured=n/a CLVproxy=unavailable (no close column)
- NN |corr|>=2: n=0 win=n/a captured=n/a CLVproxy=unavailable (no close column)
- NN |corr|>=2.5: n=0 win=n/a captured=n/a CLVproxy=unavailable (no close column)
- Linear |corr|>=1.5: n=1168 win=50.3% captured=-0.51pts CLVproxy=unavailable (no close column)
- Linear |corr|>=2: n=1046 win=51.5% captured=-0.21pts CLVproxy=unavailable (no close column)
- Linear |corr|>=2.5: n=965 win=52.1% captured=-0.02pts CLVproxy=unavailable (no close column)

Beats linear (MSE + thr2 win): false
Verdict: Rejected/Inconclusive, HYP=0
HYP=1 requires thr2 win>=52.5% and beats linear. Test seasons untouched;
stacking ridge trained on validation only.
