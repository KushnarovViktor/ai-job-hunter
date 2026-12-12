# 6. State in workflow static data, with a retry queue

Status: accepted, 2.0

## Context
The bot must remember what it already decided, survive AI outages and never lose a vacancy because a run was full.

## Decision
State is kept in n8n workflow static data with explicit retention per key (see architecture.md). A vacancy is marked as decided when it is collected, so it is evaluated once. If every AI provider fails it waits in `retry` and is offered again every 10 minutes; after 24 h it is sent without a score. Vacancies over the per-run cap also go to `retry`.

Alternatives considered: Google Sheets or SQLite as state (extra setup and failure modes for a single-user tool).

## Consequences
- Zero extra infrastructure.
- State is per workflow and saved only for production runs; manual runs do not change it (documented in troubleshooting).
- Runs must be sequential: `N8N_CONCURRENCY_PRODUCTION_LIMIT=1`.
