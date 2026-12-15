# College football game table (games with an FBS team)

Built 2026-12-15 from the raw downloads. One row per game in `data/clean/`. Spread, total and moneyline columns are the share of games that have them.

| Season | Games | Finished | Playoff/bowl | Spread | Total | Moneyline |
|---|---|---|---|---|---|---|
| 2011 | 812 | 812 | 35 | 0% | 0% | 0% |
| 2012 | 840 | 840 | 35 | 0% | 0% | 0% |
| 2013 | 848 | 848 | 35 | 100% | 87% | 0% |
| 2014 | 868 | 868 | 39 | 100% | 88% | 0% |
| 2015 | 870 | 870 | 41 | 96% | 88% | 0% |
| 2016 | 873 | 873 | 41 | 99% | 87% | 0% |
| 2017 | 874 | 874 | 40 | 100% | 90% | 0% |
| 2018 | 884 | 884 | 39 | 98% | 96% | 0% |
| 2019 | 888 | 888 | 40 | 99% | 99% | 0% |
| 2020 | 568 | 568 | 26 | 100% | 100% | 0% |
| 2021 | 887 | 887 | 38 | 100% | 100% | 80% |
| 2022 | 896 | 896 | 42 | 100% | 100% | 76% |
| 2023 | 910 | 910 | 42 | 100% | 100% | 85% |
| 2024 | 920 | 919 | 46 | 98% | 98% | 90% |
| 2025 | 934 | 934 | 46 | 100% | 100% | 93% |
| 2026 | 942 | 902 | 40 | 100% | 100% | 92% |

- Source: CollegeFootballData games and lines. The table holds every division; this report counts games with at least one FBS team.
- Spread and total are the median across the books CFBD has for the game; moneyline from the first available of consensus, DraftKings, Bovada, ESPN Bet.
- 1239 games have books 3+ points apart on the spread (column line_spread_range); check those before trusting a backtest on them.
- A moneyline whose favorite disagrees with the spread's favorite (home and away swapped in the source) is dropped.
- CFBD has no lines for 2011-2012; ESPN summaries (model/ingest/espn-odds.js --sport cfb) can fill 2012.
