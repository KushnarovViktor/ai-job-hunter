# AI Job Hunter

[![tests](https://github.com/KushnarovViktor/ai-job-hunter/actions/workflows/tests.yml/badge.svg)](https://github.com/KushnarovViktor/ai-job-hunter/actions/workflows/tests.yml) ![n8n](https://img.shields.io/badge/n8n-2.x-EA4B71) ![License: MIT](https://img.shields.io/badge/license-MIT-blue) ![version](https://img.shields.io/badge/version-2.0-blue)

**English** · [Українська](README.uk.md)

A free, self-hosted job search assistant for **any IT role**, built on [n8n](https://n8n.io). It collects fresh vacancies from job boards, has an AI score each one against **your** profile, and sends only the ones worth your time to Telegram. One tap gives you a tailored cover letter and CV PDF, and every application is logged to Google Sheets.

```
 DOU · Djinni · Jooble · LinkedIn · Telegram channels · 9 ATS career sites · Himalayas · Jobicy · any RSS
                                         │  adapters, each on its own schedule
                         normalize → dedupe → rule filters (role, level, age, salary, remote)
                                         │
                       AI score: Gemini → Groq → any OpenAI-compatible API
                                         │
                  Telegram card in English, Ukrainian or Russian (your choice)
                                         │
           ✅ Applied   ❌ Skip   ✍️ Cover letter   📄 Tailored CV (PDF)   → Google Sheets + Drive
```

## What is new in 2.0

- **Settings panel:** `npm run ui` opens a local page where roles, formats, domains, filters, companies, sources, AI, your profile, base CV and keys are set with clicks, with live checks and key tests.
- **Works out of the box:** with default settings it shows every IT vacancy it finds; you turn on only the filters you need.
- **29 role presets**: QA, QA Automation, Release, Project, Product, Business and Data Analyst, Data and ML engineers, Front-end, Python, Java, .NET, Node.js, PHP, Go, Full-stack, iOS, Android, Flutter / React Native, DevOps, Security, Design, Support, Technical Writer, Scrum Master, Recruiter, Marketing, Sales. Or describe your own role in five lines.
- **Markets as presets:** Ukraine (stable), Europe remote and Global remote (preview).
- **One config file** (`~/.ajh/config.json`) instead of editing Code nodes. Updating the workflows never touches your settings. Validated on start, with a JSON Schema for editor autocomplete.
- **Interface language** EN, UK or RU in one setting.
- **Source adapters:** a source is one small module with a fixed contract. Adding one does not touch the pipeline.
- **Keys never enter execution data:** HTTP nodes read them from env, Code nodes never see them. No Telegram credential needed at all.
- **Observability:** a daily digest of the funnel (found, new, scored, sent, why the rest was dropped) and silence alerts per source.
- **Built from source, tested in CI:** workflows are generated from `src/` by `scripts/build.js`; tests run the generated Code nodes exactly as n8n does.

v1 (QA and PM in Ukraine, settings inside nodes) is kept in [legacy/v1](legacy/v1). Moving over: [docs/migration-v1.md](docs/migration-v1.md).

## Screenshots

![Settings panel](docs/images/settings.png)

| Vacancy card | Cover letter | Tailored CV |
|---|---|---|
| ![Card](docs/images/card.png) | ![Letter](docs/images/letter.png) | ![CV reply](docs/images/cv.png) |

Screenshots show example data (Alex Example, Example Company).

## Quick start

1. Install Node.js 22 and n8n: `npm install -g n8n`.
2. Clone this repo to `~/ai-job-hunter` and run `bash scripts/setup.sh`.
3. Fill in keys in `~/.n8n-keys` and start n8n with `~/start-n8n.command`.
4. Open http://localhost:5678 and import both files from `workflows/` (three dots → Import from File).
5. Run `npm run ui` in the project folder and set your roles, filters and profile in the browser. Restart n8n, test with **Execute workflow**, then **Publish** both workflows.

Full guide: **[docs/setup.md](docs/setup.md)**.

## Documentation

| Guide | What is inside |
|---|---|
| [Setup](docs/setup.md) | From zero to the first card, about 40 minutes |
| [Configuration](docs/configuration.md) | Every setting of `config.json`, roles, markets, sources |
| [Daily use](docs/daily-use.md) | Cards, buttons, the sheet, the daily digest |
| [Troubleshooting](docs/troubleshooting.md) | No cards, AI errors, LinkedIn, Google login |
| [Architecture](docs/architecture.md) | Design, data flow, state, extension points |
| [Decisions (ADR)](docs/adr) | Why it is built this way |
| [Adding a source](docs/adding-a-source.md) | Write an adapter in about 40 lines |

## Development

```
npm test            # build workflows from src/ and run all tests
npm run check       # fail if workflows/*.json differ from a fresh build (CI runs this)
npm run roles       # list role presets
```

## Principles

- **Truth only.** Letters and CVs use only facts from your profile. Missing requirements go to "gaps", never into the CV.
- **Public data only.** Public feeds and APIs; no bypassing bot protection, no logins on your behalf.
- **You apply yourself.** The bot finds, scores and prepares; sending is your decision.
- **Free to run.** n8n on your computer, free tiers of Gemini and Groq.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes: [CHANGELOG.md](CHANGELOG.md).

## License

MIT, see [LICENSE](LICENSE).
