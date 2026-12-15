# Team Scoring — analysis

n=11,520 (2016–2026, both teams ≥10 games, pregame season-to-date, no leakage).
Possessions not in games.csv — skipped, pace proxy only.

- Expected total mean 222.23 vs listed 222.37; gap mean −0.14, SD 6.00.
- **corr(gap, actual−closing) = −0.014** — basically zero.
- Directional hit by |gap|: ≥0 49.6%, ≥2 49.6%, ≥5 49.9%, ≥8 50.3%.
- Gap buckets: Over 48.9–52.3% everywhere, no monotonic pattern.
- Walk-forward ridge 2021–2025: MAE ≈ base, directional 49.4–51.8%.
- Listed total corr with actual 0.509 beats expected-total corr 0.412.

Plain: **the market already prices in how much teams score/allow.** Knowing
PPG/PAPG adds nothing over the listed total. No edge; do not bet this alone.
Useful only as a sanity display. Discovery only, paper/hypothesis-first (D-024).
