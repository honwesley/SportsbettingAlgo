#!/bin/zsh
# Double-click on Mac to archive live odds.
# caffeinate keeps the Mac awake while recorder runs. Leave lid open and plugged in.
# Ctrl+C stops recorder. Do not start a second copy if one is already running.
cd "$HOME/Documents/SportbettingAlgo" || exit 1
echo "Sports Algo live odds recorder — archiving LiveOdds"
echo "Paper bets NBA-only; recording/archiving continues. Leave this Terminal open, lid open, plugged in."
echo ""
caffeinate -dims node tools/record-picks.js
echo ""
echo "Recorder stopped. Press Enter to close."
read -r _
