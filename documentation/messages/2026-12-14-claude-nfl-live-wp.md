# NFL live win probability ("win first"), Dec 14 2026 (Claude)

Goal (Wesley): predict who WINS from any moment in a game, with a confidence %, not beat the line.

Files
- model/live/nfl-pbp-states.js: nflverse pbp -> game moments, possessions, games
- model/live/nfl-live-sim.js: drive-by-drive simulator, team drive ratings, in-game form
- model/live/nfl-live-params.json: settings picked on 2015-2020 (main = pregame line + in-game form)
- model/backtesting/nfl-live-wp.js: backtest on 2021-2026 -> results/nfl-live-wp.md/json (--tune re-picks settings, ~20 min)
- tools/live-wp-nfl.js: live win chances from ESPN for today's games (--watch every 30 s)
- test/nfl-live-wp.test.js: 12 tests

Result (2021-2026, 1,631 games): calibrated. 80-90% calls won 83%, 90-95% won 91%, 95-99% won 95%.
One call per game: start of Q4 picks the winner 82%; 80%+ calls then win 93%. At 2 min left 80%+ calls win 96.5%.
Betting every call at stand-in prices (no free live-odds archive) loses about 3%, i.e. the sportsbook cut.

Next: show it on the site (lab/phone), CFB version, log live calls next to recorded live odds.
