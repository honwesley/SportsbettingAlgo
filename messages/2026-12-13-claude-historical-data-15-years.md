# Task for Claude: collect and validate fifteen years of historical sports data

Date written: 2026-12-13 (America/Los_Angeles)

## Objective

Build a reproducible, resumable historical-data pipeline covering the most recent fifteen years for every modeled Sports Algo league:

- NBA
- men's college basketball (CBB)
- NFL
- college football (CFB)
- NHL
- MLB
- MMA (UFC, PFL, and other supported promotions)
- Formula 1 as a separate non-betting dataset unless an odds archive is approved

The dataset must support moneylines, spreads/handicaps, totals, team totals, period markets, alternate lines, player props, live-state replay, participants, injuries, substitutions, and workload modeling.

Do not claim that “all data” is available from one source. Build a coverage inventory first, preserve provenance, and explicitly report unavailable years, fields, and markets.

## Season scope

Use sports seasons rather than a blind calendar cutoff:

```text
NBA: 2011-12 through 2025-26 completed seasons, plus 2026-27 partial
CBB: 2011-12 through 2025-26 completed seasons, plus 2026-27 partial
NFL: 2011 through 2026
CFB: 2011 through 2026
NHL: 2011-12 through 2025-26 completed seasons, plus 2026-27 partial
MLB: 2012 through 2026
MMA: 2012-01-01 through 2026-12-13
F1: 2012 through 2026
```

Preserve preseason, regular season, postseason, tournament, bowl, and exhibition labels. Ingestion must not silently mix or discard them.

## Required operating rules

1. Read these first:
   - `model/backtesting/MODEL_BACKTESTING_PLAN.md`
   - `model/backtesting/NBA_MODEL_SPEC.md`
   - `model/backtesting/SPORT_MODEL_SPECIFICATIONS.md`
   - `messages/2026-12-13-codex-backtesting-handoff.md`
2. Do not modify the production website model during collection.
3. Put pipeline code and schemas in a new `modeling/` package.
4. Put downloaded data beneath gitignored `data/` directories.
5. Never commit keys, tokens, account data, or licensed raw datasets.
6. Do not purchase a subscription, accept paid terms, scrape behind authentication, or bypass rate limits without explicit approval.
7. Follow source terms, robots policies, licensing, and rate limits.
8. Prefer official bulk downloads or documented APIs to scraping HTML.
9. Make every download resumable and idempotent.
10. Preserve raw responses before normalization.
11. Record source, request, time, and checksum for every artifact.
12. Never backfill an earlier timestamp with information published later.
13. Write progress and final coverage reports into `messages/`.

## First deliverable: source and coverage inventory

Before bulk download, create:

```text
modeling/source_inventory.yaml
messages/YYYY-MM-DD-claude-data-source-inventory.md
```

For every sport and dataset family, record:

```text
source name and URL
official / community / commercial classification
terms/license summary and attribution requirements
documented season/date coverage
observed coverage from a small probe
update cadence
authentication and rate limit
estimated request count and storage size
stable identifiers
timestamp semantics
known missing fields or eras
whether bulk download exists
whether commercial approval is required
```

Inventory these dataset families:

```text
schedules and final results
play-by-play/events
box scores
rosters and stable player IDs
starting lineups / players participating
substitutions/shifts/snaps/participation
injuries and availability with publication timestamps
team/player season and rolling statistics
weather/venue/officials
pregame opening and closing odds
timestamped live odds
alternate/period markets
player prop lines, prices, movement, and settlement
```

If a source cannot provide fifteen years, record exact coverage and continue with the strongest lawful combination. Never manufacture missing historical odds.

## Candidate sources to investigate

These are candidates, not blanket authorization or guarantees.

### Shared/current project

- ESPN scoreboard, summary, odds, standings, and event feeds already used by Sports Algo.
- Future local `LiveOdds/*.jsonl(.gz)` and `Logs/snapshots/*.jsonl` archives.

ESPN's public endpoints are not a promised archival contract. Cache raw responses, throttle requests, and report gaps.

### NFL

