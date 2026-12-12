# 2. User config lives outside the workflows

Status: accepted, 2.0

## Context
v1 kept the profile, filters and dream companies inside three Code nodes. Every update meant copying settings out and back, and keys had to be re-entered after each import.

## Decision
One JSON file, `~/.ajh/config.json`, validated by `scripts/config.js` (same resolver as the workflows) and exported by the start script as env `AJH_CONFIG`. Code nodes resolve it with presets at runtime. A JSON Schema is generated from the presets for editor autocomplete.

Alternatives considered: n8n Variables (paid feature), a Google Sheet as config (network dependency on every run, harder to validate), a "Settings" node per workflow (the v1 problem).

## Consequences
- Updating workflows never touches settings.
- Invalid config fails at start with a readable message, and at runtime produces one Telegram alert per day.
- Changing settings requires restarting n8n. Accepted: settings change rarely.
