#!/bin/zsh
# Starts n8n with the keys from ~/.n8n-keys. Keep this Terminal window open while the bot works.
set -a; source ~/.n8n-keys; set +a
export N8N_BLOCK_ENV_ACCESS_IN_NODE=false   # lets Code nodes read the keys
export N8N_CONCURRENCY_PRODUCTION_LIMIT=1   # runs one at a time, so the "already sent" memory is never overwritten
export GENERIC_TIMEZONE=Europe/Kyiv
if command -v caffeinate >/dev/null 2>&1; then
  caffeinate -i n8n   # macOS: keeps the computer awake
else
  n8n
fi
