# Quarter-break edge search

Generated 2026-12-17T09:34:28.369Z by model/intra-game/qp-edge-search.js. 13221 games, 39663 breaks. Discovery 2016–2022 (26670 breaks), confirmation 2023–2026 (12993 breaks, untouched while searching).

Proxy line (naive): banked + close x quarters left / 4, shifted by the discovery-season median miss (after Q1 -0.6, halftime -1.1, after Q3 -1.3 points) so it is a 50/50 line overall. Breakeven 52.0% (52c all-in).

**2964 slice/side tests** with 80+ discovery games. At p < 0.005 (z ≥ 2.58) luck alone gives about 14.8 finds. Found: **48**.

| stage | slice | side | discovery n | disc win % | disc win % (line 1.5 worse) | held-out n | held-out win % | held-out (line 1.5 worse) | held-out ROI | survives? |
|---|---|---|---|---|---|---|---|---|---|---|
| after Q3 | lastQ8..15 & close<215 | Over | 336 | 59.8% | 51.4% | 56 | 62.5% | 54.7% | 20.2% | **yes** |
| after Q3 | lastQ-15..-8 & |m|20+ | Under | 150 | 62.7% | 54.2% | 76 | 65.8% | 57.6% | 26.5% | **yes** |
| after Q3 | lastQ-15..-8 & close225-235 | Under | 304 | 58.6% | 52.2% | 228 | 59.6% | 53.8% | 14.7% | **yes** |
| after Q3 | run<=-20 & homeVsSpread>12 | Under | 91 | 64.8% | 57.6% | 46 | 65.2% | 59.0% | 25.4% | **yes** |

Survives = held-out win % above 52% with z ≥ 1.64 on 40+ games AND still above 52% with the line 1.5 points worse.

## Base rates vs the proxy line (all seasons)

| stage | n | Under win % | Over win % |
|---|---|---|---|
| after Q1 | 13221 | 49.9% | 50.1% |
| halftime | 13221 | 49.4% | 50.6% |
| after Q3 | 13221 | 50.4% | 49.6% |

Showing only finds that survive the held-out test (4 of 48); --all lists every find.

