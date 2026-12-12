# AI Job Hunter

[![tests](https://github.com/KushnarovViktor/ai-job-hunter/actions/workflows/tests.yml/badge.svg)](https://github.com/KushnarovViktor/ai-job-hunter/actions/workflows/tests.yml) ![n8n](https://img.shields.io/badge/n8n-2.x-EA4B71) ![License: MIT](https://img.shields.io/badge/license-MIT-blue)

**English** · [Українська](README.uk.md)

A free, self-hosted job search assistant for QA (and Project/Release Manager) roles in Ukraine, built on [n8n](https://n8n.io).

Every 30 minutes it collects fresh vacancies from job boards, lets an AI score each one against **your** profile, and sends only the ones worth your time to Telegram as compact cards. From a card you get a tailored cover letter and a tailored CV PDF in one tap, and every application is logged to Google Sheets.

```
DOU · Djinni · Jooble · Telegram channels · LinkedIn alerts · LinkedIn search · company career pages
                                   │
                         dedupe + rule filters
                                   │
                Gemini scores the vacancy (Groq as backup)
                                   │
              Telegram card: score, salary, format, gaps
                                   │
     ✅ Applied   ❌ Skip   ✍️ Cover letter   📄 Tailored CV (PDF)
                                   │
              Google Sheets log + PDF saved to Google Drive
```

The Telegram interface is in Russian; cover letters and CVs are generated in English.

## Screenshots

| Vacancy card | Cover letter | Tailored CV |
|---|---|---|
| ![Card](docs/images/card.png) | ![Letter](docs/images/letter.png) | ![CV reply](docs/images/cv.png) |

<details><summary>Generated CV PDF</summary>

![CV PDF](docs/images/cv-pdf.png)

</details>

Screenshots show example data (Alex Example, Example Company).

## Features

- **Sources:** DOU and Djinni RSS (QA and PM), Jooble API, public Telegram channels, LinkedIn job alert emails (IMAP), LinkedIn public search, company career pages via Lever, Greenhouse, Recruitee, Teamtailor, SmartRecruiters, Breezy, plus Himalayas and Jobicy.
- **AI scoring:** fit score 0-100, verdict, domain, work format, whether you can work from Ukraine, salary vs your target, matches and gaps. Gemini free tier, Groq free tier as automatic fallback, automatic retries.
- **Strict filters:** remote only, Ukraine allowed, no junior/trainee/AQA, salary floor, max age 4 days, score threshold, "dream companies" shown even below the threshold.
- **No duplicates:** the same vacancy from several sources arrives once.
- **One-tap documents:** cover letter (110-150 words) and a CV PDF tailored to the vacancy, built only from facts in your profile. The PDF is generated in code, ATS friendly, with clickable links.
- **Applications log:** ✅ writes a row to your Google Sheet with the letter, CV notes and a link to the PDF.
- **Health check:** a daily "silence" alert if a source stops returning vacancies (broken parser, expired login, unread emails).
- **Free:** n8n on your own computer, free tiers of Gemini and Groq, free Google APIs. Keys live in one local file, never in the workflows.

## Quick start

1. Install Node.js 22 and n8n: `npm install -g n8n`.
2. Clone this repo and run `zsh scripts/setup.sh`, then fill in your keys in `~/.n8n-keys`.
3. Start n8n with `~/start-n8n.command` and open http://localhost:5678.
4. Import `workflows/job-hunter.json` and `workflows/telegram-buttons.json`.
5. Replace the example profile with your own (two places), connect credentials, press **Publish** on both workflows.

Full step-by-step guide: **[docs/setup.md](docs/setup.md)**.

## Documentation

| Guide | What is inside |
|---|---|
| [Setup](docs/setup.md) | From zero to the first card in Telegram, about 40 minutes |
| [Configuration](docs/configuration.md) | Your profile, CVs, dream companies, sources, filters, schedules |
| [Daily use](docs/daily-use.md) | How to read a card, the buttons, the sheet, starting after reboot |
| [Troubleshooting](docs/troubleshooting.md) | No cards, AI errors, LinkedIn, Google login, Telegram |
| [Architecture](docs/architecture.md) | How the two workflows work inside |

Offline tests for all Code nodes: `node tests/run.js` (45 checks: parsers, filters, dedupe, AI fallback, cards, buttons, silence alert).

## Principles

- **Truth only.** The AI writes letters and CVs only from facts you put in your profile. It never invents experience, tools or numbers; missing requirements go to "gaps".
- **No scraping behind protection.** Only public feeds and APIs. Sites behind Cloudflare checks are not used.
- **You apply yourself.** The bot finds, scores and prepares; sending the application is your decision.

## Contributing

Issues and pull requests are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Changes: [CHANGELOG.md](CHANGELOG.md).

## License

MIT, see [LICENSE](LICENSE).
