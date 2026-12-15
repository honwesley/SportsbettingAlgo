# Prompt: generate 1,000 NBA betting-model hypotheses

Copy everything below the line into another LLM.

---

You are helping build an NBA betting model that is literally a stack of 200+ individual hypotheses. Each hypothesis will be frozen, backtested one by one on historical NBA data (games, box scores with starters/minutes/DNP, opening and closing spreads/totals/moneylines from 2023-24 on, closing lines from 2016-17 on, play-by-play summaries), given a verdict (Confirmed / Rejected / Inconclusive), and only confirmed ones enter the model.

Generate **1,000 hypotheses**. Rules:

1. Every hypothesis must be **falsifiable**: a specific claim with a direction, a population, and a measurable endpoint (closing-line value in points, cover rate vs 52.4% breakeven, slope of line movement, calibration, ROI). No vague claims like "momentum matters."
2. Every hypothesis must be **testable with the data above** — no data we don't have (no tracking data, no betting percentages, no injury-report timestamps, no confirmed pregame lineups). If it needs unavailable data, mark it `needs_data` and say what.
3. No duplicates or near-duplicates. Vary the mechanism, not just the threshold. Threshold variants are allowed only when the threshold itself is the claim.
4. Cover these families roughly evenly: schedule/rest/travel, pace and style, shooting regression, defense and matchups, players/lineups/rotations, market behavior (open vs close, favorites/underdogs, key numbers), live game state (runs, fouling, garbage time, quarter effects), context/motivation (revenge, tanking, seeding, streaks), environment/officiating, player props, team totals, quarter/half markets, model-construction (weights, thresholds, calibration).
5. For each hypothesis give exactly these fields, one JSON object per line (JSONL):
   - `id`: H-NBA-XXX (sequential)
   - `category`
   - `plain`: one sentence a non-expert understands
   - `claim`: the exact falsifiable claim with direction and population
   - `mechanism`: why the effect should exist (not just a correlation)
   - `market`: e.g. "total open", "spread close", "live total", "player props"
   - `endpoint`: the decisive metric
   - `min_effect`: smallest effect worth caring about
   - `data_needed`: fields required
   - `leakage_risk`: what could accidentally use future information, or "none"
6. Prefer hypotheses where the market might plausibly be wrong (opening lines, live lines, props, quarter markets) over closing-line claims, which are hardest to beat.
7. Include some hypotheses you expect to be **rejected** — knowing what doesn't work is valuable. Mark your honest prior: `prior_confidence`: 0-100 that it confirms.
8. Do not invent statistics or cite results. These are claims to test, not findings.

After the 1,000 hypotheses, add a second section: **Weighting ideas**. Given the data we have (listed at the top) and that the model is a stack of confirmed hypotheses, propose:
- A starting weight (in points) for each hypothesis family, and how you would scale weights by evidence strength (CLV size, sample size, confidence interval width)
- How to combine correlated hypotheses without double-counting (e.g. rest + back-to-back + travel all firing on the same game)
- Shrinkage rules: how much to discount a hypothesis confirmed on a small sample vs a large one
- Bet threshold ideas: how large the total correction must be before betting, and whether the threshold should differ by market (open vs close vs live)
- Stake sizing ideas tied to edge size and uncertainty (e.g. fractional Kelly caps)
- Which hypotheses you would weight highest before seeing any results, and why
- A proposed formula skeleton showing how the weighted hypotheses sum into one correction per market (spread, total, live)
Every weighting idea must itself be stated as a testable hypothesis with an endpoint, so it can enter the same registry and be verified or rebuked.

Output the 1,000 JSONL lines first, then the Weighting ideas section. No other introduction or summary. Work in batches of 100 if needed, keeping IDs sequential and avoiding repeats across batches; before each batch, list the categories you have covered least and fill those first.
