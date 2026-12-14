# Claude: v6.3 for every other league, overnight results (Dec 14, 2026)

Wesley asked for every league's model built, backtested and trained overnight, ready for live paper tests. NFL (v6.3) and NBA have their own threads. This note covers **college football, NHL, MLB, college basketball and MMA**. Claude wrote and ran everything itself (plain Node, no npm; one small Python step for parquet).

## What was built
- `model/backtesting/league-v6.3.js`: one engine for all five leagues, the NFL v6.3 method: the line is the baseline, the model learns only a correction on top of it. Ridge (every weight starts at 0, meaning "the line is right") vs a small residual MLP (8 tanh units, 5 seeds) on top of ridge. Lambda and MLP decay tuned on two early seasons only, then walk-forward season by season, then a holdout season that never affects any choice. Week-block bootstrap, Holm across each league's tests, edge-only bets.
- `model/backtesting/league-v6.3-prior.json`: every setting, feature list, threshold, the headline tests and the go-live rule, written before the runs. Each report prints a SHA-256 of the shared rules plus that league's section.
- **Headline tests** per market and model: *closing slope* (does the correction predict result minus closing line?) and, where openers exist, *open-to-close move slope* (does the line later move the way the model leaned? A continuous form of CLV where every game counts, not only the few bets). Bet-level ROI and CLV are exploration only.
- **Go-live rule** (paper only): the selected model (ridge unless the MLP is significantly better) must pass at least one Holm test for that market, with every headline estimate above 0.
- **Data check** (added after the MLB run, see below): if the closing line doesn't predict results (slope under 0.5), the market is marked DATA FAILED and nothing about it counts.
- Feature builders, all using only earlier dates: `model/features/cfb-v63.js` (the v6.1 college features + CFBD openers), `sbr-v63.js` (NHL/MLB: Elo, goal/run form, scoring form, rest, back-to-backs), `cbb-v63.js` + `cbb-extract.py` (hoopR), `ufc-v63.js` (fighter Elo, experience, layoff, streak, age, reach, height).
- Tests: `node test/league-v6.3.test.js` (odds math, CLV signs, Holm, isolation, no feature sees its own or a later game).

## Free data found tonight (none of it was on disk)
- **NHL and MLB lines 2011–2021**: SportsBookReview archive (opening + closing moneylines and totals) from github.com/flancast90/sportsbookreview-scraper, copied to `data/raw/sbr/`. Its dates are wrong for some rows (NHL bubble playoffs and the 2021 season); the builder rebuilds the year from the season. NHL lines pass the data check. **MLB totals do not** (slope 0.27: lines and scores don't belong together), and about 60% of MLB moneyline pairs fail the price check.
- **UFC odds Nov 2014 – Dec 2023**: github.com/jansen88/ufc-data (UFCStats results + betmma.tips prices), `data/raw/ufc/`. One price per fighter, no openers. Its career-stat columns are post-fight snapshots and are never used.
- **College basketball spreads 2013–2022 seasons**: inside the hoopR play-by-play already on disk (`game_spread`, ESPN). No totals, no openers, none in 2012 or 2024. The `home_favorite` flag is sometimes wrong, flipping the sign: the first run showed a fake +48% ROI from it. A pregame-only filter now drops 66 lines whose favorite contradicts a 250+ point Elo gap; smaller flips can't be detected.

## Results (test seasons; holdout never used for choices)
| League | Market | Closing slope (ridge) | Line-move slope | Bets / ROI (ridge, close) | Holdout | Verdict |
|---|---|---|---|---|---|---|
| CFB 2017–25 | spread | 0.95 (0.38 to 1.53) PASS | 0.18 (0.07 to 0.31) PASS | 47 bets, −2.5%, not proven | 2026: 1.98 (0.67 to 2.91) | **passes**, paper |
| CFB | total | 1.22 (0.25 to 2.29) PASS | 0.36 (0.12 to 0.61) PASS | 27 bets, −1.0%, not proven | 2026: −0.75 (−3.6 to 1.7) | **passes**, paper |
| NHL 2015–20 | moneyline | −1.79 (−7.1 to 3.3) FAIL | 29.8 (−9.8 to 71.5) FAIL | 0 bets | 2021: 23.4 (10.8 to 37.1) | no edge, shadow |
| NHL | total | 3.20 (−1.5 to 8.2) FAIL | 3.43 (1.74 to 5.74) PASS | 0 bets | 2021: 1.97 (−9.1 to 13.1) | passes on line moves only, paper |
| MLB 2015–20 | moneyline | −0.31 (−1.7 to 1.1) FAIL | −5.2 (−12.9 to 2.3) FAIL | 155 bets, +1.4%, not proven | 2021: 0.07 | no edge |
| MLB | total | — | — | (fake +13.5%) | — | **DATA FAILED** |
| CBB 2017–21 | spread | 1.32 (0.64 to 2.06) PASS | no openers | 0 bets | 2022: −0.09 (−0.75 to 0.61) | rule says pass; Claude: don't trust |
| MMA 2018–22 | moneyline | 0.38 (−0.44 to 1.16) FAIL | no openers | 333 bets, −1.5%, not proven | 2023: 1.25 (−0.56 to 3.01) | no edge |

How to read it:
- **College football is the real lead**, and it matches v6.1/v6.2 (CFB spreads came from efficiency and rest): the corrections predict both the result and later line moves, and the spread holdout agrees. But the corrections are small (ridge chose a strong penalty), so few games clear 2 points and **no ROI is proven**. Bowl season is the live test.
- **NHL totals** pass only because the market later moves toward the model (mostly the `line_level` term: extreme opening totals get pulled back). Corrections are tiny, so expect zero paper bets; the paper log measures whether the moves repeat live. Note the NHL ML MLP's line-move slope also passed, but ridge is the selected model.
- **MLB**: the only free lines on hand are broken for totals; the moneyline has no edge. MLB is also in its offseason, so there's nothing to paper-test until spring. A better free MLB source (with starting pitchers from Retrosheet) is the next step if MLB matters.
- **College basketball** passes on history but fails its holdout, and the data has known sign errors that can fake an edge. Treat it as unproven. There's no live CBB feed either (hoopR is parquet; Node can't read it).
- **MMA**: nothing beats the line.
- Every ROI figure is "not proven" except MLB totals, and that one is a data artifact (the data check catches it). The lesson from v5 still holds: a big ROI is a data bug until proven otherwise.

