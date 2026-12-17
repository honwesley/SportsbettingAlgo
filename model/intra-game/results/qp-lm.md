# Quarter Pace x Line Move

Generated 2026-12-17T09:35:37.747Z by model/intra-game/qp-lm.js. 13221 games with quarters (2016–2026); 3548 with a walk-forward Line Move prediction (2024-02-01 on).

Pace = quarter total minus close/4 (Q4 includes overtime). Positive = scored more than the closing total implied.

## Part 1: how each quarter relates to the close, by what Line Move says

### By Line Move factor score (all games; high = factors point to a higher total)

| lm_score | games | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close | over % |
|---|---|---|---|---|---|---|---|
| bottom 10% | 1323 | +0.43 | +0.49 | -0.27 | -0.63 | +0.03 ± 0.50 | 49.3% |
| 10–30% | 2644 | +0.66 | +0.44 | +0.48 | -0.54 | +1.03 ± 0.36 | 51.2% |
| middle 40% | 5288 | +0.57 | +0.39 | +0.12 | -0.55 | +0.53 ± 0.25 | 50.6% |
| 70–90% | 2644 | +0.41 | +0.22 | +0.11 | -0.42 | +0.32 ± 0.35 | 49.6% |
| top 10% | 1322 | -0.30 | -0.00 | +0.24 | -0.57 | -0.63 ± 0.48 | 49.1% |

### By Line Move predicted move (opener sample)

| lm_pred | games | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close | over % |
|---|---|---|---|---|---|---|---|
| ≤ −1.5 (down) | 244 | +0.57 | -0.47 | +0.55 | -0.45 | +0.20 ± 1.28 | 48.0% |
| −1.5 to −0.5 | 813 | +0.39 | +0.09 | +1.03 | -0.68 | +0.83 ± 0.61 | 52.2% |
| flat | 1264 | +0.60 | -0.08 | +0.76 | -1.34 | -0.06 ± 0.49 | 48.7% |
| +0.5 to +1.5 | 816 | +0.16 | +0.14 | +0.59 | -0.54 | +0.35 ± 0.62 | 50.7% |
| ≥ +1.5 (up) | 411 | +0.07 | +0.22 | +0.37 | -0.84 | -0.17 ± 0.88 | 50.5% |

### By how far the market moved (opener sample)

| lm_actual | games | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close | over % |
|---|---|---|---|---|---|---|---|
| dropped 3+ | 814 | +0.08 | +0.21 | +0.39 | -1.26 | -0.57 ± 0.61 | 46.5% |
| dropped 1–2.5 | 720 | +0.46 | +0.03 | +0.88 | -0.49 | +0.87 ± 0.66 | 52.6% |
| no move | 432 | +0.25 | -0.05 | +0.74 | -1.11 | -0.17 ± 0.85 | 50.0% |
| rose 1–2.5 | 798 | +0.67 | -0.12 | +0.95 | -0.68 | +0.82 ± 0.64 | 51.1% |
| rose 3+ | 784 | +0.43 | -0.02 | +0.69 | -0.94 | +0.15 ± 0.64 | 50.6% |

### By what was left over: predicted − actual move (opener sample; + = should have gone higher)

| lm_left | games | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close | over % |
|---|---|---|---|---|---|---|---|
| ≤ −2 | 922 | +0.76 | -0.07 | +0.89 | -0.61 | +0.97 ± 0.60 | 52.8% |
| −2 to −0.75 | 491 | +0.72 | -0.35 | +0.54 | -1.36 | -0.44 ± 0.81 | 46.5% |
| about right | 633 | +0.71 | -0.19 | +0.89 | -0.82 | +0.60 ± 0.69 | 52.1% |
| +0.75 to +2 | 501 | -0.54 | +0.28 | +1.07 | -1.17 | -0.36 ± 0.80 | 49.4% |
| ≥ +2 | 1001 | +0.14 | +0.26 | +0.38 | -0.81 | -0.02 ± 0.56 | 48.5% |

