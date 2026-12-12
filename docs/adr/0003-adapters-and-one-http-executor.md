# 3. Source adapters and one generic HTTP executor

Status: accepted, 2.0

## Context
v1 had one HTTP node per source and feed (DOU QA, DOU PM, Djinni QA, Djinni PM...). Supporting all roles that way would mean hundreds of nodes. Since n8n 2.0 Code nodes run in task runners, where making HTTP calls from code is not reliably available.

## Decision
An adapter is a pure module: `buildRequests(ctx)` returns request descriptors, `parse(text, request, ctx)` returns partial vacancies. "Plan sources" collects due requests from all adapters, one generic HTTP node executes them, and "Collect and filter" pairs each response with its request by position and calls the adapter's parser.

## Consequences
- Adding a source or a role never adds nodes.
- Adapters are tested offline with saved responses.
- All requests share one rate limit (1.5 s spacing). Fine at this volume; per-host limits can be added in the planner if needed.
- Pairing by position relies on the HTTP node keeping item order, which it does (v1 relied on the same behaviour for ATS sources).
