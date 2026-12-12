#!/bin/bash
# One-time setup on macOS or Linux: keys file, config file, start script.
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"
if [ ! -f ~/.n8n-keys ]; then cp "$REPO/.env.example" ~/.n8n-keys; echo "Created ~/.n8n-keys"; else echo "~/.n8n-keys exists, keeping it"; fi
chmod 600 ~/.n8n-keys
mkdir -p ~/.ajh
if [ ! -f ~/.ajh/config.json ]; then cp "$REPO/config/config.example.json" ~/.ajh/config.json; sed -i.bak 's#"./config.schema.json"#"'"$REPO"'/config/config.schema.json"#' ~/.ajh/config.json && rm -f ~/.ajh/config.json.bak; echo "Created ~/.ajh/config.json"; else echo "~/.ajh/config.json exists, keeping it"; fi
chmod 600 ~/.ajh/config.json
sed "s#\${AJH_REPO:-\$HOME/ai-job-hunter}#$REPO#" "$REPO/scripts/start-n8n.command" > ~/start-n8n.command
chmod +x ~/start-n8n.command
echo "Created ~/start-n8n.command"
node "$REPO/scripts/config.js" validate ~/.ajh/config.json || true
echo "Next: fill in ~/.n8n-keys and ~/.ajh/config.json, then double-click ~/start-n8n.command"
