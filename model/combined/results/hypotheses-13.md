# Muse's 13 hypotheses, re-tested one at a time

Run 2026-12-16T10:12Z by `model/combined/hypotheses-13.js`. 13232 completed NBA games 2016-17 to 2026-27; opening lines only from 2023-24 on.

Breakeven: 52.4% at -110, 52.0% for a 50c Robinhood Gold contract (2c fees). ROI columns are per bet at those prices.

| ID | Rule | Bets at close | Win % at close (95% CI) | ROI -110 | ROI RH 50c | Seasons above 52.4% | Bets at open | Win % at open | CLV pts (95% CI) | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| H-NBA-001 | Opening totals are soft: prior-weight correction (|c|>=1.5) points the right way | 3616 | 49.5% (47.9%-51.2%) | -5.4% | -4.8% | 2/11 | 585 | 50.6% | +0.71 (+0.43 to +0.99) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
| H-NBA-001b | Literal reading: bet the direction the total moved (open to close), at the close | 2649 | 51.2% (49.2%-53.1%) | -2.3% | -1.6% | 1/4 | 0 | - | - | No edge found |
| H-NBA-011 | Faster expected pace -> Over (|0.3*pace_dev|>=0.5) | 7304 | 49.9% (48.7%-51.0%) | -4.8% | -4.1% | 1/11 | 1523 | 51.9% | +0.41 (+0.24 to +0.58) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
| H-NBA-012 | Efficient offenses -> Over (efficiency total 10+ pts off the line) | 1333 | 50.8% (48.1%-53.5%) | -3.0% | -2.3% | 4/11 | 227 | 61.7% | +1.37 (+0.95 to +1.79) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
| H-NBA-013 | Back-to-back team(s) -> Under | 3538 | 48.5% (46.9%-50.1%) | -7.4% | -6.7% | 0/11 | 817 | 50.1% | +0.24 (-0.02 to +0.49) | No edge found |
| H-NBA-014 | Hot recent 3pt shooting regresses -> Under (|0.15*luck3_sum|>=0.5) | 3593 | 51.8% (50.2%-53.4%) | -1.1% | -0.4% | 5/11 | 724 | 50.1% | +0.25 (+0.00 to +0.49) | Weak CLV vs open, no edge at the close |
| H-NBA-018 | Missing regulars -> Under (missing_sum>=1.67)  [box-score DNP: not known at the open] | 599 | 46.4% (42.4%-50.4%) | -11.4% | -10.7% | 3/10 | 77 | 40.3% | +1.03 (+0.08 to +1.97) | LEAK: uses who actually sat (box score). Not usable at the open; at the close the market already has it |
| H-NBA-019 | Tanking team(s) -> Over | 1268 | 52.8% (50.0%-55.5%) | 0.7% | 1.5% | 7/10 | 334 | 56.3% | +0.62 (+0.26 to +0.98) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
| H-NBA-023 | Extra rest in playoffs -> Over (both teams 2+ days rest) | 334 | 47.6% (42.2%-53.0%) | -9.1% | -8.5% | 2/10 | 83 | 43.4% | -0.05 (-0.60 to +0.50) | No edge found |
| H-NBA-023s | Registry version: playoff rest advantage covers (bet the more-rested team) | 100 | 58.0% (48.3%-67.7%) | 10.7% | 11.5% | 4/6 | 30 | 56.7% | +0.13 (-0.48 to +0.75) | No edge found |
| H-NBA-108 | Team on 8+ game losing streak covers | 465 | 52.3% (47.7%-56.8%) | -0.2% | 0.5% | 7/11 | 136 | 60.3% | +0.01 (-0.27 to +0.30) | No edge found |
| H-NBA-109 | Fade a team on an 8+ game win streak | 359 | 52.9% (47.8%-58.1%) | 1.0% | 1.8% | 5/10 | 106 | 53.8% | -0.03 (-0.46 to +0.40) | No edge found |
| H-NBA-110 | Altitude (DEN/UTA) with visitor on a back-to-back -> Over | 157 | 50.3% (42.5%-58.1%) | -3.9% | -3.2% | 4/10 | 31 | 58.1% | -0.48 (-1.64 to +0.68) | No edge found |
| H-NBA-115 | Fitted totals correction (|c|>=2), walk-forward ridge | 145 | 49.7% (41.5%-57.8%) | -5.2% | -4.5% | 0/1 | 145 | 53.8% | +1.17 (+0.70 to +1.65) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
| H-NBA-115x | Same, WITHOUT missing_sum (what you could know at the open) | 143 | 53.8% (45.7%-62.0%) | 2.8% | 3.6% | 1/1 | 142 | 57.0% | +1.18 (+0.71 to +1.64) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
| H-NBA-1153 | Fitted spread correction (|c|>=1), walk-forward ridge | 88 | 50.0% (39.6%-60.4%) | -4.5% | -3.8% | 0/2 | 83 | 57.8% | +1.17 (+0.69 to +1.64) | Real CLV vs open, no proven edge at the close: only bettable at/near the opener |
