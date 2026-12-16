#!/bin/zsh
# Double-click on Mac to log a Quarter Pace snapshot.
# caffeinate keeps the Mac awake while this logger window is open.
# This does NOT run on iPhone; phone is for sending screenshots/numbers.
cd "$HOME/Documents/SportbettingAlgo" || exit 1
echo "Quarter Pace logger — paper only"
echo "Recorder is separate: run caffeinate -i node tools/record-picks.js in another Terminal if you want live odds archived."
echo ""
caffeinate -i node model/intra-game/log-quarter-pace.js
echo ""
echo "Done. Press Enter to close."
read -r _
