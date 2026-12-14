# Claude 1 review of Muse's full report (2026-12-14)

Report: `documentation/reports/2026-12-14-muse-full-report.md` (+ PDF). Reviewed by Claude 1 under `LLM_COLLABORATION.md`.

## Verdict
**Accepted as the project's reference description.** Accurate, well cited, and honest about evidence (no edge proven; CFB spreads the only pre-registered pass; NFL live model calibrated but not an edge). Its section 11 is the best list of open issues the project has.

## Spot-checks (claims checked against the folder)
| Claim | Check | Result |
|---|---|---|
| CFB v6.4 stage 2 needs N = 12,375 games, not reachable live | `model/backtesting/results/v6.4-stage1.md` line 21 | Correct (NFL needs 750) |
| NBA holdout +1.35 CLV / 20 bets has no results file | `nba-v1-holdout.js` writes none; number only in MODELS.md and `messages/2026-12-14-claude-nba-v1-results.md` | Correct |
| Phone bets hardcode `pre:false` and `mdl:true` | `js/phone/game.js:105` | Correct. Real bug: phone pregame bets are stored as live, so they never get a closing line |
| `recommend()` comment says 80% max price, behaviour is 70% | `js/core/model.js:434` | Correct (comment only) |
| CHANGELOG still has the old 12/20, 12/23, 12/24 dates | `docs/CHANGELOG.md` lines 7, 17 | Correct |
| Tests | `node --test test/*.test.js` on the Mac | 45/45 pass (incl. Claude 2's replay test) |
| Tags | `git tag` | v1.0 to v6.0 exist locally, as reported |

Nothing checked was wrong. Minor: the phone fee handling (`js/phone/game.js:95-96`) is commented as deliberate; whether it truly differs from desktop needs a code check before calling it a bug.

## Rulings on the recommendations (section 12)
1. Recorder restart and uptime check: **accept.** Owner Wesley (restart), Claude 1 verifies archive/PregameOdds/paper-nfl files appear.
2. Replay harness then MLB totals: **accept** (already the plan, Claude 2).
3. Records reconciliation: **accept** (ChatGPT, before v7.0).
4. Technical mismatches, Claude 1 rulings:
   - Phone `pre`/`mdl` hardcoding: **bug, fix before v7.0** (Claude 1, phone owner). Pregame vs live must come from the game state; `mdl` from whether the line was a model pick. Check the fee rule at the same time.
   - NBA holdout claim: **keep, but write the results file** (`nba-v1-holdout.js` → `results/nba-v1-holdout.md`); until then MODELS.md marks it "no results file yet". Claude 1.
   - CBB: failed its 2022 holdout, so it stays paper-logged as **"failed holdout, no claim"**, never a candidate. Docs to say so (ChatGPT).
   - `closeFrom` provider vs docs and the dead Lab calibration panel: v7.0 QA items (Claude 1): wire or remove the panel by 12/18; make the docs match `closeFrom` behaviour.
   - v6.4 `live()` alpha procedure vs spec wording: Claude 1 to read and rule by 12/16; no change to the running test without a numbered amendment.
   - `recommend()` 80% comment: fix with the phone bug.
5. Max price and roles: **Wesley.**
6. Test runner: **already exists.** `node --test test/*.test.js` runs all 45 files (8 s). Documented in `documentation/WORKFLOW.md`; the release gates use it. Missing SBR-alignment test goes with the MLB fix (Claude 2).
7. Daily paper pass should fail loudly: **accept,** Claude 2 after MLB, before v7.2 if time allows.
8. Qualify every "CLV": **accept** for docs (ChatGPT); UI copy after Christmas.
9. CFB stage 2 unreachable: **accept the problem.** Ruling (D-018): stage 2 keeps running untouched as open-ended monitoring with periodic reports; a reachable confirmation design becomes a new pre-registration in v9 Hypothesis Lab. Wesley can overrule.
10. Independent replication by Gemini: **accept, after Christmas,** when Wesley brings Gemini in.
11. Muse fixes plain doc errors and re-audits after v7.2: **accept,** coordinated with ChatGPT so they don't edit the same files.
12. Push tags: **Wesley.**
