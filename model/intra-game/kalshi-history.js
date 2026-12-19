#!/usr/bin/env node
// Download Kalshi's price history for every settled total market in a series (the main line and every alt strike).
// Public market data: no account or key. Resumable: games already saved are skipped, so re-run it any time.
//   cd ~/Documents/SportbettingAlgo && node model/intra-game/kalshi-history.js                     # NBA (KXNBATOTAL)
//   cd ~/Documents/SportbettingAlgo && node model/intra-game/kalshi-history.js KXNCAAMBTOTAL 30   # college basketball
// Optional 2nd argument: hours of candles to keep per game, ending 1h after the game's expected end (default 7).
// NBA writes to model/intra-game/kalshi-history/; any other series to model/intra-game/kalshi-history-<series>/
// markets.json (every market: strike, result, final total, times) and one
// <event>.json.gz per game with 1-minute candles per strike: [unix_ts, yes_bid, yes_ask, last_price, volume] (dollars).
// Kalshi moves older settled markets to /historical/* endpoints; this reads both.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const API = 'https://api.elections.kalshi.com/trade-api/v2';
const SERIES = (process.argv[2] || 'KXNBATOTAL').toUpperCase();
const HOURS = Math.max(1, +process.argv[3] || 7);
const OUT = path.join(__dirname, SERIES === 'KXNBATOTAL' ? 'kalshi-history' : 'kalshi-history-' + SERIES.toLowerCase());
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function get(url, tries = 6) {
  for (let i = 0; i < tries; i++) {
    const wait = 120 - (Date.now() - last); if (wait > 0) await sleep(wait); last = Date.now(); // ~8 requests a second
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' } });
      if (r.status === 429 || r.status >= 500) { await sleep(1000 * 2 ** i); continue; }
      if (!r.ok) return { _status: r.status, _text: (await r.text()).slice(0, 200) };
      return await r.json();
    } catch (e) { await sleep(1000 * 2 ** i); }
  }
  return { _status: 'failed' };
}
async function listMarkets(base, extra) {
  const out = []; let cursor = '';
  for (let page = 0; page < 500; page++) {
    const j = await get(`${API}${base}?series_ticker=${SERIES}&limit=1000${extra}${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`);
    if (j._status) { console.log('  ' + base + ': HTTP ' + j._status + ' ' + (j._text || '')); break; }
    out.push(...(j.markets || []));
    cursor = j.cursor; if (!cursor || !(j.markets || []).length) break;
  }
  return out;
}
const num = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
const close = o => { if (o == null) return null; if (typeof o !== 'object') return num(o);
  const v = num(o.close_dollars ?? o.close); return v == null ? null : v > 1.0001 ? v / 100 : v; }; // cents -> dollars if needed
const tsOf = s => Math.floor(Date.parse(s) / 1000);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const cut = await get(API + '/historical/cutoff');
  console.log('Kalshi historical cutoff: ' + JSON.stringify(cut));
  console.log('listing settled ' + SERIES + ' markets...');
  const live = await listMarkets('/markets', '&status=settled');
  const hist = await listMarkets('/historical/markets', '');
  const byTicker = new Map();
  for (const m of hist) byTicker.set(m.ticker, { ...m, _hist: true });
  for (const m of live) byTicker.set(m.ticker, { ...m, _hist: false });
  const markets = [...byTicker.values()].filter(m => m.ticker.startsWith(SERIES + '-'));
  console.log('  ' + live.length + ' from live, ' + hist.length + ' from historical, ' + markets.length + ' total');
  fs.writeFileSync(path.join(OUT, 'markets.json'), JSON.stringify(markets.map(m => ({ ticker: m.ticker, event: m.event_ticker, strike: num(m.floor_strike), type: m.strike_type,
    result: m.result, final: num(m.expiration_value), open_time: m.open_time, close_time: m.close_time, exp_time: m.expected_expiration_time || m.expiration_time || null, hist: m._hist,
    volume: num(m.volume_fp ?? m.volume), title: m.title || m.yes_sub_title || '' })), null, 0) + '\n');
  const events = new Map(); for (const m of markets) { if (!events.has(m.event_ticker)) events.set(m.event_ticker, []); events.get(m.event_ticker).push(m); }
  const evs = [...events.keys()].sort();
  console.log(evs.length + ' games (' + evs[0] + ' .. ' + evs[evs.length - 1] + ')');
  let done = 0, skipped = 0, failed = 0;
  for (const ev of evs) {
    const file = path.join(OUT, ev + '.json.gz');
    if (fs.existsSync(file)) { skipped++; continue; }
    const ms = events.get(ev);
    // anchor on the expected expiration (a few hours after tip): low strikes close early once the game passes them,
    // so their close_time can be mid-game. Fall back to the close times if no expiration is given.
    let times = ms.map(m => m.expected_expiration_time).filter(Boolean).map(tsOf).filter(Number.isFinite);
    if (!times.length) times = ms.map(m => m.close_time).filter(Boolean).map(tsOf).filter(Number.isFinite);
    const endTs = Math.min(...times) + 3600, startTs = endTs - HOURS * 3600;
    const out = { event: ev, start_ts: startTs, end_ts: endTs, strikes: [] };
    // only strikes within 24 points of where the trading was (the busiest strike): far strikes are 1c/99c all game
    const vol = m => num(m.volume_fp ?? m.volume) || 0, busiest = ms.slice().sort((a, b) => vol(b) - vol(a))[0], center = num(busiest.floor_strike);
    let bad = 0;
    for (const m of ms.filter(m => Math.abs(num(m.floor_strike) - center) <= 24).sort((a, b) => num(a.floor_strike) - num(b.floor_strike))) {
      const url = m._hist ? `${API}/historical/markets/${m.ticker}/candlesticks?start_ts=${startTs}&end_ts=${endTs}&period_interval=1`
        : `${API}/series/${SERIES}/markets/${m.ticker}/candlesticks?start_ts=${startTs}&end_ts=${endTs}&period_interval=1`;
      const j = await get(url);
      if (j._status) { bad++; if (bad <= 2) console.log('  ' + m.ticker + ': HTTP ' + j._status + ' ' + (j._text || '')); continue; }
      const c = (j.candlesticks || []).map(k => [k.end_period_ts, close(k.yes_bid), close(k.yes_ask), close(k.price), num(k.volume_fp ?? k.volume)]);
      out.strikes.push({ ticker: m.ticker, strike: num(m.floor_strike), result: m.result, candles: c });
    }
    if (!out.strikes.length) { failed++; continue; }
    fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(out)));
    done++;
    if (done % 10 === 0) console.log('  ' + done + ' games saved (' + skipped + ' already had, ' + failed + ' failed) ... ' + ev);
  }
  console.log('DONE: ' + done + ' new games saved, ' + skipped + ' already saved, ' + failed + ' failed. Folder: ' + path.relative(process.cwd(), OUT) + '/');
})();
