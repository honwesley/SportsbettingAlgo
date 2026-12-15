# H-NBA-001 — Prior-weight totals correction beats the opening total

**Claim:** bet the unfitted prior-weight correction at the opening total when |correction| >= 2; it predicts open-to-close movement (mean CLV > 0).
**Data:** 3018 NBA games with a same-book opening+closing total (ESPN core odds, Betfair and >10-pt moves excluded); 261 bets.
**Result:** mean CLV **0.93 pts** (95% CI 0.52 to 1.33), CLV > 0 on 51% of bets, win rate at the open 52.9%.

By season:

- 2023: n=14, mean CLV -0.57
- 2024: n=90, mean CLV 1.76
- 2025: n=132, mean CLV 0.39
- 2026: n=25, mean CLV 1.64

**All seasons vs the closing line:** 13221 games (2016–2026); bets at |correction| >= 2: 2063, win rate 49.2% (52.4% breaks even at -110). Opening-line CLV above is the primary endpoint because opens only exist from 2023-24; this closing-line check covers every season.

Every season (closing line):

- 2016: 1309 games, 170 bets, win rate 50.3%
- 2017: 1312 games, 401 bets, win rate 45.3%
- 2018: 1312 games, 624 bets, win rate 49.1%
- 2019: 1143 games, 135 bets, win rate 48.1%
- 2020: 1171 games, 117 bets, win rate 49.1%
- 2021: 1323 games, 96 bets, win rate 54.2%
- 2022: 1320 games, 165 bets, win rate 54.5%
- 2023: 1319 games, 109 bets, win rate 46.8%
- 2024: 1321 games, 91 bets, win rate 50.5%
- 2025: 1321 games, 136 bets, win rate 51.5%
- 2026: 370 games, 19 bets, win rate 52.6%

**Verdict: Confirmed.** Bar was mean CLV >= 0.3 with CI excluding 0 (Confirmed) or CI entirely <= 0 (Rejected).
Enters the NBA model as a component; paper-track live before any edge claim.

Run 2026-12-15T01:17Z by model/backtesting/hypotheses/h-nba-001.js
