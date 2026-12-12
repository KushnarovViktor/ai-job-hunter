# Architecture

AI Job Hunter is two n8n workflows generated from plain JavaScript modules. n8n is the runtime (scheduling, HTTP, credentials, retries, UI); all logic lives in `src/` as pure functions with unit tests.

## Repository layout

```
src/
  core/        vacancy schema, config resolver, salary, filters, memory, scheduler, decide, render
  sources/     one adapter per source + registry (index.js)
  ai/          prompt (versioned) and provider chain
  i18n/        interface strings: en, uk, ru
  nodes/       entry points of the Code nodes; n8n globals are passed in, so they are testable
  buttons/     scripts of the buttons workflow
presets/
  roles/       29 role presets (patterns, DOU categories, Djinni keywords, search query, skills)
  markets/     ua, eu-remote, global-remote (sources, currencies, location rules)
config/        config.example.json and the generated JSON Schema
scripts/       build.js, bundle.js, presets.js, config.js, setup and start scripts
workflows/     GENERATED n8n workflows (CI fails if they drift from src/)
tests/         unit, adapter (fixtures) and end-to-end tests over the generated workflows
legacy/v1/     the previous version, frozen
```

## Job Hunter workflow

```mermaid
flowchart LR
  T[Every 10 minutes] --> P[Plan sources]
  P --> C{Config OK?}
  C -- no --> TG[Send to Telegram]
  C -- yes --> F[Fetch sources<br/>one generic HTTP node]
  M[LinkedIn alert emails<br/>IMAP] --> E[Email to source]
  F --> CF[Collect and filter]
  E --> CF
  CF --> PG[Fetch vacancy page]
  PG --> B[Build AI request]
  B --> A1[AI call]
  A1 --> R1[Read AI answer]
  R1 --> N{Try next AI?}
  N -- yes --> NP[Next AI provider] --> A2[AI call next provider] --> R2[Read next AI answer] --> D
  N -- no --> D[Decide and render]
  D --> TG
  H[Daily at 10:07] --> HR[Health report] --> TG
```

| Stage | What happens |
|---|---|
| Plan sources | Resolves config, picks adapters that are due (each has its own `everyMinutes`), asks each for HTTP requests. A broken config produces one Telegram alert per day instead of a silent bot. |
| Fetch sources | One generic HTTP node executes every request (GET or POST, text response, 1.5 s spacing, errors do not stop the run). |
| Collect and filter | Each response goes to its adapter's `parse`, then `makeVacancy` normalizes it. Then dedupe (id and title + company across sources, 30 days), rule filters, retry queue merge, cap per run. Overflow waits in the queue, nothing is lost. |
| AI | The page text (JSON-LD JobPosting first) and the profile go into a versioned prompt. Providers are tried in order; the answer is validated and clamped before anyone trusts it. |
| Decide and render | Final rules (remote only, location, score, dream companies), retry for 24 h if all providers failed, card in the chosen language. |
| Health report | Silence per source against its own limit, and yesterday's funnel with drop reasons. |

## The vacancy contract

Every adapter returns objects that `makeVacancy` turns into:

```
{ id, source, title, company, url, location, remote: true|false|null,
  salary: { text, currency, minUsd, maxUsd } | null, postedAt, description, roleId }
```

`remote: null` means unknown; the AI decides later. `id` is `source:externalId`, at most 50 bytes, because Telegram button data is limited to 64 bytes.

## The adapter contract

```
{ id, label, everyMinutes, silenceHours,
  buildRequests(ctx) -> [{ method?, url, body?, meta? }],
  parse(responseText, request, ctx) -> [partial vacancy] }
```

Adapters do no I/O and keep no state, so they are tested with saved responses (`tests/fixtures`). See [adding-a-source.md](adding-a-source.md).

## State

n8n workflow static data, one namespace, explicit retention:

| Key | Purpose | Retention |
|---|---|---|
| `sent` | ids and title+company keys already decided | 30 days |
| `retry` | vacancies waiting for AI or for a free slot | until scored, or 24 h then sent unscored |
| `lastRun` / `lastFetch` | scheduler and silence detection | permanent, one entry per adapter |
| `metrics` | daily counters for the digest | 14 days |

`N8N_CONCURRENCY_PRODUCTION_LIMIT=1` keeps runs sequential, so static data is never written by two runs at once.

## Buttons workflow

Polls Telegram every minute (no webhook, so it works behind NAT). The card layout is language neutral: the title link is on line 2, the role on the `🧭` tag, money and format on the `💰`/`🌍` line. So the parser works in every interface language. ✅ appends a row to Google Sheets, ✍️ writes a letter, 📄 builds a tailored CV PDF in code (no external PDF service) and saves it to Drive.

## Configuration and secrets

```
~/.ajh/config.json  ──validate──▶  AJH_CONFIG (env)  ──▶  Code nodes (resolveConfig)
~/.n8n-keys         ─────────────▶  env               ──▶  HTTP node headers only
```

Settings and keys live outside the workflows, so re-importing a new version keeps both. Keys are read only in HTTP node expressions and never appear in item data or execution logs.

## Build

`scripts/build.js` bundles each node's entry with a tiny CommonJS bundler (`scripts/bundle.js`, no dependencies) and embeds the presets. The result is deterministic, so CI can check that committed workflows match the sources.

## Scaling notes

- More roles or markets: presets only, no code.
- More sources: one adapter file and a line in the registry.
- More volume: the per-run cap (`maxPerRun`) and adapter cadence bound the number of AI calls, which keeps usage inside free tiers; a third provider can be added to the chain.
- Several users: run one n8n instance per person (state and keys are per instance). A shared multi-tenant service would move state to a database; the core modules are already free of n8n APIs for that reason.
