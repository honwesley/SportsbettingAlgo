# Claude: the NFL model (v6.3), what it is and which weights can move (Dec 14, 2026)

Step 1 of the NFL model, written so another AI (ChatGPT) can build it. Nothing here is measured yet. Every weight below is a **starting guess** with a **fence** around it. The backtest decides where each weight ends up inside its fence.

The machine-readable copy of every number in this note is `model/backtesting/nfl-v6.3-prior.json`. The scripts must read weights, fences and rules from that file, never retype them.

## What the model is, in one paragraph

The model starts from the sportsbook's line and predicts only **how wrong the line is**. For a total, the line says 44.5; the model might say "−2.1, so 42.4". For a spread, the line says "home −3"; the model might say "+0.4, so home by 3.4". If the correction is smaller than what it takes to beat the −110 price, there is no bet. This is the market-plus setup from v6.1 and v6.2, the only one that has shown anything. A model that ignores the line (v6 Elo) was worse than the market, so the line is always the base.

**Totals are the main event.** v6.1 found a real signal in NFL totals, coming from the QB group (slope 1.20, 95% 0.52 to 1.89), and v6.2 confirmed it at opening lines (mean CLV +0.80 pts, 97.5% 0.01 to 1.60, 53 bets), only barely. **Spreads showed nothing** (slope 0.01, −0.50 to 0.52). The spread half is built and tested the same way, but the honest expectation is "no bets" and it only goes live if it passes.

## Champion and challengers

- **Champion: v6.2, frozen.** It keeps running on paper exactly as it is (`tools/paper-v62.js`). Nothing in this work changes it.
- **Challenger A: prior ridge.** A straight-line model: correction = Σ weight × feature. Unlike v6.1 (which shrank every weight toward zero), each weight is pulled toward its starting guess below and must stay inside its fence. With little data, the weights stay near the guesses; with strong evidence they move, but never past the fence.
- **Challenger B: small neural network (MLP) on top of ridge.** Plain JS, one hidden layer of 8 tanh units, two outputs (total and spread corrections). It learns only what ridge missed: prediction = ridge + network. Its output layer starts at zero, so before training it equals ridge exactly. Trained with Adam, weight decay, early stopping on the last training season, averaged over 5 seeds. Its job is to find interactions, such as "a backup QB matters more outdoors in wind". With about 270 games a season, it will most likely **not** beat ridge. If it doesn't, we keep ridge and say so.

A challenger replaces v6.2 on paper only if it passes the tests in "How it will be tested" below. Otherwise v6.2 stays champion and the challenger is logged as "not better".

## How a correction turns into a bet (fixed before the test)

- NFL totals land around the line with a spread of about 13.5 points (spreads about 13.3). At −110 you need 52.4% to break even, which is a correction of about 0.8 points.
- Bet only when |correction| ≥ **1.8 points** (about 55% win chance), on totals and spreads alike. This matches v6.2's 55.4% threshold.
- Corrections are clipped at **±5 points**. Anything bigger is more likely a data bug than an edge.
- Flat 1 unit, −110, at most one bet per game per market. Edge-only: no "win-first" picks.
- For fitting only, targets are capped at ±20 points so a few blowouts or overtime shootouts don't drive the weights. Scoring uses the real results.

## Features, starting weights and fences

All features are known before kickoff and use only earlier games. "Unit" says what one step of the feature is; the weight is points of correction per unit. Fences are the allowed range: the backtest can move a weight anywhere inside it and nowhere outside. A fence that excludes zero on one side (for example "QB downgrade can't raise scoring") encodes football sense the data has to overcome.

### Total correction (points vs the total line) — the main model

