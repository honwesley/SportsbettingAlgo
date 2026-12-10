#!/bin/bash
# Sports Algo paper-pick recorder. Double-click it, or add it to Login Items so it starts by itself
# (System Settings → General → Login Items → + → this file).
# It keeps the Mac awake while it runs (the screen can still turn off), restarts the recorder if it ever stops,
# and keeps a log in Logs/recorder.log. Close this window (or press Ctrl+C) to stop it.
cd "$(dirname "$0")/.." || exit 1
mkdir -p Logs
trap 'echo; echo "Stopped."; exit 0' INT TERM
echo "Sports Algo recorder · close this window to stop it"
while true; do
  caffeinate -i node tools/record-picks.js 2>&1 | tee -a Logs/recorder.log
  echo "$(date '+%b %d %-I:%M %p')  recorder stopped; starting again in 30 seconds" | tee -a Logs/recorder.log
  sleep 30
done
