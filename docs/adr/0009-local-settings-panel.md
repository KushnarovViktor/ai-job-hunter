# 9. Local settings panel

Status: accepted, 2.1

## Context
Editing JSON by hand is the main obstacle for non-technical users. A hosted settings site would have to store other people's keys and CVs.

## Decision
`npm run ui` starts a dependency-free Node server on 127.0.0.1 that serves one page and edits the same `~/.ajh/config.json` and `~/.n8n-keys`. Every API call needs a random token from the printed link, and the Host header must be localhost, so other pages in the browser cannot read or change settings (CSRF, DNS rebinding). Saved secret keys are never sent back to the page, only their last four characters. Saving runs the same validator as the workflows; invalid settings are not written. Files are written atomically with mode 600.

## Consequences
- One source of truth stays: the panel is an editor for the config file, not a second store.
- Changes apply after an n8n restart, like any config change.
- No hosting, no accounts, nothing leaves the computer except the optional key tests (Gemini, Groq, Telegram).
