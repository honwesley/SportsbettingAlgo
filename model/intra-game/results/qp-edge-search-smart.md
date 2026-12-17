# Quarter-break edge search

Generated 2026-12-17T09:35:40.231Z by model/intra-game/qp-edge-search.js. 13221 games, 39663 breaks. Discovery 2016–2022 (26670 breaks), confirmation 2023–2026 (12993 breaks, untouched while searching).

Proxy line (smart): the current Quarter Pace fair total, shifted by the discovery-season median miss (after Q1 0.6, halftime 0.5, after Q3 0.5 points) so it is a 50/50 line overall. Breakeven 52.0% (52c all-in).

**2964 slice/side tests** with 80+ discovery games. At p < 0.005 (z ≥ 2.58) luck alone gives about 14.8 finds. Found: **15**.

| stage | slice | side | discovery n | disc win % | disc win % (line 1.5 worse) | held-out n | held-out win % | held-out (line 1.5 worse) | held-out ROI | survives? |
|---|---|---|---|---|---|---|---|---|---|---|
| after Q3 | lastQ-15..-8 & |m|20+ | Under | 150 | 60.7% | 52.5% | 76 | 63.2% | 52.8% | 21.5% | **yes** |

Survives = held-out win % above 52% with z ≥ 1.64 on 40+ games AND still above 52% with the line 1.5 points worse.

## Base rates vs the proxy line (all seasons)

| stage | n | Under win % | Over win % |
|---|---|---|---|
| after Q1 | 13221 | 49.7% | 50.3% |
| halftime | 13221 | 49.3% | 50.7% |
| after Q3 | 13221 | 50.1% | 49.9% |

Showing only finds that survive the held-out test (1 of 15); --all lists every find.