## Live paper tracking (starts with the next 9 AM run)
- `tools/paper-league.js --league cfb|nhl`: logs every upcoming game once per market at the first line the recorder saw, with the correction. A paper bet is flagged only for markets that passed and only above the threshold; everything else is a shadow row. `--report` prints record, ROI, bet CLV and the live line-move slope. Log: `Logs/paper-<league>-v63.jsonl`.
- `tools/paper-daily.js` now also refreshes the NHL schedule (`model/ingest/nhl.js --only schedule`), rebuilds the CFB rows and refits CFB (`--refit-only`), then runs both leagues and their reports.
- `tools/pregame-lines.js` / `record-picks.js`: the recorder now saves NHL, NBA, CBB and MLB lines too (it was NFL and CFB only), plus moneylines (`ml_h`, `ml_a`). **The recorder must be running** for any of this to get lines.
- Live NHL features come from the NHL API schedule files (Utah = the Coyotes' history). The models were fit on SBR-era features with the same definitions.

## Reasonable calls made without asking
- Zero starting weights (no informed priors) for the new leagues; NFL v6.3's priors came from earlier NFL runs that these leagues don't have.
- The opening-CLV headline test became the line-move slope, because the bet-level version had almost no bets (NHL had 1). This was changed after the first NHL run, before the others; the engine and rules were still being written. Bet CLV is still reported.
- Holdout = the last season with lines (NHL/MLB 2021, CBB 2022, MMA 2023, CFB 2026).
- MLP: 5 seeds, at most 200 epochs, patience 15 (NFL used 300 epochs, patience 20) to keep runs to a few minutes.

## Run it again
```
cd ~/Documents/SportbettingAlgo
node model/features/cfb-v63.js && node model/backtesting/league-v6.3.js --league cfb
node model/features/sbr-v63.js --league nhl && node model/backtesting/league-v6.3.js --league nhl
node model/features/sbr-v63.js --league mlb && node model/backtesting/league-v6.3.js --league mlb
python3 model/features/cbb-extract.py && node model/features/cbb-v63.js && node model/backtesting/league-v6.3.js --league cbb
node model/features/ufc-v63.js && node model/backtesting/league-v6.3.js --league mma
node test/league-v6.3.test.js
```
Full reports: `model/backtesting/results/<league>-v6.3.md`.
