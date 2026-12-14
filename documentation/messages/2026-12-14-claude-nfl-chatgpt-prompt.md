# Prompt for ChatGPT: build the NFL v6.3 model (Dec 14, 2026)

How to use this: start a new ChatGPT chat, attach the files in "Files to attach" below, then paste everything inside the box. When ChatGPT gives you the files, save each one at the path it names inside `~/Documents/SportbettingAlgo`, then run the commands at the bottom and paste the output back to Claude.

## Files to attach (from ~/Documents/SportbettingAlgo)

Required (the spec and the code it must fit):
1. `messages/2026-12-14-claude-nfl-model-outline.md` — the model spec
2. `model/backtesting/nfl-v6.3-prior.json` — starting weights, fences and fixed rules
3. `model/backtesting/v6.1-market-plus.js` — ridge, walk-forward, signal and ROI code to reuse
4. `model/backtesting/v6.2-confirm.js` — opening-line reading, at-open rules, CLV, pre-registration hash
5. `model/backtesting/v5-current-model.js` — shared helpers (`num`, `betStats`, bootstrap)
6. `model/features/nfl.js` — current NFL features (decay, QB, injuries)
7. `model/build/common.js` — CSV reading/writing and column list
8. `model/contracts/games.md` — the game table rules
9. `model/ingest/espn-core-odds.js` — opening-line reader
10. `tools/paper-v62.js` and `tools/paper-daily.js` — paper tracking to copy
11. `test/v6.1-features.test.js` and `test/leakage.test.js` — test style to copy

Helpful context (attach if ChatGPT allows more files):
12. `model/backtesting/results/v6.1-market-plus.md` and `model/backtesting/results/v6.2-confirm.md`
13. `messages/2026-12-14-claude-model-status.md`

If ChatGPT limits uploads, attach 1–9 first and the rest in a second message.

## The prompt (paste everything in the box)

