# Configuration

All settings live in `~/.ajh/config.json` (created by `scripts/setup.sh` from [config.example.json](../config/config.example.json)). Keys live separately in `~/.n8n-keys`.

After editing:

```
node ~/ai-job-hunter/scripts/config.js validate     # checks the file and prints a summary
```

then restart n8n (close the Terminal window, double-click `~/start-n8n.command`). Editors like VS Code autocomplete fields thanks to `config/config.schema.json`.

## Main settings

| Field | Default | Meaning |
|---|---|---|
| `language` | `en` | Telegram interface and AI notes: `en`, `uk`, `ru`. Letters and CVs are always in English. |
| `market` | `ua` | `ua`, `eu-remote` (preview), `global-remote` (preview). Decides sources, currencies and location rules. |
| `roles` | `["qa"]` | One or more role ids (`npm run roles` lists them) or custom roles, see below. |
| `minLevel` | `middle` | Drops titles below it: `junior` drops trainee and intern, `middle` also junior, `senior` also middle. `any` keeps all. |
| `workFormat` | `remote` | `remote`: office and hybrid are never shown, dream companies included. `any`: show all. |
| `maxAgeDays` | `7` | Older vacancies are ignored. |
| `minScore` | `50` | AI score threshold for a card. |
| `maxPerRun` | `10` | Vacancies scored per 10-minute run; the rest waits in the queue. |
| `timeZone` | `Europe/Kyiv` | Used for dates in the sheet. |
| `salary.targetUsd` | `0` | Monthly target, used by the AI to say above, within or below. |
| `salary.floorUsd` | `0` | If a stated salary maximum is below this, the vacancy is dropped. Salaries in UAH, EUR, PLN are converted. |
| `dreamCompanies` | `[]` | Shown with ⭐ even below `minScore`. Other filters still apply. |
| `excludeCompanies` | `[]` | Never shown (exact name, case ignored). |
| `excludeTitleWords` | `[]` | Words that drop a vacancy by title. |

## Candidate

`candidate.profile` is the ground truth for scoring, letters and CVs. Write facts only: years, domains, tools, numbers, what you do **not** have. The AI never adds anything beyond it.

| Field | Used for |
|---|---|
| `name`, `email`, `linkedin`, `telegram`, `phone`, `location` | CV header and letter signature |
| `livesIn` | Location check: can you take the job from there |
| `availability` | Last line of the letter |
| `letterFacts` | The only numbers a letter may use |
| `headlineRoles` | Titles the AI may put into the CV headline |
| `ndaRule`, `ndaWords` | Rule for the AI and words that must never appear in a CV |
| `education`, `languages` | CV sections |
| `base` | Base CVs: `base.default` is required for 📄; add `base.<roleId>` (for example `base["release-manager"]`) to use a different CV for that role |

## Roles

Built-in presets: `npm run roles`. A custom role:

```json
"roles": ["qa", { "id": "game-qa", "label": "Game QA", "include": "game|games|gaming", "exclude": "designer",
  "dou": ["QA"], "djinni": ["QA"], "linkedin": "game QA tester", "skills": "game testing, consoles, Jira" }]
```

`include` and `exclude` are regular expressions matched against the title (case ignored). A vacancy is never shown unless its title matches a configured role.

## Sources

Sources come from the market preset. Per-source settings:

```json
"sources": { "jooble": { "everyMinutes": 720 }, "linkedin-search": { "enabled": false } }
```

| Source id | Default cadence | Notes |
|---|---|---|
| `dou` | 30 min | DOU RSS per role category |
| `djinni` | 30 min | Djinni RSS per role keyword |
| `jooble` | 12 h | Needs `JOOBLE_API_KEY`; skipped without it |
| `linkedin-search` | 2 h | Public guest search, last 24 h |
| `linkedin-email` | on new mail | Job alert emails via IMAP |
| `telegram` | 1 h | Public channels: presets per role, or your own list in `telegramChannels` |
| `ats` | 3 h | Company career sites from `companyBoards` |
| `remote-boards` | 3 h | Himalayas and Jobicy |
| `rss` | 1 h | Any feed from `extraFeeds` |

Company career sites:

```json
"companyBoards": [{ "ats": "greenhouse", "slug": "grammarly", "company": "Grammarly" }]
```

Supported `ats`: `lever`, `greenhouse`, `greenhouse_eu`, `ashby`, `workable`, `recruitee`, `teamtailor`, `smartrecruiters`, `breezy`. The slug is the part of the careers URL: `jobs.lever.co/<slug>`, `job-boards.greenhouse.io/<slug>`, `jobs.ashbyhq.com/<slug>`, `apply.workable.com/<slug>`, `<slug>.recruitee.com`, `<slug>.teamtailor.com`, `<slug>.breezy.hr`.

Telegram channels: `"telegramChannels": ["channel_name", { "name": "remote_only_channel", "allRemote": true }]`.

## AI

```json
"ai": { "providers": ["gemini", "groq", "openai"], "models": { "gemini": "gemini-flash-lite-latest" } }
```

Providers without a key in `~/.n8n-keys` are skipped. `openai` means any OpenAI-compatible API: set `OPENAI_API_KEY` and `OPENAI_BASE_URL`.

## Health

The daily report at 10:07 lists sources that returned nothing longer than their limit (24 h for frequent boards, 48 h for Telegram, emails, Jooble and remote boards) and yesterday's funnel with drop reasons.
