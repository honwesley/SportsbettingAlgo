# NBA game table

Built 2026-12-17 from the raw downloads. One row per game in `data/clean/`. Spread, total and moneyline columns are the share of games that have them.

| Season | Games | Finished | Playoff/bowl | Spread | Total | Moneyline |
|---|---|---|---|---|---|---|
| 2016 | 1309 | 1309 | 79 | 100% | 100% | 100% |
| 2017 | 1312 | 1312 | 82 | 100% | 100% | 100% |
| 2018 | 1312 | 1312 | 82 | 100% | 100% | 100% |
| 2019 | 1143 | 1143 | 84 | 100% | 100% | 100% |
| 2020 | 1171 | 1171 | 91 | 100% | 100% | 100% |
| 2021 | 1323 | 1323 | 93 | 100% | 100% | 100% |
| 2022 | 1320 | 1320 | 90 | 100% | 100% | 100% |
| 2023 | 1319 | 1319 | 88 | 100% | 100% | 0% |
| 2024 | 1321 | 1321 | 90 | 100% | 100% | 0% |
| 2025 | 1322 | 1322 | 91 | 100% | 100% | 81% |
| 2026 | 396 | 396 | 0 | 100% | 100% | 100% |

- Source: ESPN game summaries (`model/ingest/espn-odds.js --sport nba`). Line = median of the pickcenter providers (consensus, numberFire, TeamRankings; a sportsbook in later seasons), taken near tip-off, so treat it as about the close. Where a summary has none (2023-24, 2024-25), the line comes from ESPN's core odds records (`model/ingest/espn-core-odds.js --sport nba`), which also give opening lines (`open_lines.csv`).
- Spread is the home line, negative = home favored; the sign comes from the favorite named in the line text.
- Preseason, All-Star and exhibition games are left out. Play-in games count as postseason. Season = the year it starts (2019 = 2019-20, with the Orlando bubble games at a neutral site).
