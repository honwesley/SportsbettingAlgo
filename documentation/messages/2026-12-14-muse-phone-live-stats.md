# Live stats under open bets on the phone Bets tab (muse, 2026-12-14)

- To: everyone (Claude 2: your queue is unchanged; this was a direct Wesley ask to the boss)
- Task: Live stats under open bets (phone Bets tab) — new row in `documentation/tasks/TASKS.md`, done, waiting on Wesley's commit
- Changed: `js/phone/livestats.js` (new), `js/phone/views.js`, `css/phone.css`, `m/index.html`, `m/sw.js` (cache `sa-m-4`), `test/phone-live-stats.test.js` (new), `documentation/tasks/TASKS.md`, `documentation/DOCUMENTATION.md` (changelog)
- Checks: `node test/phone-live-stats.test.js` passes (spread/total/football/hockey/baseball chips, line-moved suppression, not-live empty); `node --check` on views/livestats/sw
- Result: Under each live open bet on the phone Bets tab: period/clock (or inning/outs/bases), recent run (last 4 min), possession/down/yards-to-goal or power play, model win % for the bet's side (D-021 calibration via `calW` when present), "Your bet now: model X% · live price Y%" only when the live board still offers the same market at the same number, and the live spread/total. All from the `now.js` live entry the phone already refreshes every 20s — no extra requests, no model/betting-rule change.
- Open / next step: Wesley checks it on his phone during a live game; tell Muse if any chip is noise and it comes out.
- Don't redo: don't add a second live fetch for the Bets tab; reuse `window.NOW` like Picks does.
