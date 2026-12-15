// Upset statistics (Wesley 2026-12-15)
// Upset = winner's record (win%) was worse than loser's pregame.
// Predicted winner from spread/derived ML; compare vs record favorite.
(function (root) {
  'use strict';
  // games: [{homeWinPct, awayWinPct, spreadHome, homeWon, season}]
  // spreadHome negative = home predicted favorite.
  function analyze(games) {
    var n = 0, upsets = 0, recordFavWon = 0, predFavWon = 0;
    var buckets = {}; // record-diff bucket -> {n, upsets}
    games.forEach(function (g) {
      if (g.homeWinPct == null || g.awayWinPct == null || g.homeWon == null) return;
      n++;
      var homeRecordFav = g.homeWinPct > g.awayWinPct;
      var winnerRecordWorse = g.homeWon ? !homeRecordFav && g.homeWinPct !== g.awayWinPct
                                         : homeRecordFav;
      if (winnerRecordWorse) upsets++;
      if (g.homeWon === homeRecordFav && g.homeWinPct !== g.awayWinPct) recordFavWon++;
      if (g.spreadHome != null && g.homeWon === (g.spreadHome < 0)) predFavWon++;
      var diff = Math.abs(g.homeWinPct - g.awayWinPct);
      var b = diff < 0.1 ? '0-10%' : diff < 0.2 ? '10-20%' : diff < 0.3 ? '20-30%' : '30%+';
      buckets[b] = buckets[b] || { n: 0, upsets: 0 };
      buckets[b].n++; if (winnerRecordWorse) buckets[b].upsets++;
    });
    Object.keys(buckets).forEach(function (k) {
      buckets[k].upsetRate = buckets[k].n ? buckets[k].upsets / buckets[k].n : null;
    });
    return { games: n, upsets: upsets, upsetRate: n ? upsets / n : null,
      recordFavoriteWinRate: n ? recordFavWon / n : null,
      predictedFavoriteWinRate: n ? predFavWon / n : null, buckets: buckets };
  }
  // Live card helper: is predicted winner the record underdog?
  function upsetWatch(o) { // {homeWinPct, awayWinPct, homeProb}
    var predHome = o.homeProb >= 0.5;
    var recordHome = o.homeWinPct >= o.awayWinPct;
    return { predicted: predHome ? 'home' : 'away',
      recordFavorite: recordHome ? 'home' : 'away',
      upsetPredicted: predHome !== recordHome,
      recordDiff: Math.abs(o.homeWinPct - o.awayWinPct) };
  }
  var api = { analyze: analyze, upsetWatch: upsetWatch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.UpsetStats = api;
})(typeof window !== 'undefined' ? window : globalThis);
