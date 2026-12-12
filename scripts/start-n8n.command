#!/bin/bash
# Starts n8n with keys from ~/.n8n-keys and settings from ~/.ajh/config.json.
# Keep this Terminal window open while the bot works.
REPO="${AJH_REPO:-$HOME/ai-job-hunter}"
set -a; source ~/.n8n-keys; set +a
# Config is validated first: a broken config stops here with a clear message instead of a silent bot
AJH_CONFIG="$(node "$REPO/scripts/config.js" env ~/.ajh/config.json)" || { echo "Fix ~/.ajh/config.json and start again"; read; exit 1; }
node "$REPO/scripts/config.js" validate ~/.ajh/config.json | grep Warning   # missing keys are named before n8n starts
export AJH_CONFIG
export N8N_BLOCK_ENV_ACCESS_IN_NODE=false   # lets Code nodes read the config and keys
export N8N_CONCURRENCY_PRODUCTION_LIMIT=1   # one run at a time, so state is never overwritten
export GENERIC_TIMEZONE=Europe/Kyiv
if command -v caffeinate >/dev/null 2>&1; then
  caffeinate -i n8n   # macOS: keeps the computer awake
else
  n8n
fi
