# Game table contract

Every league gets one game table, `data/clean/<sport>/games.csv`, with exactly the columns below. The builders in `model/build/` write it from the raw downloads, and `model/build/common.js` holds the column list (`COLS`).

**The one rule:** a column is either PREGAME (known before kickoff) or RESULT (known only after the game). A model may use PREGAME columns of the game it predicts. It may use RESULT columns only from games whose kickoff is strictly earlier. `pregame(row)` strips the result columns. `features.js` builds features from earlier games only. `test/leakage.test.js` checks this by changing every later result and confirming that no earlier feature moves.

| Column | Kind | Meaning |
|---|---|---|
| game_id | pregame | `<sport>:<source id>` (nflverse game_id, CFBD game id, ...) |
| sport, season, week, season_type | pregame | season = the year it starts; season_type `regular` or `postseason` |
| kickoff_utc | pregame | `YYYY-MM-DDTHH:MMZ` |
| home_team, away_team, home_id, away_id | pregame | the source's names and ids; for a neutral site, "home" is the source's designated home team |
| neutral | pregame | true at a neutral site |
| home_group, away_group | pregame | conference (college); empty for pro leagues |
| home_level, away_level | pregame | `nfl`, `fbs`, `fcs`, `ii`, `iii`, ... |
| spread_home | pregame | the home team's line as a sportsbook shows it: −3 means home is favored by 3 |
| total_line | pregame | over/under |
| ml_home, ml_away | pregame | American odds |
| line_source, line_books, line_spread_range | pregame | where the line came from, how many books, and how far apart their spreads were |
| completed | result | the game is final |
| home_score, away_score, margin_home, total_points | result | margin_home = home − away |
| home_cover, went_over | result | 1, 0 or `push`, against spread_home and total_line |

## What the lines are

- **NFL:** nflverse's closing line (no book named). 2011 to now: every game.
- **College football:** CollegeFootballData's stored line per book. The table uses the median spread and total across books, so one stale book can't move it, plus the moneyline from the first book that has one. This is usually the close, but CFBD doesn't promise that. There are no lines for 2011–12, and moneylines start around 2021.
- A line is only "closing" if the source says so. Closing-line value (CLV) work needs opening and closing lines from the live odds log (`tools/live-odds.js`), not from these tables.

## Known leakage traps in the raw data (never copy these into a table)

- CFBD games: `homePostgameWinProbability`, `homePostgameElo`, `excitementIndex`. (`homePregameElo` is pregame and fine.)
- CFBD season ratings (`sp`, `elo`, `srs`, `fpi` files) are end-of-season. Using them for the same season's games leaks the future. Use the previous season's ratings, or build ratings week by week.
- nflverse pbp has `result`, `total` and win-probability columns computed with the final score.
- Season averages of any stat must stop before the game, not at season end.