| # | Feature | Unit | Start | Fence | Why, and what would move it |
|---|---|---|---|---|---|
| 1 | Intercept | — | 0 | −1.5 to +1.5 | Corrects any league-wide lean in the totals market for that training window (overs/unders bias). Moves if the market ran consistently high or low. |
| 2 | Line level | per point of total above 44 | 0 | −0.08 to +0.08 | Very high or low totals may be shaded. New versus v6.1 (the line was never a feature there); flagged, and its ablation is reported. |
| 3 | QB changes | per team starting a different QB than last game | −0.8 | −3 to +1 | **The confirmed lead.** New starters, mostly backups, score less, and the opening total under-reacts. The backtest will likely push this toward −1 to −2. |
| 4 | QB downgrade (sum) | per 0.10 EPA/dropback the new starter is worse than the previous one | −0.6 | −2 to 0 | Size of the change, not just the fact of it. A Pro Bowler to a rookie is a big drop; a swap of two backups is none. Can't be positive. |
| 5 | QB quality (sum) | per 0.10 EPA/dropback, both starters, shrunk toward league average | +0.5 | −0.5 to +1.5 | Good QBs mean more points. Mostly priced; the backtest will likely shrink it. |
| 6 | Inexperienced starters | per starter with under 100 dropbacks in the data | −0.5 | −2 to +0.5 | Rookies and third-stringers. Overlaps with #3 and #4; ridge will split credit between them. |
| 7 | Offense (sum) | per 0.05 EPA/play, both offenses, decayed | +0.4 | −0.5 to +1.5 | Efficient offenses score more than the line expects when the market is slow. |
| 8 | Defense (sum) | per 0.05 EPA/play allowed, both defenses | +0.4 | −0.5 to +1.5 | Bad defenses (high EPA allowed) mean more points. |
| 9 | Pace (sum) | per 5 plays/game above league average, both teams | +0.5 | −0.5 to +1.5 | More snaps, more scoring chances. Totals can lag pace changes. |
| 10 | Pass rate (sum) | per 5 % points of neutral-situation pass rate above league | +0.2 | −0.5 to +1 | Passing stops the clock and scores faster. |
| 11 | Recent over/under streak (sum) | per point, average of (total points − total line) over each team's last 8 games | −0.03 | −0.15 to +0.05 | Fade streaks: the market over-reacts to recent overs and unders. Mostly noise; likely shrinks. |
| 12 | Wind 15+ mph | flag | −1.5 | −4 to 0 | Wind kills passing and kicking. At the open, the weather isn't known, so this is set to its training average there. |
| 13 | Cold ≤ 32°F | flag | −0.5 | −2 to +0.5 | Same rule at the open. |
| 14 | Dome | flag | +0.3 | −1 to +1.5 | Fast track, no weather. |
| 15 | Short rest | per team on ≤ 5 days (Thursday games) | −0.3 | −1.5 to +0.5 | Sloppy short-week offenses. |
| 16 | Division game | flag | −0.3 | −1.5 to +0.5 | Familiar opponents, tighter games. |
| 17 | Offensive line out (sum) | per starter-equivalent, both teams | −0.2 | −1 to +0.3 | Snap-weighted injuries from nflverse. Neutralized at the open (injury reports come later in the week). |
| 18 | Skill players out (sum) | per starter-equivalent | −0.3 | −1 to +0.3 | Same rule. |
| 19 | Defenders out (sum) | per starter-equivalent | +0.3 | −0.3 to +1 | Missing defenders allow more points. Same rule. |
| 20 | Postseason | flag | 0 | −2 to +2 | Learned; small sample. |
| 21 | Early season (weeks 1–3) | flag | 0 | −1.5 to +1.5 | Before stats settle, the market leans on last year. Learned. |

### Spread correction (home margin vs the line) — secondary

Positive means good for the home side. "Diff" means home minus away.

| # | Feature | Unit | Start | Fence | Why |
|---|---|---|---|---|---|
| 1 | Intercept | — | 0 | −1.5 to +1.5 | Home-field correction (home edge shrank after 2020). |
| 2 | Line level | per point of spread_home | 0 | −0.05 to +0.05 | Favorite/underdog bias. Flagged as new. |
| 3 | QB change diff | home change − away change | −1.0 | −3 to +1 | Same QB lead, applied to the side. v6.1 found no spread signal from it. |
| 4 | QB downgrade diff | per 0.10 EPA/dropback | −0.8 | −2.5 to 0 | |
| 5 | QB quality diff | per 0.10 EPA/dropback | +0.6 | −0.5 to +1.5 | |
| 6 | Offense diff | per 0.05 EPA/play | +0.3 | −0.5 to +1 | |
| 7 | Defense diff | per 0.05 EPA/play allowed | −0.3 | −1 to +0.5 | Higher allowed = worse home defense. |
| 8 | Elo diff | per 25 Elo points | +0.1 | −0.3 to +0.5 | v6 Elo; mostly priced. |
| 9 | Rest diff | per day, capped ±7 | +0.05 | −0.2 to +0.3 | |
| 10 | Home off a bye | flag | +0.3 | −0.5 to +1 | |
| 11 | Away off a bye | flag | −0.3 | −1 to +0.5 | |
| 12 | Recent ATS streak diff | per point, last 8 games | −0.03 | −0.1 to +0.05 | Fade hot and cold teams. |
| 13–16 | Injuries out diff (OL, skill, front 7, secondary) | per starter-equivalent | −0.3, −0.3, −0.2, −0.2 | each −1 to +0.3 | Neutralized at the open. |
| 17 | Neutral site | flag | 0 | −1.5 to +1.5 | |

Honest expectation: most weights shrink toward small values at the closing line. The QB features on totals are the ones most likely to survive, and they should look stronger against **opening** lines than closing ones, as v6.2 showed.

## What can change, and what can't

**Moves in the backtest (learned):**
- Every weight above, inside its fence. Ridge pulls each one toward its starting value; how hard is set by λ.
- The network's internal weights (MLP), which only add to ridge.

**Tuned once, on 2012–2015 only, then frozen:**
- λ (how strongly weights stick to their starting guesses): 10, 100, 1000, 3000, 10000 or 30000.
- EPA half-life (how fast old games fade): 4, 6, 8 or 12 games.
- MLP weight decay: 0.0001, 0.001 or 0.01.

**Never tuned (fixed now, so the test is honest):** the 1.8-point bet threshold, the ±5 clip, −110, the fences, the feature list, the test seasons, and the pass/fail rules below. Changing any of them means a new version number and a new pre-registration hash.

