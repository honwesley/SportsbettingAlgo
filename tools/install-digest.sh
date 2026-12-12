#!/bin/bash
# Schedules the nightly text (tools/daily-digest.js) for 11:59 PM every day with macOS launchd.
#   bash tools/install-digest.sh            install (or update) it
#   bash tools/install-digest.sh --remove   stop it
# The Mac has to be on. If it's asleep at 11:59 PM, the text goes out when it wakes. Log: Logs/digest.log
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LABEL=com.sportsalgo.digest
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
if [ "$1" = "--remove" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Nightly text removed."
  exit 0
fi
NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then echo "Node isn't installed (or isn't on PATH). Install Node 18+ first."; exit 1; fi
mkdir -p "$HOME/Library/LaunchAgents" Logs
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>$NODE</string><string>$ROOT/tools/daily-digest.js</string></array>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>23</integer><key>Minute</key><integer>59</integer></dict>
  <key>StandardOutPath</key><string>$ROOT/Logs/digest.log</string>
  <key>StandardErrorPath</key><string>$ROOT/Logs/digest.log</string>
</dict>
</plist>
PL
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Nightly text scheduled for 11:59 PM (node: $NODE)."
echo "Send one now to check it works:  launchctl kickstart gui/$(id -u)/$LABEL"
