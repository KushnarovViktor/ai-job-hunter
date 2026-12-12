# Architecture

Two n8n workflows that share nothing but Telegram and your keys.

## Job Hunter

```
triggers ─┬─ every 30 min ─ RSS DOU → RSS Djinni → TG InGameJob → TG Remote QA → RSS DOU PM → RSS Djinni PM ─┐
          ├─ daily ──────── Jooble → Jooble PM ───────────────────────────────────────────────────────────┤
          ├─ new email ──── Письма LinkedIn (IMAP) ───────────────────────────────────────────────────────┤
          ├─ every 3 h ──── Компании ATS → ATS запрос ────────────────────────────────────────────────────┤
          ├─ every 2 h ──── Запросы LinkedIn → LinkedIn поиск ────────────────────────────────────────────┤
          └─ every 10 min ─ (retries only) ────────────────────────────────────────────────────────────────┤
                                                                                                          ▼
   Новые вакансии → Страница вакансии → Подготовить запрос AI → AI оценка (Gemini) → Gemini ответил?
                                                                      │ no                    │ yes
                                                       Запасной AI (Groq) → Ответ Groq как Gemini ┘
                                                                                              ▼
                                                               Собрать карточку → Карточка в Telegram

   daily 10:07 ─ Проверка тишины → Тишина в Telegram
```

- **Новые вакансии** parses every source into one format, assigns `job_id` (`source:id`), skips vacancies seen in the last 30 days, applies title, age, remote and salary rules, merges the same vacancy from different sources (title + company), puts retries first and limits the batch to 10. It also records when each source last returned anything (`lastFetch`) for the silence alert.
- **Страница вакансии** downloads the vacancy page; **Подготовить запрос AI** extracts JSON-LD `JobPosting` when present and builds the prompt with your profile.
- **AI оценка** asks Gemini for strict JSON (score, verdict, format, Ukraine allowed, salary, matches, gaps…), 9 s between requests. If Gemini fails, Groq answers in the same format.
- **Собрать карточку** applies the final filters, keeps failed vacancies in a retry queue for 24 h, and renders the HTML card with callback buttons `a|`, `s|`, `l|`, `r|` + `job_id`.

State is kept in n8n workflow static data: `sent` (30 days), `retry`, `lastFetch`, `silenceNotified`. `N8N_CONCURRENCY_PRODUCTION_LIMIT=1` makes runs sequential so this memory is never overwritten.

## Telegram buttons

```
every minute → Настройки → Получить нажатия (getUpdates) → Разобрать нажатия ─┬─ ✅/❌ → Обновить карточку
                                                                              ├─ ✅ → Только отклики → Google Sheets
                                                                              └─ ✍️/📄 → Страница для AI → Подготовить ответ AI
                                                                                   → Gemini (Groq fallback) → Текст ответа
                                                                                   ├─ letter → Ответ в Telegram
                                                                                   └─ CV → Собрать резюме PDF → Отправить резюме
                                                                                           → Сохранить PDF на Drive → Запомнить ссылку
```

- Polling with `getUpdates` instead of a webhook, so no public URL or HTTPS is needed.
- **Разобрать нажатия** reads the card back from the Telegram message (text + entities), so the original link and formatting survive when the card is marked.
- **Собрать резюме PDF** writes a PDF 1.4 file in plain JavaScript (Helvetica, A4, clickable links), no libraries. AI output is validated: seniority words removed, NDA words rejected, bullets only reordered, never rewritten.
- Letters and CV notes are cached per `job_id` so ✅ can write them into the sheet row.

## Keys

Keys are read with `$env` from `~/.n8n-keys`, loaded by `start-n8n.command` together with `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`. Workflows contain no secrets and can be shared as they are. Credentials (Telegram, Google, IMAP) are stored by n8n itself and are referenced by name.
