#!/bin/zsh
# Double-click on Mac: watch recorder LiveOdds archive, verify quarter breaks, auto-log Quarter Pace.
# Recorder must already be running separately. Ctrl+C stops watcher.
cd "$HOME/Documents/SportbettingAlgo" || exit 1
echo "Quarter Pace watcher — reading LiveOdds archive every 30s"
echo "Leave recorder running in its own Terminal. Leave lid open and plugged in (closing the lid sleeps the Mac even with caffeinate)."
echo ""
caffeinate -dims node model/intra-game/quarter-break-check.js --watch
