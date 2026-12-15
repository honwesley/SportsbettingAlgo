# NBA hypotheses — accumulated report

One section per hypothesis, in ID order. Only Confirmed (HYPnnn=1) enter the model.

| ID | In plain words | Verdict |
|---|---|---|
| H-NBA-001 | Our totals formula spots when the opening total is wrong; the line moves our way by tip-off. | confirmed |
| H-NBA-002 | A team that rested 2+ more days than its opponent covers the spread more often. | draft |
| H-NBA-003 | Teams playing their second game in two nights score less; games go under. | draft |
| H-NBA-004 | How two teams' speeds combine predicts game pace better than just averaging them. | draft |
| H-NBA-005 | Some arenas help the home team more than others; one league-wide home edge is too crude. | draft |
| H-NBA-006 | Our live win % is too confident early in games, even after the calibration patch. | draft |
| H-NBA-007 | When a star is ruled out, the opening line does not move enough. | draft |
| H-NBA-008 | Teams shooting unusually hot from three cool off; bet against them. | draft |
| H-NBA-009 | Teams that just blew someone out come out flat next game. | draft |
| H-NBA-010 | Opening totals are set too low when both teams play fast. | draft |
| H-NBA-011 | Faster-than-average matchups go over the opening total | registered |
| H-NBA-012 | Offensive efficiency above what the total implies pushes the total up | registered |
| H-NBA-013 | Back-to-back teams drag the total down | registered |
| H-NBA-014 | Recent hot 3-point shooting cools off; total comes down | registered |
| H-NBA-015 | Recent over/under trend slightly reverses | registered |
| H-NBA-016 | High free-throw-rate teams push the total up | registered |
| H-NBA-017 | Altitude games (Denver/Utah) score more than the open expects | registered |
| H-NBA-018 | Regulars sitting out drag the total down | registered |
| H-NBA-019 | Tanking teams leak points; total goes up | registered |

---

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

---

# H-NBA-002 — Rest advantage moves the spread

Not tested yet. Status: draft.

---

# H-NBA-003 — Back-to-back teams score less

Not tested yet. Status: draft.

---

# H-NBA-004 — Pace interaction beats pace sum

Not tested yet. Status: draft.

---

# H-NBA-005 — Home advantage is team-specific

Not tested yet. Status: draft.

---

# H-NBA-006 — Live model is overconfident early

Not tested yet. Status: draft.

---

# H-NBA-007 — Star absence is underpriced at the open

Not tested yet. Status: draft.

---

# H-NBA-008 — Three-point variance regresses

Not tested yet. Status: draft.

---

# H-NBA-009 — Blowout yesterday, flat today

Not tested yet. Status: draft.

---

# H-NBA-010 — Totals open soft on high-pace matchups

Not tested yet. Status: draft.

---

# H-NBA-011 — Single feature: pace_dev (H-NBA-001 weight 0.3)

**Claim:** pace_dev alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.150** (95% CI 0.099 to 0.201); when its contribution was >= 0.5 pts (1523 bets), mean CLV 0.41 pts.

**Verdict: Confirmed.**
Ingredient points the right way; weight size is a separate hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-012 — Single feature: eff_total_gap (H-NBA-001 weight 0.05)

**Claim:** eff_total_gap alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.122** (95% CI 0.100 to 0.144); when its contribution was >= 0.5 pts (227 bets), mean CLV 1.37 pts.

**Verdict: Confirmed.**
Ingredient points the right way; weight size is a separate hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-013 — Single feature: b2b_count (H-NBA-001 weight -0.4)

**Claim:** b2b_count alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.411** (95% CI 0.194 to 0.628); when its contribution was >= 0.5 pts (152 bets), mean CLV 0.64 pts.

**Verdict: Confirmed.**
Ingredient points the right way; weight size is a separate hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-014 — Single feature: luck3_sum (H-NBA-001 weight -0.15)

**Claim:** luck3_sum alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.052** (95% CI 0.010 to 0.094); when its contribution was >= 0.5 pts (724 bets), mean CLV 0.25 pts.

**Verdict: Confirmed.**
Ingredient points the right way; weight size is a separate hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-015 — Single feature: ou10_sum (H-NBA-001 weight -0.05)

**Claim:** ou10_sum alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **-0.040** (95% CI -0.055 to -0.026); when its contribution was >= 0.5 pts (688 bets), mean CLV -0.64 pts.

**Verdict: Rejected.**
Ingredient points the wrong way or not at all; candidate to drop or flip in a new hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-016 — Single feature: ftr_sum_z (H-NBA-001 weight 0.2)

**Claim:** ftr_sum_z alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.112** (95% CI -0.046 to 0.271); when its contribution was >= 0.5 pts (11 bets), mean CLV -0.73 pts.

**Verdict: Inconclusive.**
Cannot tell yet; ingredient stays unproven.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-017 — Single feature: alt_game (H-NBA-001 weight 0.3)

**Claim:** alt_game alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.235** (95% CI -0.260 to 0.729); when its contribution was >= 0.5 pts (0 bets), mean CLV 0.00 pts.

**Verdict: Inconclusive.**
Cannot tell yet; ingredient stays unproven.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-018 — Single feature: missing_sum (H-NBA-001 weight -0.3)

**Claim:** missing_sum alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.517** (95% CI 0.270 to 0.763); when its contribution was >= 0.5 pts (79 bets), mean CLV 1.00 pts.

**Verdict: Confirmed.**
Ingredient points the right way; weight size is a separate hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

---

# H-NBA-019 — Single feature: tank_sum (H-NBA-001 weight 0.5)

**Claim:** tank_sum alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).
**Data:** 3018 games with opening+closing totals (2023–2026).
**Result:** slope **0.486** (95% CI 0.152 to 0.821); when its contribution was >= 0.5 pts (334 bets), mean CLV 0.62 pts.

**Verdict: Confirmed.**
Ingredient points the right way; weight size is a separate hypothesis.

Run 2026-12-15T01:27Z by model/backtesting/hypotheses/h-nba-features.js

