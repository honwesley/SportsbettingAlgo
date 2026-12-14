# Sports Algo bet file — `sports-algo-bets.json`

One JSON file holds every bet you log and how it turned out. Sports Algo writes it, but it's plain JSON with a fixed layout, so any program can read it or add to it. The JSON Schema is in [`bets.schema.json`](bets.schema.json), and `node tools/bet-stats.js sports-algo-bets.json` prints the numbers from any file in this format.

## Where it lives

In Chrome or Edge, open the **Bets** tab in the lab and press **Connect bet file**. Then pick `sports-algo-bets.json` in `Documents/SportbettingAlgo/Logs` (that folder is in `.gitignore`, so your bets never go to GitHub). If `sports-algo-bets.json` isn't there yet, it's created. After that the file saves itself after every change: logging, settling, a stake edit or removing a bet. Other browsers use **Download file** and **Load file** instead.

Loading a file combines it with what's already there and never replaces it. For each bet, the newest edit wins, and a bet removed in either copy stays removed.

## Layout

```json
{
  "format": "sports-algo-bets",
  "version": 1,
  "spec": "documentation/BETS_FORMAT.md in github.com/honwesley/SportsbettingAlgo",
  "generator": "Sports Algo",
  "updated_at": "2026-12-09T21:10:46.299Z",
  "owner": { "name": "Wesley Hon" },
  "currency": "USD",
  "prices": "implied probability from 0 to 1 (a 46¢ contract is 0.46)",
  "summary": { "...": "worked out from bets; see below" },
  "bets": [ { "...": "one object per bet; see below" } ],
  "deleted": [ { "id": "mxgmhbacpbnj", "deleted_at": "2026-12-09T21:20:00.000Z" } ]
}
```

