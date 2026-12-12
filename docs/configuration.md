# Configuration

Everything personal lives in a few clearly marked places at the top of Code nodes. Open a node with a double click.

## Your profile and CV (Telegram buttons → «Настройки»)

The `CANDIDATE` object is used for cover letters and tailored CVs.

| Field | What to put |
|---|---|
| `name`, `fileName` | Your name and the start of the PDF file name |
| `location`, `email`, `linkedin`, `telegram`, `phone` | Shown in the CV header; `telegram` without @ |
| `availability` | Last sentence of the letter, e.g. "remote from Ukraine, can start 2 weeks after an offer" |
| `profile` | Ground truth for the AI: roles, years, domains, tools, numbers, limits. The AI never claims anything that is not here |
| `ndaRule`, `ndaWords` | If an NDA forbids details, describe it and list forbidden words; a tailored summary containing them is replaced by your base one |
| `letterFacts` | The facts and numbers the letter may use; keep them identical to the CV |
| `headlineRoles` | Job titles the AI may put into the CV headline |
| `base.qa` | Your base CV: headline, two summary paragraphs, jobs with bullets, skill groups |
| `base.pm` | Optional second CV for Project/Delivery/Release Manager roles, or `null` |
| `education`, `languages` | Shown at the end of the CV |

How tailoring works: the AI rewrites only the headline and the summary, and reorders bullets and skill groups. Bullets themselves are never rewritten. Seniority words are removed from the headline. If the AI does not answer, your base CV is sent.

## Scoring profile (Job Hunter → «Подготовить запрос AI»)

- `TARGET`: your salary target, used for "salary vs target".
- `PROFILE`: a short version of the same facts, plus what you want (remote, domains, level). Keep it consistent with `CANDIDATE.profile`.
- `PM_TRACK`: rules for scoring Project/Delivery/Release Manager roles.

## Dream companies (Job Hunter → «Собрать карточку»)

`DREAM` is a list of company name parts. Their vacancies arrive with ⭐ even below the score threshold, but only if they pass the remote and Ukraine filters. `MIN_SCORE` (50) is the threshold for everyone else.

## Filters (Job Hunter → «Новые вакансии»)

| Setting | Default | Meaning |
|---|---|---|
| `MAX_PER_RUN` | 10 | Cards per run, the rest come next run |
| `MAX_AGE_DAYS` | 4 | Older vacancies are ignored |
| `SALARY_FLOOR` | 2000 | If a salary is stated and its maximum is lower (USD/month), skip |
| `UAH_PER_USD` | 42 | Rate for salaries in hryvnia |
| `EXCLUDE_LATIN`, `EXCLUDE_CYR` | junior, trainee, AQA, automation… | Title words that drop a vacancy before AI |
| `PM_RE`, `PM_EXCLUDE` | | Which titles count as the PM track |

Final filters in «Собрать карточку»: office and hybrid never pass; "cannot work from Ukraine" never passes; score below `MIN_SCORE` does not pass unless it is a dream company.

To target another country, change the `ukraine_allowed` wording and the profile in «Подготовить запрос AI», the `geoId` in «Запросы LinkedIn» and the `country` parameter for Himalayas in «Компании ATS».

## Sources

| Source | Node | How to change |
|---|---|---|
| DOU, Djinni (QA and PM) | RSS DOU, RSS Djinni, RSS DOU PM, RSS Djinni PM | Category in the URL |
| Jooble | Jooble, Jooble PM | `keywords` in the request body |
| Telegram channels | Telegram InGameJob, Telegram Remote QA Jobs | Channel URL `https://t.me/s/<channel>`; parser rules in `TG_CHANNELS` in «Новые вакансии» |
| LinkedIn alerts | Письма LinkedIn | Create more alerts on LinkedIn, no change in n8n |
| LinkedIn search | Запросы LinkedIn | The `Q` list of searches |
| Company career pages | Компании ATS | Add a line `{ ats, slug, company }`; supported: lever, greenhouse, greenhouse_eu, recruitee, teamtailor, smartrecruiters, breezy, himalayas, jobicy |

## Schedules

| Trigger | Default |
|---|---|
| Каждые 30 минут | Job boards and channels |
| Каждые 2 часа (LinkedIn) | LinkedIn public search |
| Каждые 3 часа | Company career pages |
| Раз в сутки | Jooble |
| Каждые 10 минут (повторы) | Vacancies the AI could not score are retried for up to 24 h |
| Раз в день (тишина) | 10:07, silence alert |

Gemini free tier allows about 15 requests per minute and a few hundred per day; the «AI оценка» node waits 9 seconds between vacancies to stay inside it.

## Silence alert (Job Hunter → «Проверка тишины»)

`LIMIT_H` sets how many hours each source may stay silent before an alert. `HINT` holds the advice shown for a source.
