#!/bin/bash
# Double-click to start the Sports Algo paper-pick recorder (Terminal opens; close it or press Ctrl+C to stop).
# caffeinate keeps the Mac awake while it runs; the screen can still turn off.
cd "$(dirname "$0")/.." || exit 1
caffeinate -i node tools/record-picks.js
