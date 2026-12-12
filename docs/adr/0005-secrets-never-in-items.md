# 5. Secrets never enter item data

Status: accepted, 2.0

## Context
In v1 the AI keys were passed between nodes as item fields, so they were stored in every execution and visible in the n8n UI and in exported executions.

## Decision
Keys are read only in HTTP node expressions (`$env.GEMINI_API_KEY` in a header, `{JOOBLE_API_KEY}` placeholder replaced in the URL expression). Code nodes build requests without keys. The Telegram credential is replaced by an HTTP call using `$env.TELEGRAM_BOT_TOKEN`.

## Consequences
- Execution history can be shared for debugging without leaking keys. Tests assert that no planned request contains a key.
- Only Google (Sheets, Drive) and IMAP remain as n8n credentials, because they need OAuth or a mail login.
