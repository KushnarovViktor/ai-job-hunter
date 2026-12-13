# Configuration

The easiest way to change settings is the panel: `cd ~/ai-job-hunter && npm run ui`. It edits the same file described below.

All settings live in `~/.ajh/config.json` (created by `scripts/setup.sh` from [config.example.json](../config/config.example.json)). Keys live separately in `~/.n8n-keys`.

After editing:

```
node ~/ai-job-hunter/scripts/config.js validate     # checks the file and prints a summary
```

then restart n8n (close the Terminal window, double-click `~/start-n8n.command`). Editors like VS Code autocomplete fields thanks to `config/config.schema.json`.

Out of the box every filter is off: the bot sends every IT vacancy it finds in the market, for all 29 roles, scored by AI but not filtered by score. Turn on only the filters you need. A ready strict example (remote QA in Ukraine): [config/examples/qa-remote-ukraine.json](../config/examples/qa-remote-ukraine.json).

## Main settings

| Field | Default | Meaning |
|---|---|---|
| `language` | `en` | Telegram interface and AI notes: `en`, `uk`, `ru`. Letters and CVs are always in English. |
| `market` | `ua` | `ua`, `eu-remote` (preview), `global-remote` (preview). Decides sources, currencies and location rules. |
| `roles` | `"all"` | `"all"` or a list of role ids (`npm run roles` lists them) and custom roles, see below. |
| `minLevel` | `any` | Drops titles below it: `junior` drops trainee and intern, `middle` also junior, `senior` also middle. `any` keeps all. |
| `workFormats` | all three | Any of `remote`, `hybrid`, `office`. Formats not listed are never shown, dream companies included. (`"workFormat": "remote"` still works as a shorthand.) |
| `domains` | `[]` | Show only these product domains (Fintech, iGaming, EdTech...). Vacancies whose domain AI cannot tell still pass. |
| `excludeDomains` | `[]` | Never show these domains. |
| `locationCheck` | `false` | `true`: drop vacancies the AI says you cannot take while living in `candidate.livesIn`. |
| `maxAgeDays` | `14` | Older vacancies are ignored. |
| `minScore` | `0` | AI score threshold for a card. 50 is a good start once your profile is filled in. |
| `maxPerRun` | `3` | Vacancies scored per 10-minute run; the rest waits in the queue. 3 keeps round-the-clock scoring (up to 432 calls a day) inside the free Gemini daily limit; raise it once filters make the inflow small. |
| `maxQueue` | `300` | Queue limit; beyond it the oldest waiting vacancies are dropped. |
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

Built-in presets: `npm run roles`. With `"all"` the bot watches every preset; LinkedIn queries are grouped five roles per request and remote boards are read without a query, so the number of requests stays small. A custom role:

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