- [nflverse play-by-play and update schedule](https://nflreadr.nflverse.com/articles/nflverse_data_schedule.html)
- nflverse games, rosters, player statistics, and participation where available
- official/ESPN feeds for reconciliation

### CFB

- CollegeFootballData/cfbfastR for games, plays, drives, lines, teams, rosters, ratings, recruiting, and weather where available
- ESPN for reconciliation and missing fields

### NBA

- NBA Stats/live-data endpoints or maintained wrappers such as hoopR/nba_api, after checking terms and rate behavior
- ESPN schedules, results, odds, play-by-play, and box data where available
- a licensed odds archive for historical props or live quotes when required

### CBB

- [College Basketball Data availability](https://api.collegebasketballdata.com/data-availability)
- hoopR and ESPN where permitted and necessary

### NHL

- NHL public gamecenter/play-by-play endpoints
- [MoneyPuck](https://www.moneypuck.com/about.htm) historical shot data
- ESPN odds and reconciliation

### MLB

- [pybaseball Statcast documentation](https://github.com/jldbc/pybaseball/blob/master/docs/statcast.md) and Baseball Savant fields
- MLB Stats API, Retrosheet, and Chadwick identifiers where appropriate
- ESPN odds and reconciliation

### MMA

- ESPN UFC/PFL/other feeds already parsed by the project
- licensed or lawful public fight statistics for striking, grappling, position, and round data
- commercial historical odds/props archive if needed

### F1

- Ergast/Jolpica historical results
- OpenF1 for supported session/telemetry eras
- official FIA classifications where lawful
- licensed odds archive for betting evaluation

## Historical odds and props: mandatory reality check

Historical game odds—and especially player props—are the likely paid-data bottleneck. Coverage often begins much later than fifteen years and varies by book and market.

Before recommending any commercial product:

1. Query its coverage endpoint or request a sample.
2. Verify years, books, markets, timestamp frequency, and timezones.
3. Verify whether a “closing” quote has a known observation time.
4. Inspect game and player join keys and unmatched rates.
5. Require both sides and prices where relevant.
6. Verify prop results and settlement rules.
7. Check licensing and local-storage restrictions.
8. Estimate total cost and storage.
9. Present options to the owner in `messages/`; do not purchase automatically.

Do not equate results or box scores with historical betting data. Without the offered line and price, prediction error can be tested, but betting ROI cannot.

## Directory layout

```text
modeling/
  pyproject.toml
  README.md
  source_inventory.yaml
  src/sports_algo/
    ingest/
    normalize/
    quality/
    identity/
    features/
    evaluation/
  tests/
  configs/

data/                              # gitignored
  manifests/
  raw/{source}/{sport}/{season}/
  interim/{sport}/{season}/
  processed/{sport}/{season}/
  quarantine/{source}/{sport}/{season}/

reports/data_coverage/
```

Raw files are immutable. Corrections create a new version and manifest entry rather than overwriting evidence.

## Manifest contract

Every raw artifact needs:

```text
source
sport
dataset_family
season
requested_url_or_bulk_version
request_parameters_without_secrets
requested_at_utc
received_at_utc
http_status
content_type
byte_count
sha256
raw_path
license_or_terms_reference
parser_version
status: complete / partial / failed / quarantined
error
```

Use atomic temporary files, validate before rename, retry transient failures with exponential backoff and jitter, and continue safely after interruption.

## Canonical identities

Create crosswalks instead of joining display names:

```text
source_games(source, source_game_id, canonical_game_id, valid_from, valid_to)
source_teams(source, source_team_id, canonical_team_id, valid_from, valid_to)
source_players(source, source_player_id, canonical_player_id, valid_from, valid_to)
source_venues(...)
source_books(...)
```

Preserve relocations, renamed franchises, college aliases, diacritics, same-name players, trades, transfers, and changing jersey numbers. Never use player name alone as a prop join key.

## Canonical tables

At minimum:

```text
games
events
participants
lineups_or_units
substitutions
player_game_stats
team_game_stats
injury_reports
weather_and_venue
quotes
prop_quotes
market_results
prop_results
source_crosswalks
```

### Game odds schema

```text
canonical_game_id
book
market_type
period_scope
selection
line
price_american
price_decimal
implied_probability
quote_time_utc
received_time_utc
is_live
is_opening
is_closing
source
source_record_id
quality_flags
```

### Player prop schema

```text
canonical_game_id
canonical_player_id
book
prop_type
period_scope
selection: over / under / yes / no
line
price
quote_time_utc
received_time_utc
is_live
actual_value
settlement: win / loss / push / void
settlement_rule_version
source
quality_flags
```

Prop families are documented in the backtesting sport specifications.

## Sport-specific requirements

### NBA and CBB

- play-by-play and reconstructed possessions;
- substitutions and lineups where available;
- box scores and player minutes;
- fouls, bonus, timeouts, and shot clock where available;
- timestamped injuries/status;
- game odds, team totals, quarter/half, and alternate lines;
- points/rebounds/assists/threes/steals/blocks/turnovers/minutes props and combinations.

Player minutes and final box scores are labels/results, never earlier live features.

### NFL and CFB

- every play with clock, down, distance, field position, possession, and score;
- drives, timeouts, warnings, penalties, replay, and overtime;
- rosters, depth charts, participation/snaps where available;
- injuries and quarterback changes;
- weather, surface, and venue;
- spreads, totals, team totals, half/quarter/drive markets;
- passing, rushing, receiving, touchdown, kicking, sack, and defensive props.

Preserve season-specific clock and overtime rules.

### NHL

- play-by-play, shifts, and shots;
- xG inputs when licensed/permitted;
- strength state, penalties, goalie pull, goalie, skaters/lines where available;
- moneyline, regulation, puck line, totals, team totals, and period markets;
- goals, assists, points, shots, saves, blocked shots, power-play points, and TOI props.

### MLB

- pitch and plate-appearance sequence;
- base/out state, batting order, and substitutions;
- batter/pitcher handedness and event rates;
- starter pitch count and bullpen availability;
- park, weather, roof, and umpire when available;
- moneyline, run line, totals, team totals, first-five, and inning markets;
- batter hits/total bases/HR/runs/RBI/steals and pitcher outs/Ks/walks/hits/runs props.

Preserve season-specific extra-inning rules.

### MMA

- fight/card metadata, rounds, and weight class;
- exact round/time/method/result, draws, no contests, and overturns;
- opponent-adjusted fighter event statistics;
- strikes, knockdowns, takedowns, control, and submissions where lawful;
- winner, method, round, total-round, and goes-distance markets;
- strike/takedown/control/knockdown props where available.

### F1

- sessions, grid, classifications, lap timing, pits, tires, weather, incidents, safety cars, penalties;
- driver, constructor, and track identities;
- odds only if a permitted archive exists.

## Odds coverage tiers

```text
Tier A: timestamped quote history with both sides and prices
Tier B: known opening and closing quote times/prices
Tier C: closing line/price with uncertain observation time
Tier D: line without both prices
Tier E: no historical market data
```

Only Tier A supports realistic live execution. Tier B/C supports limited pregame evaluation with caveats. Tier D cannot reliably calculate no-vig probability or ROI. Tier E supports outcome forecasting only.

Report tier by sport, season, market, and provider.

## Quality checks

For every sport and season:

- expected versus downloaded events;
- duplicate IDs and conflicting records;
- completed games missing finals;
- impossible or decreasing scores;
- invalid period/clock transitions;
- missing participants or duplicated identities;
- event ordering and source corrections;
- box score reconciliation to play-by-play where possible;
- player minutes/snaps/TOI reconciliation;
- invalid odds, missing sides, excessive vig, or post-start “pregame” timestamps;
- props missing player joins, result, line, side, price, or settlement rule;
- opening/closing chronology;
- timezone and DST checks;
- random manual audits with source links.

Quarantine failures; do not silently coerce them.

## Leakage requirements

Maintain effective and observed/received time. At prediction time `T`:

```text
feature_effective_time <= T
feature_received_time <= T
quote_received_time <= T
```

Forbidden examples:

- final player minutes in a live feature;
- later injury status applied earlier;
- confirmed lineup used before announcement;
- closing odds used as opening odds;
- future statistics in rolling ratings;
- current final box score included in pregame averages;
- later source corrections treated as originally known;
- player props joined to the wrong same-name player.

Create future-mutation tests: changing every post-`T` event, quote, injury, substitution, and final result must not change the feature vector at `T`.

## Staged acquisition

### Stage 1: probes

- one completed season per sport;
- ten random games per family;
- schema/coverage report;
- request, storage, and cost estimate;
- identity-join assessment.

### Stage 2: one full season

- download, normalize, reconcile, and audit;
- prove restart, idempotence, and checksums;
- measure gaps and cost.

### Stage 3: fifteen-year bulk download

- season-by-season bounded concurrency;
- progress after each partition;
- failures retried separately;
- verified immutable partitions not re-downloaded without `--force`.

### Stage 4: odds and props

- permitted archives first;
- exact gap report;
- commercial options and cost presented to owner;
- paid source only after approval.

### Stage 5: canonical build

- normalize and crosswalk;
- Parquet partitions and DuckDB views;
- raw provenance retained;
- freeze `dataset_version`.

## Required CLI behavior

Support commands conceptually like:

```bash
sports-data inventory --all-sports
sports-data probe --sport nba --season 2025
sports-data download --sport nba --season 2011-2026 --resume
sports-data download --all-sports --years 15 --resume
sports-data validate --sport nba --season 2025
sports-data normalize --sport nba --season 2025
sports-data coverage --all-sports --format md,json
sports-data checksum --verify
```

Exact names may differ, but support dry run, resume, bounded concurrency, explicit output directory, and source selection.

## Tests before full download

- manifest and checksum verification;
- atomic download/interrupted resume;
- rate-limit/retry behavior;
- no secrets in logs/manifests;
- raw immutability;
- schema versions;
- conflict quarantine;
- stable identity crosswalks;
- season/date partition boundaries;
- timezone/DST;
- price conversion and de-vigging;
- win/loss/push/void settlement;
- future-information mutation;
- coverage reconciliation.

## Required deliverables

```text
modeling/ source and tests
modeling/source_inventory.yaml
data/manifests/*
reports/data_coverage/coverage.json
reports/data_coverage/coverage.md
reports/data_coverage/quality_failures.csv
messages/YYYY-MM-DD-claude-historical-data-completion.md
```

The completion message must give:

- exact seasons per sport/source;
- record and game counts;
- storage sizes;
- missing seasons/fields;
- odds tier by market/season;
- prop coverage by sport/stat/book/year;
- failure/quarantine counts;
- licenses/attributions;
- reproduction/resume commands;
- test results;
- paid-data options requiring approval;
- whether data is sufficient for moneyline, spread, total, team-total, live, and prop backtests.

## Definition of done

Done means fifteen years acquired wherever lawfully available, every gap explicit, provenance preserved, identity and quality tests passing, and a report that identifies which markets can honestly be backtested. “Unavailable” is acceptable when documented. Silent substitution, guessed timestamps, invented odds, or overstated coverage are not.

