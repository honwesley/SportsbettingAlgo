#!/bin/bash
# Same as: node tools/paper-daily.js (kept so either works by hand)
cd "$(dirname "$0")/.." || exit 1
exec node tools/paper-daily.js "$@"
