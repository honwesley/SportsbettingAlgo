# Unidirectional Total — H-NBA-115 Mean Shift

**Classification: Pregame strategy.**

Low-frequency, win-first NBA totals strategy. Paper only.

## The idea in plain words

The Straddle (bet Over listed+X and Under listed−X) and In-Range (Over listed−X and Under listed+X) structures create **no edge by themselves**. Forward test on SA @ CLE (2026-12-15, listed 225.5) showed Robinhood prices the tails almost exactly at historical fair value, and the vig (~103% same-line Over+Under) plus two legs of fees make both structures negative EV at every width. In-Range guarantees hitting at least one leg, but you overpay for that guarantee: at ±5, cost 62+64 = 126¢ + fees, payout 200¢ inside / 100¢ outside, EV ≈ −7.3¢ per contract pair on Gold.

Edge has to come from knowing something the listed total does not. That is what the previous model does: **H-NBA-115 shifts the mean of the total in one direction.** If the model says the true total is a few points above the opening/listed total, bet one leg in that direction (Over), or an alternate/in-range shifted up. One leg = one vig, one fee, instead of two.

## The hypothesis (H-NBA-115)

Opening total is close to correct (mean actual − opening ≈ +0.48, SD ≈ 18.24, n = 3,018), but a fitted correction improves it:

```
correction = 0.214·pace_dev
           + 0.176·eff_total_gap
           − 0.051·b2b_count
           − 0.102·luck3_sum
           + 0.072·ou10_sum
           − 0.106·ftr
           + 0.160·altitude
           − 0.676·missing_sum
           + 0.529·tank_sum
```

- Inputs: pace deviation, efficiency gap, back-to-backs, recent shooting luck, recent over/under tendency, free-throw rate, altitude (Denver/Utah), missing players (biggest weight, negative), tanking (positive).
- Model total = opening/listed total + correction.
- Out-of-sample: fitted weights roughly doubled CLV vs prior weights (CLV ≈ 1.20 pts at threshold 2, n ≈ 163). Directional hit rate vs opening: ~53% at |correction| ≥ 1.5, ~55% at ≥ 2, ~59% at ≥ 2.5, ~65% at ≥ 3 (small n). **No proven ROI yet** — CLV/directional evidence only, needs fresh forward confirmation (frozen paper version H-NBA-270; paper picks were reset 2026-12-15).

## Entry rules (low-frequency, win-first)

Wesley does not trade high frequency: capital and confirmation time are limited, entries happen only when he is online and can check the live price. So the strategy waits for large corrections and prioritizes win probability over tiny edge (90% win / 10% edge scoring, D-028).

1. Compute the correction for every NBA game vs the **opening** total (opening lines are softer; closing lines are sharp).
2. Candidate only if **|correction| ≥ 2** points. Bigger is better; ≥ 2.5–3 is the high-conviction zone.
3. Direction: correction ≥ +2 → Over side; correction ≤ −2 → Under side. Never bet both sides.
4. Price cap: **≤ 80%** (D-027). Prefer the main line; use an alternate total only if it is priced cheaper than fair under the shifted mean (model total, SD ≈ 18). An in-range shifted toward the correction is allowed, but the shifted single leg is the default.
5. Re-evaluate at the live price before entry (live lines lag 1–2 minutes; stale prices created false edges before). If the live price has moved to/through fair value under the shifted mean, pass. No offline fills — paper log only when actually online.
6. Staking: **quarter-Kelly**, tiered by correction size (2–2.5 = 1u, 2.5–3 = 1.5u, 3+ = 2u, capped by quarter-Kelly). Paper only.

## Fees (Robinhood Gold)

Wesley is on Robinhood Gold: commission = min(ceil¢(0.05 · p · (1−p) · c), $0.01·c), plus exchange fee up to $0.01/contract. No NFA fee on event contracts. See `../robinhood-fees/FEES.md`. Fees must be included in the effective price before any verdict; a single leg pays them once, which is another reason the unidirectional bet beats the two-leg structures.

## Why this fits win-first

- A shifted mean raises the true win probability of the chosen side above the quoted price; scoring entries 90/10 (win/edge) selects the most likely winners among candidates.
- Few entries (only |correction| ≥ 2 games) means each can be confirmed live, matching low-frequency trading.
- It does **not** guarantee winning: SD ≈ 18 points means even a correct +3 shift loses often. Win-first changes which bets are taken, not the variance of a single game.

## Risks / open questions

- No proven ROI. Evidence is CLV and directional hit rate vs opening lines; closing-line and forward paper results are the real test.
- Correction is fitted on 2023+ opening-line data (n = 3,018); weights may decay as the market adjusts.
- Missing-player and tanking inputs need timely, leakage-free data (no confirmed pregame lineups/injury timestamps in historical data).
- Alternate-total prices cannot be backtested (no historical alternate quotes); alternate/in-range variants are forward-test only, like The Straddle and In-Range (`../wesley-tests/`).
- If the live price already reflects the correction (line moved), there is no bet — pass and log the pass.

## Forward-test protocol

1. Daily: generate NBA picks, record correction, listed/opening total, live price at decision time, verdict (TAKE/WATCH/PASS), paper stake.
2. Log passes too (price moved / correction too small) to measure selection.
3. Settle vs final total; track hit rate, CLV vs closing total, and paper P&L by correction tier (2–2.5 / 2.5–3 / 3+).
4. Review after 50–100 fresh paper bets before any real-money consideration.