```text
You are writing code for my sports betting research project, "Sports Algo". I've attached the model spec (2026-12-14-claude-nfl-model-outline.md), a JSON file with the model's starting weights and fixed rules (nfl-v6.3-prior.json), and the existing code you must build on. Read the outline fully before writing anything. It is the source of truth; where this prompt and the outline differ, follow the outline and tell me.

GOAL
Build NFL model "v6.3": a market-plus model that starts from the betting line and predicts a correction to it, for NFL totals (main) and spreads (secondary). Two challengers: (A) ridge regression that shrinks each weight toward a starting value and keeps it inside a fence, and (B) a small plain-JavaScript neural network (MLP) that learns a residual on top of ridge. Test both with walk-forward backtests against closing and opening lines, compare them to the frozen v6.2 model, and add daily paper tracking. This is research: no real bets are placed anywhere.

HARD RULES
1. Plain Node.js (I have v22). No npm packages, no package.json changes, no Python. Only Node built-ins (fs, path, zlib, crypto, readline, child_process).
2. Free data only, from files already on disk. No new downloads, no API keys, no network calls in the backtest.
3. Run from the repo root: cd ~/Documents/SportbettingAlgo. Use paths relative to the script with path.resolve(__dirname, ...), like the existing files.
4. Read every weight, fence, threshold, clip, hyperparameter grid and MLP setting from model/backtesting/nfl-v6.3-prior.json. Never retype those numbers in code. Print the file's SHA-256 at the top of every report.
5. Do not change v6.1, v6.2, v5, model/features/nfl.js, or tools/paper-v62.js behavior. v6.2 is the frozen champion. You may require() and reuse their exported functions. If you need a function that isn't exported, copy it into your file with a comment saying where it came from rather than editing the original.
6. No leakage: every feature for a game uses only games that kicked off strictly earlier (games at the same kickoff time are one batch and can't see each other). Betting lines never enter the feature vector except "line_level", which must equal the baseline line of that row. RESULT columns (scores, covers) are only used as targets and for grading.
7. Never fake results. If data is missing for a season, print the coverage and skip it with a note. Don't invent numbers, and don't call an untested result "proven".
8. Write the code; don't claim to have run it. I will run the commands myself and send the output to another reviewer.

FILES TO WRITE (complete files, not snippets)

1. model/features/nfl-extra.js → writes data/features/nfl-extra.csv
   One row per NFL game in data/clean/nfl/games.csv (key: game_id, plus season, week, kickoff_utc). Build only the features the outline lists as "nfl-extra.csv":
   - qb_epa_sum: both starters' prior EPA per dropback, shrunk toward league average (use the same shrink and decay approach as model/features/nfl.js qbValue; say what you chose).
   - qb_downgrade_sum / qb_downgrade_diff: for each team whose starter differs from its previous game's starter, (previous starter's prior EPA/dropback − new starter's prior EPA/dropback), floored at 0. Sum over both teams for totals; home minus away for spreads.
   - qb_rookie_count: starters with fewer than 100 prior dropbacks in the data.
   - off_epa_sum, def_epa_sum: both teams' decayed offensive EPA/play and EPA/play allowed (same garbage-time filter and half-life as nfl.js; half-life must be a command-line option --half-life with default 6 so the tuner can try 4, 6, 8, 12. Write one CSV per half-life: data/features/nfl-extra-hl<N>.csv, and nfl-extra.csv as a copy of the default).
   - pace_sum: both teams' decayed offensive plays per game minus the league average to date.
   - pass_rate_sum: both teams' decayed pass rate in neutral situations (win probability 20–80%, quarters 1–3) minus league average to date.
   - ou_resid_sum: for each team, mean of (total_points − total_line) over its last 8 games; summed over both teams. 0 when a team has no prior games.
   - ats_resid_diff: for each team, mean of how far it beat the spread over its last 8 games (from its own side); home minus away.
   - inj_ol_sum, inj_skill_sum, inj_def_sum: the same snap-weighted injury units nfl.js computes per side, summed over both teams (def = front + secondary).
   - early_season: 1 if week ≤ 3.
   - prev_qb_home_id, prev_qb_away_id: previous game's starter, needed for at-open rows.
   Also include an "available_*" flag per group, like nfl.csv. Print coverage per season at the end.
   Data: data/raw/nflverse/nfl/<season>/pbp.csv.gz, injuries.csv, rosters.csv, snap_counts.csv (snap counts start 2012), and data/clean/nfl/games.csv. Stream the gz play-by-play line by line (zlib + readline) as nfl.js does; it is large.

2. model/ml/ridge-prior.js
   Exports fit({X, y, start, min, max, lambda, weights?}) and predict(model, x).
   Minimize Σ(y − Xw)² + λ Σ_j sd_j² (w_j − start_j)², with min_j ≤ w_j ≤ max_j, where sd_j is the training standard deviation of feature j (sd of the intercept column treated as 1). Solve with cyclic coordinate descent with clamping (exact for this box-constrained problem), up to 500 sweeps or until the max change < 1e-8. Report which weights ended on a fence.
   Features are in "units" = raw / scale from the JSON, so the weights are readable as points per unit.

3. model/ml/mlp.js
   Plain-JS MLP: inputs standardized with training mean/sd, one hidden layer (size, activation and outputs from the JSON), two outputs (total, spread). Residual design: final prediction = ridge prediction + network output; the network is trained on (target − ridge prediction); the output layer starts at exactly zero, so an untrained network returns the ridge prediction. Adam, mini-batches, L2 weight decay, early stopping on the last season of the training window (patience and max epochs from the JSON), seeded PRNG (mulberry32), average predictions over the JSON's seeds. Must be deterministic for a given seed. Exports train(...) and predict(...), and serialize/deserialize to JSON.

4. model/backtesting/nfl-v6.3.js
   The backtest. Steps:
   a. Load games.csv, nfl.csv, nfl-extra(-hl<N>).csv, the prior JSON, and the NFL opening lines exactly as v6.2-confirm.js gets them (ESPN odds records). Build feature vectors in units for "total" and "spread" from the JSON lists (derived features like qb_change_count, short_rest_count, qb_change_diff, line_level computed here, as the JSON "source" says). Cap rest_diff at ±7.
   b. Build two row types: at-close (closing line baseline, actual starting QB, recorded weather and injuries) and at-open (opening line baseline, previous game's starter for every QB feature, and weather and injury features set to their training-window means), the same at-open rule as v6.2.
   c. Targets: total = total_points − line; spread = margin_home + spread_home (line = the row's baseline). Winsorize targets at the JSON value for fitting only.
   d. Tuning (2012–2015 only): for each λ in the grid and each half-life, train on seasons before s and predict s for s = 2013, 2014, 2015 (at-close rows); pick the pair with the lowest mean squared error on totals. Then tune MLP weight decay the same way with that λ and half-life. Print the whole grid. Freeze the choices.
   e. Walk-forward 2016–2025: for each season, fit ridge and MLP on all earlier seasons (2012 to s−1), predict season s, at-close and at-open. Clip corrections at the JSON clip. 2026 is predicted the same way (trained through 2025) but reported only in its own "holdout" section and never used for any choice.
   f. Also compute v6.2's correction for the same games by calling the v6.2 code (all v6.1 features, ridge λ 1000, clip 7), so the comparison is on identical rows.
   g. Bets: |correction| ≥ JSON threshold → bet over/under (or home/away), −110, 1 unit. Grade at close and at open. CLV in points as v6.2's clvPoints does.
   h. Headline tests, exactly 8, Holm-adjusted at family alpha 0.05: H1–H4 closing-target slope > 0 (2016–2025) for ridge-total, ridge-spread, mlp-total, mlp-spread; H5–H8 mean opening-line CLV > 0 on seasons with openers (2016, 2023–2025) for the same four. Bootstrap resampling whole NFL weeks (season+week blocks), 2,000 resamples, fixed seed from the JSON or 20261214. One-sided p = share of resamples ≤ 0. Print raw p, Holm-adjusted p and pass/fail for each.
   i. Champion comparison: paired bootstrap (by week) of squared error, challenger vs v6.2 and MLP vs ridge, with 95% intervals; mean CLV at open for each. Apply the outline's pass rules and print a one-line verdict per market: "challenger X replaces v6.2 on paper", or "v6.2 stays champion".
   j. Exploration (label it so): ablation by dropping one feature group at a time (qb, efficiency/pace, streaks, weather/context, injuries, line_level) with slopes and bet counts; ROI with 95% bootstrap intervals and bet counts printed next to every ROI; by-season table; final ridge weights per season with start, fence and a "*" when on a fence; the 2026 holdout.
   k. Optional flag --permutations N: shuffle targets within each season N times and print where the real totals slope ranks.
   l. Outputs: model/backtesting/results/nfl-v6.3.md (the text report in a code block), nfl-v6.3.json, nfl-v6.3-bets.csv, and nfl-v6.3-weights.json (latest fit through the newest completed week, with the date, for weekly refits; also print any weight that has been on its fence for 3 refits in a row if an older weights file exists).
   m. Flag --refit-only: skip the backtest, refit weights on all completed games with the frozen settings, and write nfl-v6.3-weights.json. This is the weekly Tuesday refit.
   Export the pure functions (feature building, row building, fit, predict, bet rule, tests) so the tests can require them, and only run main() when require.main === module.

5. tools/paper-nfl.js
   Copy the structure of tools/paper-v62.js. For upcoming NFL games, use the first recorded line in PregameOdds/ (via tools/pregame-lines.js) as the baseline with at-open features and the weights in nfl-v6.3-weights.json; log each bet the challenger would make, plus v6.2's pick on the same game, append-only to Logs/paper-nfl.jsonl (one record per game+market+model, never rewritten). Settle finished games with the closing line (last recorded line) for CLV and the final score for the result. Flags: --report (season summary: bets, mean CLV with 95% interval, ROI with bet count, v6.3 vs v6.2 side by side), --dry-run (print what it would log, write nothing). Paper only: nothing places a bet.
   Then add exactly these lines to the end of tools/paper-daily.js, after the v6.2 lines, and change nothing else there:
     run('model/features/nfl-extra.js');
     run('tools/paper-nfl.js');
     run('tools/paper-nfl.js','--report');

6. Tests (plain Node, assert module, no test framework, same style as test/v6.1-features.test.js; tiny in-memory data, no big files):
   - test/ridge-prior.test.js: huge λ returns the start weights; λ near 0 matches least squares on a small exact problem; weights never leave fences; a weight pushed past its fence by the data ends exactly on the fence and is reported.
   - test/mlp.test.js: untrained network equals ridge; same seed gives identical predictions; different seeds differ; it can learn a simple XOR-like interaction on toy data; serialize/deserialize round-trips.
   - test/nfl-v6.3.test.js: changing later games' results moves no earlier nfl-extra feature; same-kickoff games don't see each other; line_level equals the row's baseline and no other line value is in the vector; walk-forward max train kickoff < min test kickoff for every season; at-open rows use the previous starter and neutralized weather/injuries; qb_downgrade is 0 when the starter didn't change and never negative; Holm adjustment matches a hand-computed example; the bet rule respects the threshold and the clip; the prior JSON hash is stable.

7. messages/2026-12-14-chatgpt-nfl-v6.3.md
   Short implementation note: every file created or changed, any choice you had to make that the outline didn't decide (with your reason), what you did NOT do, and the exact commands to run. Also add one line linking it in messages/README.md.

STYLE
- Comment the top of every file with what it does and the command to run it.
- Readable code over clever code. Small functions. Use typeof x === 'number' && isFinite(x) for number checks (JSON turns NaN into null).
- Reports in plain English: say "adds information beyond the line" only when the interval excludes zero, otherwise "no proven information"; ROI intervals containing zero are "not proven". Print bet counts next to every ROI.
- Keep memory reasonable: stream play-by-play, don't load all seasons into one array of full rows.

BEFORE YOU WRITE CODE
List anything in the outline that is ambiguous or that the attached code makes impossible (for example a column that doesn't exist), and the choice you'll make for each. Then write all the files in full, one code block per file, with the file path as a heading above each block.
```

## Commands to run after saving ChatGPT's files

Run these one at a time from Terminal. If one fails, stop and paste its output to Claude.

```
cd ~/Documents/SportbettingAlgo
node model/features/nfl.js
node model/features/nfl-extra.js
for h in 4 8 12; do node model/features/nfl-extra.js --half-life $h; done
node test/ridge-prior.test.js
node test/mlp.test.js
node test/nfl-v6.3.test.js
node test/leakage.test.js
node test/v6.2-confirm.test.js
node model/backtesting/nfl-v6.3.js
node model/backtesting/nfl-v6.3.js --permutations 200
node tools/paper-nfl.js --dry-run
```

Then paste back to Claude: the test output, all of `model/backtesting/results/nfl-v6.3.md`, and the `--dry-run` output. Claude will check it for leaks and bugs before anything is trusted.

Weekly in season (after it passes review): `node model/backtesting/nfl-v6.3.js --refit-only` on Tuesdays. The daily paper pass runs on its own through `tools/paper-daily.js`.
