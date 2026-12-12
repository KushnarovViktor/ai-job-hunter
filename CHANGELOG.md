# Changelog

## 2.1.0 (unreleased)

- Settings panel: `npm run ui` opens a local page to set roles, work formats, domains, filters, companies, sources, AI, profile, base CV and keys, in English, Ukrainian or Russian, with live validation, a summary of what the bot will do, and key tests (ADR 9).
- Work formats as any combination of remote, hybrid and office (`workFormats`).
- Domain filters: `domains` (only these) and `excludeDomains`; AI picks from the same domain list.
- Role presets carry a group for the panel.

- Onboarding pass as a new user: single install path, Import from File instead of copy and paste, optional steps marked with what is lost without them, "before publishing" checklist, test before publish.
- Default `maxPerRun` 3: round-the-clock scoring stays inside the free Gemini daily limit.
- Validator warns when the example candidate is still in the config.
- Scripts run with bash (Linux often has no zsh).

## 2.0.1 (2026-12-12)

- Fixes from the first live use: "Product Analytics" titles go to Data Analyst instead of Marketing; salary ranges from AI keep a hyphen ("$115,000-$135,000").

## 2.0.0 (2026-12-12)

Universal template: any IT role, several markets, settings outside the workflows.

- Open defaults: all roles, no level, format, score or location filters until you turn them on (ADR 8). Strict example in `config/examples/qa-remote-ukraine.json`.
- Bounded queue (`maxQueue`), batched LinkedIn requests for many roles.

- 29 role presets and custom roles; market presets `ua` (stable), `eu-remote` and `global-remote` (preview).
- One config file `~/.ajh/config.json`, validated on start, JSON Schema for autocomplete, `scripts/config.js`.
- Interface in English, Ukrainian or Russian.
- Source adapters with one contract; new: Ashby and Workable career sites, any RSS feed. One generic HTTP node instead of a node per feed.
- AI provider chain Gemini, Groq, any OpenAI-compatible API; answers validated and clamped; prompt versioned.
- Keys only in HTTP node expressions, never in execution data; Telegram credential removed.
- Daily digest with drop reasons; silence limits per source; loud alert on invalid config.
- Overflow over the per-run cap is queued instead of dropped.
- Workflows generated from `src/` by `scripts/build.js`; offline tests run the generated nodes; CI checks the build.
- Sheet columns `Notes` and `CV changes` (were Russian).
- v1 moved to `legacy/v1`.
- Verified in a live n8n 2.35 run: 70 source requests, 10 vacancies scored by Gemini, 10 cards delivered.
- Fix found in the live run: literal `$('Node')` references so the n8n task runner passes upstream data.
- Start script warns about missing Telegram and Gemini keys.

## 1.0.0 (2026-12-12)

First public version.

- Sources: DOU, Djinni (QA and PM), Jooble, Telegram channels, LinkedIn alert emails, LinkedIn public search, company career pages (Lever, Greenhouse, Recruitee, Teamtailor, SmartRecruiters, Breezy), Himalayas, Jobicy.
- AI scoring with Gemini, automatic fallback to Groq, retries for 24 h.
- Remote-only and Ukraine-allowed filters, salary floor, dream companies, deduplication across sources.
- Compact Telegram cards with source tag; buttons for cover letter, tailored CV PDF, applied, skip.
- Google Sheets applications log, CV PDFs saved to Google Drive.
- Daily silence alert for broken sources.
- Keys in `~/.n8n-keys`, no secrets in workflows.
- 45 offline tests and CI.
