# Strength of Teams

**Classification: Pregame strategy.**

Plain takeaway: the misprice only shows up when a **top team** is involved.

## Misprice scenarios

- **Top vs top: bet Under (paper).** Two great teams score less than the market expects. Actual total averaged **-1.83 points vs the closing total**, Over only 45.9% (n=1,084).
- **Bottom home vs top: bet Over (paper).** A blowout scores more than normal. Actual total averaged **+2.58 points vs closing**, Over 55.1% (n=799).
- **Top vs bottom overall: Over lean.** Actual total averaged **+2.05 points vs closing**, Over 53.7% (n=1,531). Top team wins 77.3% but covers only 47.0% — the winner/spread is priced in, the total maybe is not.

## Everything else is fair

- Top vs middle, middle vs top, middle vs middle, middle vs bottom, bottom vs middle, bottom vs bottom: total diff about 0 to +1.1 points, Over 49-52%. No bet. That is noise.
- Covers are 46.5-52.2% in every combo. No spread edge anywhere.

## Home court

- Bottom **home** vs top: +2.58. Top **home** vs bottom: +1.47.
- Home seems to add about 1 point to the Over lean, but that difference may be noise. Do not over-trust it yet.

## Stable every year

- Top vs top was negative in **8 of 10 seasons**.
- Bottom home vs top was positive in **9 of 10 seasons**.
- No clear trend up toward 2026. Roughly the same effect every year; 2026 is a partial season, small sample.

## Definitions

- Top = pregame standings rank 1-8, middle = 9-22, bottom/under = 23-30. Rank uses win% before tip, both teams at least 10 games played. No leakage.
- Total diff = actual final total minus closing total.

## Status

- Registered as **H-NBA-1174** (top vs top Under) and **H-NBA-1175** (bottom home vs top Over). Both **draft / discovery only** (D-024), not confirmed.
- **Paper only.** Single leg, low frequency, price at most 80%, quarter-Kelly, Gold fees counted. Needs fresh forward confirmation before it enters the Total Model.
- Data/code: `../wesley-tests/strength-of-teams/` (historical.js, ANALYSIS.md, per-season-stability.js). GUI: `../test-model-strength-of-teams.html` (Mod only).
