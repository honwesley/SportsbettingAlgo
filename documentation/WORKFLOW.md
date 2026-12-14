# How Wesley works (rules for any AI on this project)

## The repo and the folder
- GitHub repo: `honwesley/SportsbettingAlgo` (with an **s**). Live site on GitHub Pages: https://honwesley.github.io/SportsbettingAlgo/index.html (phone site: `/SportsbettingAlgo/m/`).
- Local folder on Wesley's Mac: `~/Documents/SportbettingAlgo` (**no s** after "Sport"). Both spellings are correct where they appear; don't "fix" either.

## Git
- **Wesley commits and pushes himself.** Don't commit or push for him.
- **Always `git add .`**, never a list of files.
- After every change, give him ready-to-paste commands with a specific message:
  ```
  cd ~/Documents/SportbettingAlgo && git add . && git commit -m "<specific message>" && git push
  ```
- **Versions are git tags** `vMAJOR.MINOR` (renumbered on 2026-12-12; a new major = a significant update). When Wesley names a version, update `docs/CHANGELOG.md` (move the "Next (not tagged yet)" items under the new version) and `documentation/VERSIONS.md`, and give the tag commands:
  ```
  cd ~/Documents/SportbettingAlgo && git tag vX.Y && git push origin vX.Y
  ```

## How he wants to work
- One item at a time, from a checklist he picks.
- **Free data only.** He won't pay for any data source or API.
- Desktop site first; the separate phone site (`m/`) started early on Dec 14 and he wants everything on the phone as a small, minimal version that never needs the desktop.
- **Focus (Dec 14): predicting who wins**, not only beating the odds. Edge-only betting was recommended by Claude (win-first picks lose money in backtests); keep both views visible and say which one a result is about.
- **Release goal:** everything done and pushed by **Sunday 2026-12-20**, ready to bet the **Christmas games (12/25)**. Plan spreadsheet: `Release plan 12-13 to 12-20.xlsx` in the repo folder (gitignored, on his Mac only).
- Keep the documentation in this folder updated after every work session (see README.md).
- **Apple Calendar completion rule:** never delete a completed Sports Algo event. Rename it to `SA: COMPLETED — <task>` and add `Status: Completed YYYY-MM-DD` plus the verifying commit/result to its description. Leave unfinished events unchanged; do not mark them complete merely because work started.

## How model work is run
- Dec 13 to early Dec 14: Claude wrote a brief in `messages/`; Wesley gave it to another AI (Codex, ChatGPT, Grok) to write the script; he ran it in Terminal and pasted the output back for Claude to review.
- From Dec 14: Claude also writes, runs and tests scripts itself on his Mac (Node is available there). Both ways are fine.
- Rules for every model result: state limitations and missing data; never present an untrained or in-sample result as measured performance; correct for multiple tests (Holm); pre-register confirmation tests (rules fixed in a file with a SHA-256 before the data is looked at); treat any big ROI as a data bug until proven otherwise.

## Environment notes (for AIs with tool access)
- ESPN and Jolpica are blocked from Claude's cloud container and from the shell on the Mac's sandbox; ESPN downloads have to run in Wesley's own Terminal (or be checked in a real browser). GitHub is reachable from the cloud container, so GitHub-hosted datasets can be fetched there and copied over.
- `data/`, `Logs/`, `LiveOdds/`, `PregameOdds/`, `_archive/`, `Claude outputs/` are gitignored and exist only on the Mac. `data/` is about 1 GB+.
- Tests: `node test/<name>.test.js` (one file per area, no test framework, no dependencies).