`owner` is optional: the name from the Profile page, a random `id` that tells two people with the same name apart (the file is that person's passkey when they log in), optionally `bank` (the bankroll) and `pass` (`{salt, sha256}`: the SHA-256 of `salt:password`, checked when logging in), or null. `user` is optional: the person's site settings by browser storage key (My Teams `sa-myteams`, followed games `sa-follow`, settings `lll`, and views), loaded when they log in. A reader should check that `format` is `"sports-algo-bets"`, and refuse a `version` it doesn't know. Every price is a probability from 0 to 1, so a 46¢ contract or a +117 line is `0.46`. Times are ISO 8601 in UTC.

## A bet

```json
{
  "id": "mxgmhbacpbnj",
  "placed_at": "2026-12-09T21:10:45.348Z",
  "updated_at": "2026-12-09T23:58:02.120Z",
  "league": "nhl",
  "game": { "espn_id": "401803512", "start": "2026-12-10T03:30Z", "away": "Sharks", "home": "Kings" },
  "bet": "YES · Kings −1.5",
  "market": "spread",
  "side": "home",
  "line": -1.5,
  "on_exact_line": "lose",
  "contract": "yes",
  "mode": "yes_no",
  "price": 0.46,
  "price_with_fee": 0.48,
  "american_with_fee": "+108",
  "stake": 30.75,
  "contracts": 64.06,
  "to_win": 33.31,
  "reward_to_risk": 1.0833,
  "model": { "prob": 0.544, "no_vig": 0.455, "edge": 0.064, "power": 8.2 },
  "game_state": "Sharks 1, Kings 2 · 2nd period 12:00",
  "timing": "live",
  "source": "recommended",
  "market_after": { "price": 0.5, "at": "2026-12-09T21:15:50.000Z", "when": "5_min_after" },
  "result": { "outcome": "win", "final": { "away": 1, "home": 4 }, "settled_at": "2026-12-09T23:58:02.120Z", "settled_by": "auto", "profit": 33.31 },
  "notes": ""
}
```

| Field | Meaning |
|---|---|
| `id` | Unique within the file. Any string. |
| `placed_at`, `updated_at` | When it was logged, and when it last changed. `updated_at` is what decides which copy wins when two files are combined. |
| `league` | `nba`, `nfl`, `nhl`, `cbb` (men's college basketball) or `cfb` (college football). |
| `game` | `espn_id` is ESPN's event id and can be null for a game typed in by hand. `start` is the scheduled start. `away` and `home` are team names. |
| `bet` | The bet in words, as the lab showed it. |
| `market` | `moneyline`, `spread` or `total`. |
| `side` | The side that has to come through for the bet to win: `home` or `away`, or `over` or `under` for totals. A NO contract is written as the side it really backs: NO on "Kings −1.5" is `side: "away"`, `line: 1.5`. |
| `line` | The spread from `side`'s point of view (−1.5 means that team must win by 2 or more), or the total for totals. Null for moneylines. |
| `on_exact_line` | What happens if the result lands exactly on a whole-number line: `push` (a sportsbook refund), `lose` (a YES contract on "wins by over 3" loses at exactly 3), or `win` (the matching NO). |
| `contract` | `yes` or `no` for prediction-market contracts, null for a sportsbook bet. `mode` is `yes_no` or `sportsbook`. |
| `price` | What the contract cost before fees. |
| `price_with_fee` | What you really paid per $1 of payout. Profit, ROI and reward to risk use this. Since December 10, 2026 a logged bet is the price you actually paid, with no fee added, so this equals `price`; older bets have the 2¢ fee in it. |
| `stake` | Dollars risked (what you spent, fees included). |
| `contracts` | How many contracts the stake bought. Each pays $1 if the bet wins, so `to_win` (profit if it wins) is `contracts − stake`. Logged from the bet ticket; files written before contracts were added have none, and then `contracts` is `stake / price_with_fee`. |
| `reward_to_risk` | Profit per $1 staked if it wins: `(1 − price_with_fee) / price_with_fee`. |
| `model` | The model's win chance (`prob`, pushes left out), the market's no-vig chance, the edge (`prob − price − fee`: the fee setting, 2¢ by default, is only a safety margin for the edge) and the Power score (0–10) when it was logged. |
| `game_state` | Score, period and clock when it was logged. |
| `timing` | `pregame` if it was logged before the start of a game the lab was following, otherwise `live`. |
| `source` | `recommended` (the Recommended Bet) or `rate_a_line`. |
| `market_after` | Kalshi's price for the same side after the bet. For a bet logged before the start (`last_before_start`), it's the last price before the game began. For a live bet (`5_min_after`), it's the price 5 minutes later. Higher than `price` means the market moved your way. Null if Kalshi prices weren't on. |
| `closing_line` | For a pregame moneyline, spread or total bet: the sportsbook's closing line (DraftKings, from ESPN's odds record for the game), filled in once the game starts. `line` is from the bet's side (null for a moneyline), `price` is that side's price with the vig and `no_vig` without it, both as probabilities; `at` is when it was read and `source` the book. The bet beat the close if its line is better (a spread or total), or on the same line if `no_vig` is above `price_with_fee`. Missing until there is one. |
| `result` | Null while the bet is open. `outcome` is `win`, `loss`, `push` or `void`. `final` is the final score. `settled_by` is `auto` (from ESPN's final score) or `manual`. `profit` is in dollars, negative for a loss. |
| `notes` | Free text. |

How a bet settles, with `m` = (points for `side` − points against) and `t` = the combined total:

* **Moneyline:** wins if `m > 0`, pushes if `m = 0`.
* **Spread:** wins if `m + line > 0`, loses if it's below 0, and follows `on_exact_line` at exactly 0.
* **Total:** wins if `t − line` is above 0 for `over` (below 0 for `under`), and follows `on_exact_line` at exactly 0.

## `summary`

The summary is written for convenience and worked out again on every save. It is never read back in. The stats count settled bets only, and voids are left out of everything except `settled` and `voids`.

| Field | Meaning |
|---|---|
| `bets`, `open`, `settled`, `wins`, `losses`, `pushes`, `voids` | Counts. |
| `win_rate` | wins ÷ (wins + losses). |
| `break_even_win_rate` | The win rate these prices need just to break even: total stake ÷ Σ(stake ÷ `price_with_fee`). Beating it is what counts. 55% at an average price of 60¢ loses money. |
| `staked`, `profit`, `roi` | Dollars risked, net profit, and profit ÷ staked. |
| `avg_reward_to_risk` | The average `reward_to_risk`. 1.08 means a win pays $1.08 for each $1 risked. |
| `profit_factor` | Money won ÷ money lost. Above 1 is profitable. |
| `expected_profit` | What the model expected these bets to make at their prices: Σ stake × (`model.prob` ÷ `price_with_fee` − 1). If actual profit stays well below this over hundreds of bets, the model is too confident. |
| `max_drawdown` | The biggest drop in running profit from a high point, in the order bets settled. |
| `at_risk` | Stake on open bets. |
| `avg_edge` | The average `model.edge` when logged. |
| `beat_market_rate`, `avg_market_move` | The share of bets where `market_after.price` came in above `price`, and the average difference. |
| `beat_close_rate`, `beat_close_n`, `avg_clv_points`, `avg_clv_price` | The share of the `beat_close_n` pregame bets with a `closing_line` that beat it, the average points better than the close (spreads and totals), and the average no-vig close minus the price paid (same-line bets and moneylines). |

## `deleted`

These are bets removed on purpose, so that combining with an older copy doesn't bring them back. The app keeps the last 500.

## Added December 10, 2026

These fields are optional, so older files still load.

| Field | Meaning |
| --- | --- |
| `model_pick` | `true` when you went by the model. `false` for your own picks: they count for P&L, record and ROI, but not for the model's numbers (edge, Power, model expected, Model vs Results). Missing means `true`. |
| `market` | Adds `total_range`, `player_stat`, `other` and `parlay` to `moneyline`, `spread` and `total`. |
| `range` | For a `total_range` bet (a range rated in Rate a Line): `{low, high}`. `side` is `inside` (the total lands strictly between the two numbers) or `outside` (a NO contract on the range). A total exactly on either number is outside; ranges never push. `line` is null. |
| `player` | For a `player_stat` bet: `{espn_id, name, stat, line, side}`, with `side` `over` or `under`. It settles from ESPN's box score when the game ends. A player who didn't play voids the bet. Stats: points, rebounds, assists, threes, steals, blocks, pra, pr, pa (basketball); goals, assists, hpoints, shots, saves, hits, blockedShots (hockey); passingYards, passingTouchdowns, completions, rushingYards, receivingYards, receptions, rushRecYards, anyTD, firstTD (football; for anyTD and firstTD `over` means yes and `under` means no, and firstTD is the game's first touchdown of any kind, so a defensive or return touchdown makes every offensive player's yes lose). |
| `legs` | For a `parlay`: each leg has `bet`, `league`, `game`, `market`, `side`, `line`, `player` (for player-stat legs) and `result`. Legs settle from their own games. One lost leg loses the parlay, pushed legs drop out, and it wins once every other leg has won. You mark `other` legs yourself. |
| `source` | Adds `other`, `parlay` and `imported`. |

## Paper picks — `sports-algo-paper.json`

Live Picks (`picks.html`) records every line it suggests as a hypothetical bet, once, at the price when it first shows up. These live in their own file, `Logs/sports-algo-paper.json`, never in the real bet file. The format is the same as above, with two extra top-level fields:

```json
"kind": "paper",
"paper": { "bankroll_per_day": 100, "kelly_fraction": 0.25, "resets": "every day at midnight Pacific", "note": "..." }
```

- **Stake.** ¼ Kelly of that day's paper bankroll: $100 at the start of each day (Pacific, by the game's start), plus whatever that day's settled paper bets made. A stake is never more than the cash not already riding on that day's open paper bets, so late in a busy night it can be $0. Those picks are still recorded and still count toward the win rate.
- **Price.** The DraftKings live price at that moment. `price_with_fee` adds your fee from Model and Staking, and profit is figured at that price, as it would be on Robinhood or Kalshi.
- **Every bet** has `model_pick: true` and `source: "recommended"`, and settles from the final score like a real bet.
- **Saving.** Press *Save to file* once on Live Picks (or Profile → Paper picks) and pick the Logs folder. After that the site saves into it by itself whenever the browser allows; after the browser restarts it asks once with *Save to file*. Saving merges with what's already in the file, so two browsers don't overwrite each other.
- **`settings`.** Your Model and Staking settings when the site last saved (`thresh`, `fee`, `maxP` as fractions, `mom`, `mode`). The Terminal recorder, `tools/record-picks.js`, prices with these, so it suggests the same lines as the site. It writes into the same file; copies of the same pick merge, keeping the first one recorded and its price.

MMA fight bets use `market` `method_of_victory` or `round`, `side` `home`, `away` or `either` (round only), and `fight`: `{method: ko_tko | submission | decision | inside_distance}` or `{round: N}`, plus `no: true` for the NO side. A draw loses them; a no contest voids them.

## The profile folder

In Chrome and Edge the site keeps the same record as a folder of files (`Logs`): `account.json` (`{name, id}`), `password.json` (`{salt, sha256}`), `bankroll.json`, `bets-open.json` and `bets-settled.json` (each `{format, version, bets}`, bets as above), `bets-removed.json` (`{deleted}`), `bet-summary.json` (`{summary}`), and the `user` settings split into `settings.json`, `appearance.json`, `my-teams.json`, `following.json`, `views.json` and `cfp-picks.json`. `BT.toFolder` and `BT.fromFolder` in js/core/bets.js convert between the two; `node tools/bet-stats.js Logs` reads a folder.
