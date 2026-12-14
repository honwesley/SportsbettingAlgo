// Finished-game archive for the recorder. Each ESPN summary is kept once, gzipped, with the
// scoreboard row that discovered the final. The summary contains play-by-play, period scores,
// box score and pickcenter/closing-line data used by future live replay backtests.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const safe = value => String(value == null ? '' : value).replace(/[^a-zA-Z0-9._-]+/g, '_');
const pacificDay = value => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(date);
};

function make(root, fetcher = global.fetch) {
  root = path.resolve(root);
  const file = (sport, day, id) => path.join(root, safe(sport), safe(day), safe(id) + '.json.gz');
  const exists = (sport, day, id) => fs.existsSync(file(sport, day, id));

  async function game(sport, row, summaryUrl) {
    const id = row && row.id, day = pacificDay(row && row.t);
    if (!sport || id == null || !day || !summaryUrl) return { status: 'invalid' };
    const dest = file(sport, day, id);
    if (fs.existsSync(dest)) return { status: 'exists', file: dest };
    if (typeof fetcher !== 'function') return { status: 'failed', error: 'fetch is unavailable' };
    try {
      const response = await fetcher(summaryUrl, { cache: 'no-store' });
      if (!response || !response.ok) return { status: 'failed', error: 'HTTP ' + (response && response.status || 'error') };
      const summary = await response.json();
      if (!summary || typeof summary !== 'object' || Array.isArray(summary)) return { status: 'failed', error: 'summary is not JSON object' };
      const record = {
        format: 'sports-algo-game-archive', version: 1, archived_at: new Date().toISOString(),
        sport, game_id: String(id), game_date: day, scoreboard: row, summary
      };
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = dest + '.' + process.pid + '.tmp';
      fs.writeFileSync(tmp, zlib.gzipSync(Buffer.from(JSON.stringify(record) + '\n')));
      // Another pass/process may have won the race. Its complete archive is equally authoritative.
      if (fs.existsSync(dest)) fs.unlinkSync(tmp); else fs.renameSync(tmp, dest);
      return { status: 'saved', file: dest };
    } catch (error) {
      return { status: 'failed', error: error && error.message || String(error) };
    }
  }

  return { root, file, exists, game, day: pacificDay };
}

module.exports = { make, pacificDay };