**How the weights keep changing after launch:**
- **Weekly refit (Tuesdays in season):** weights are re-fit on every completed game through the last week, with λ, half-life and MLP settings frozen. The weights file is saved with the date, so drift is visible.
- **Once per offseason:** re-tune λ, half-life and weight decay on the newest seasons, re-run the whole walk-forward, and only then change the frozen settings.
- **Drift alarm:** if a weight sits on its fence for 3 refits in a row, the report flags it. That means the data wants to go past the fence, which is either a real change or a bug. A person decides; the fence doesn't move on its own.

## How it will be tested

**Data:** `data/clean/nfl/games.csv` (nflverse closing lines, 2011 to now), `data/features/nfl.csv` (v6.1 features), a new `data/features/nfl-extra.csv` (the new features above, built from nflverse play-by-play, injuries and the game table), and NFL opening totals and spreads from ESPN odds records (`data/raw/espn-core/nfl`, about 2016 and 2023 on), read the same way `v6.2-confirm.js` reads them.

**Windows:** features need one season of history, so rows start in 2012. Tune on 2012–2015 (train on earlier seasons, predict each of 2013–2015). Then **walk forward** over 2016–2025: for each season, train on every earlier season and predict that one. 2026 is the holdout: reported separately and never used to choose anything.

**Two kinds of rows:**
- *At close:* the closing line is the baseline, with full features (actual starting QB, recorded weather, injuries).
- *At open:* the opening line is the baseline, the QB is the previous game's starter, and weather and injuries are set to their training averages (the v6.2 rule, since none of that is known when lines open).

**Headline tests (8, decided in advance), Holm-adjusted together at 5%:**
- H1–H4: does the correction predict the result beyond the **closing** line? Slope of (result − line) on the correction, one-sided, 2016–2025, for ridge and MLP × totals and spreads.
- H5–H8: **opening-line CLV**: when the model bets at the open, does the line move toward its pick by kickoff? Mean CLV in points, one-sided, on seasons with openers (2016, 2023–2025), for the same 4 combinations.
- Bootstrap by **week** (games in the same week are related), 2,000 resamples, fixed seed. p-value = share of resamples at or below zero.
- Everything else (feature-group ablations, ROI, by-season tables, the line-level ablation, the 2026 holdout) is labeled **exploration**, with bet counts printed next to every ROI.

**Pass rules:**
- A challenger beats v6.2 on totals only if: its totals test (H1 or H5) passes after Holm, **and** its walk-forward error is not worse than v6.2's on the same games (paired bootstrap), **and** it beats v6.2's mean CLV at the open.
- The MLP is chosen over ridge only if its paired error improvement over ridge has a 95% interval above zero. Otherwise ridge.
- Spreads go live only if their own tests pass after Holm. Expected: they won't.

**Leakage and honesty checks (tests that must pass before any result is read):**
1. Changing every later game's result moves no earlier feature (like `test/leakage.test.js`).
2. Games kicking off at the same time don't see each other's results.
3. The only line in the feature vector is `line_level`, and it equals the baseline of that row (open at open, close at close).
4. Walk-forward isolation: the latest training kickoff is before the earliest test kickoff, for every season.
5. Label shuffle: shuffle targets within each season 200 times; the real slope's rank among the shuffled slopes is printed (optional run, `--permutations 200`).
6. At-open rows use the previous starter and neutralized weather and injuries.
7. Ridge: λ → huge returns the starting weights exactly; λ → 0 gives least squares clamped to the fences; no weight ever leaves its fence.
8. MLP: same seed gives identical output; an untrained network equals ridge.
9. The prior file's SHA-256 is printed at the top of every report, like v6.2.

## Live testing

Same as v6.2. The recorder already saves NFL pregame lines (`PregameOdds/`). A new `tools/paper-nfl.js` logs, each day, every bet the winning challenger would make at the first recorded line and price, next to v6.2's pick for the same game. It grades each pick against the close (CLV) and the final score. It never places real bets. Judgement waits for a full season of picks; a handful of games means nothing either way. Stop rule: if a full season's mean CLV has a 95% interval entirely below zero, the challenger is retired.

## Files the scripts will create

- `model/features/nfl-extra.js` → `data/features/nfl-extra.csv`
- `model/ml/ridge-prior.js` (fenced ridge toward starting weights)
- `model/ml/mlp.js` (plain-JS MLP, seeded)
- `model/backtesting/nfl-v6.3.js` → `model/backtesting/results/nfl-v6.3.md`, `.json`, `-bets.csv`, `nfl-v6.3-weights.json`
- `tools/paper-nfl.js`, plus one line in `tools/paper-daily.js` to run it after `paper-v62.js`
- `test/ridge-prior.test.js`, `test/mlp.test.js`, `test/nfl-v6.3.test.js`
- `messages/2026-12-14-chatgpt-nfl-v6.3.md` (ChatGPT's implementation note)

Already written by Claude: this note, `model/backtesting/nfl-v6.3-prior.json`, and the ChatGPT prompt `messages/2026-12-14-claude-nfl-chatgpt-prompt.md`.
