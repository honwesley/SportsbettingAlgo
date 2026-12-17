#!/bin/bash
# Schedules the one Mod alert of the night (tools/nightly-picks.js) for 12:00 AM every day with macOS launchd.
#   bash tools/install-nightly.sh            install (or update) it
#   bash tools/install-nightly.sh --remove   stop it
# The Mac has to be on. If it's asleep at midnight, the alert goes out when it wakes. Log: Logs/nightly-picks.log
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LABEL=com.sportsalgo.nightly-picks
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
if [ "$1" = "--remove" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Nightly Mod alert removed."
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
  <array><string>$NODE</string><string>$ROOT/tools/nightly-picks.js</string></array>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>0</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>$ROOT/Logs/nightly-picks.log</string>
  <key>StandardErrorPath</key><string>$ROOT/Logs/nightly-picks.log</string>
</dict>
</plist>
PL
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Nightly Mod alert scheduled for 12:00 AM (node: $NODE)."
echo "Send one now to check it works:  launchctl kickstart gui/$(id -u)/$LABEL"
