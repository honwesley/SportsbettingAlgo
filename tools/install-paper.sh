#!/bin/bash
# Schedules the v6.2 paper pass (tools/paper-daily.js) for 9:00 AM every day with macOS launchd.
#   bash tools/install-paper.sh            install (or update) it
#   bash tools/install-paper.sh --remove   stop it
# The Mac has to be on; if it's asleep at 9:00 AM, the pass runs when it wakes. Log: Logs/paper.log
# It runs node directly (not bash): macOS blocks a scheduled /bin/bash from ~/Documents ("Operation not permitted").
# If node is blocked too, give it Full Disk Access (the script prints how).
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LABEL=com.sportsalgo.paper
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
if [ "$1" = "--remove" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Daily paper pass removed."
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
  <array><string>$NODE</string><string>$ROOT/tools/paper-daily.js</string></array>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>$(dirname "$NODE"):/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>$ROOT/Logs/paper.log</string>
  <key>StandardErrorPath</key><string>$ROOT/Logs/paper.log</string>
</dict>
</plist>
PL
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Daily paper pass scheduled for 9:00 AM (node: $NODE). Log: Logs/paper.log"
echo "Run one now:  launchctl kickstart gui/$(id -u)/$LABEL     then: tail -40 Logs/paper.log"
echo "If the log says \"Operation not permitted\", macOS is blocking the scheduled job from Documents: open"
echo "System Settings > Privacy & Security > Full Disk Access, click +, press Cmd+Shift+G, type $NODE, add it, and run the kickstart line again."
