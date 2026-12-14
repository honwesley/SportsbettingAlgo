# Claude: free downloaders for NBA, college basketball, NHL, MLB and ESPN lines (Dec 13, 2026)

## Completed
Files added:
- `model/ingest/cli.js`: shared command-line flags and the closing summary.
- `model/ingest/hoopr.js`: sportsdataverse (hoopR) parquet releases, NBA and men's college basketball, pbp / player_box / team_box / schedule, season = year it ends, 2012 to now. Checks the PAR1 header.
- `model/ingest/nhl.js`: api-web.nhle.com weekly schedule, then gamecenter play-by-play and api.nhle.com shift charts for every finished regular-season and playoff game (gzipped JSON); MoneyPuck `shots_<year>.zip`. Season = year it starts.
- `model/ingest/retrosheet.js`: `events/<y>eve.zip`, `events/<y>post.zip`, `gamelogs/gl<y>.zip`, 2011 to now. Links checked on retrosheet.org Dec 13; 2026 is already published.
- `model/ingest/espn-odds.js`: ESPN month scoreboards, then the summary of each finished game (gzipped). `lines()` pulls the pickcenter spread / total / moneylines.
- `test/ingest-sources.test.js`: all four against a local fake server.

Files changed:
- `model/ingest/fetch.js`: new `check(buf)` option (rejects a body that isn't the expected file type, no retry) and `gzip` option (stores the body gzipped; checksum is of the stored bytes).
- `model/README.md`, `README.md`, `messages/README.md`: list the new downloaders.

## Checked
- hoopR: full NBA 2012-2027 and college 2026-2027 downloaded in Claude's cloud container. Every finished NBA game 2012-2026 has a box score and nearly all have play-by-play (about 476k-642k plays a season).
- ESPN pickcenter, one game per league per season: lines from about 2016 for NBA / college basketball / MLB, 2012 for NFL / college football, 2020 for NHL.
- NHL play-by-play for game 2011020001 opened fine in a browser. NHL, MoneyPuck and Retrosheet are blocked from Claude's container, so those three were only tested against the fake server. The first real run on Wesley's Mac is their first real test.

## Not done / proposals
- No coverage reports yet for these sources. hoopR files are parquet, which Node can't read without a dependency.
- Nothing is normalized into one game table yet. Next step: Phase 1 data contracts and leakage tests, joining each source's games to the ESPN lines.
- College football and college basketball from CollegeFootballData need Wesley's free key, read from a gitignored local file.

## Added Dec 14
- `model/ingest/keys.js` and `test/keys.test.js`: key loader for CollegeFootballData. Key in `~/.sports-algo/cfbd.key` (outside the repo) or env `CFBD_API_KEY`; never printed. `check cfbd` calls `/info` for tier and calls left. `model/README.md` lists it.
- `model/ingest/cfbd.js` and `test/cfbd.test.js`: CollegeFootballData downloader. 14 season files a season plus play-by-play per calendar week, about 500 calls for 2011-2026. Reads `/info` first and keeps 20 calls spare; stops on 401/403/429. Season ratings (SP+, Elo, SRS, FPI) are end-of-season: leakage risk, flagged in the file. `keys.js` now reads `/info` in camelCase. Tested against a fake server only (CFBD is blocked from Claude's container).
