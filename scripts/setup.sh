#!/bin/zsh
# One-time setup on macOS or Linux: creates ~/.n8n-keys and ~/start-n8n.command
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"
if [ ! -f ~/.n8n-keys ]; then
  cp "$REPO/.env.example" ~/.n8n-keys
  echo "Created ~/.n8n-keys"
else
  echo "~/.n8n-keys already exists, keeping it"
fi
chmod 600 ~/.n8n-keys
cp "$REPO/scripts/start-n8n.command" ~/start-n8n.command
chmod +x ~/start-n8n.command
echo "Created ~/start-n8n.command"
if command -v open >/dev/null 2>&1; then open -e ~/.n8n-keys; else echo "Now edit ~/.n8n-keys and fill in your keys"; fi