### Correlations (|r| below ~0.017 all games / ~0.034 opener sample is noise)

| signal | sample | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close |
|---|---|---|---|---|---|---|
| lm_score | all | -0.025 | -0.017 | +0.003 | +0.007 | -0.014 |
| lm_score | opener | -0.032 | +0.027 | -0.006 | +0.017 | +0.005 |
| lm_pred | opener | -0.023 | +0.018 | -0.005 | -0.004 | -0.007 |
| lm_actual | opener | +0.013 | -0.012 | +0.016 | -0.000 | +0.008 |
| lm_left | opener | -0.022 | +0.018 | -0.018 | -0.001 | -0.011 |

Quarter-to-quarter carry (does a hot quarter continue?):

| | Q2 pace | Q3 pace | Q4+OT pace |
|---|---|---|---|
| Q1 pace | +0.053 | +0.017 | -0.014 |
| Q2 pace |  | +0.005 | +0.002 |
| Q3 pace |  |  | +0.052 |

## Part 2: chained quarter models, all games (walk-forward by season, 2019–2026)

chain = Q1 model, then Q2 given Q1, Q3 given Q1+Q2, Q4/OT given all three (each quarter its own weights; unplayed quarters are fed the chain's own predictions). "current" = the live Quarter Pace model; at pregame it is just the closing total.

### Does adding the Line Move factor score help? (n=9288 test games)

| stage | chain MAE | chain log loss | chain+LM MAE | chain+LM log loss | chain+extreme MAE | chain+extreme log loss | current MAE | current log loss | chain+LM beats chain (splits) | chain+extreme beats chain (splits) | current beats chain (splits) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pregame | 14.32 | 0.6923 | 14.32 | 0.6922 | 14.32 | 0.6923 | 14.34 | 0.6930 | 4/8 | 3/8 | 2/8 |
| after Q1 | 12.53 | 0.6916 | 12.54 | 0.6917 | 12.55 | 0.6923 | 12.54 | 0.6919 | 4/8 | 1/8 | 4/8 |
| halftime | 10.60 | 0.6900 | 10.60 | 0.6901 | 10.63 | 0.6912 | 10.61 | 0.6904 | 2/8 | 0/8 | 4/8 |
| after Q3 | 7.85 | 0.6807 | 7.85 | 0.6806 | 7.86 | 0.6814 | 7.82 | 0.6781 | 5/8 | 2/8 | 5/8 |

## Part 3: opener sample, with the predicted move and the leftover move (walk-forward by month)

### Line Move prediction / leftover (test months 2024-12 to 2026-12, n=2698)

| stage | chain MAE | chain log loss | chain+LM pred MAE | chain+LM pred log loss | chain+LM pred+left MAE | chain+LM pred+left log loss | current MAE | current log loss | chain+LM pred beats chain (splits) | chain+LM pred+left beats chain (splits) | current beats chain (splits) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pregame | 14.27 | 0.6943 | 14.28 | 0.6945 | 14.29 | 0.6950 | 14.25 | 0.6932 | 7/19 | 6/19 | 10/19 |
| after Q1 | 12.57 | 0.6945 | 12.57 | 0.6946 | 12.59 | 0.6953 | 12.54 | 0.6925 | 6/19 | 6/19 | 9/19 |
| halftime | 10.73 | 0.6941 | 10.73 | 0.6942 | 10.74 | 0.6945 | 10.71 | 0.6929 | 10/19 | 6/19 | 7/19 |
| after Q3 | 7.80 | 0.6763 | 7.81 | 0.6769 | 7.81 | 0.6767 | 7.74 | 0.6725 | 8/19 | 8/19 | 11/19 |

## Part 4: recorded live breaks vs the real live line

No recorded breaks matched games.csv yet (the newest games may not be in the cleaned data).

