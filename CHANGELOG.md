# Changelog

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
