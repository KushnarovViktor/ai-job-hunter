# 8. Open defaults, filters are opt-in

Status: accepted, 2.0

## Context
The first 2.0 draft shipped with the author's personal requirements as defaults (remote only, middle and above, score 50 or more, location check). A new user who imported the template saw no cards and could not tell whether the bot was broken or just strict.

## Decision
Defaults find everything: all role presets, any level, any format, no salary floor, no score threshold, no location check. Only freshness (14 days) and deduplication stay on. Each filter is a single setting the user turns on. A strict personal setup ships as an example in `config/examples/`.

## Consequences
- The first run proves the pipeline works end to end.
- Volume is high until the user narrows it: up to `maxPerRun` cards per run. The queue is bounded (`maxQueue`) so it cannot grow without limit, and requests for many roles are batched (LinkedIn OR groups, unfiltered remote boards).
- With an empty profile the AI scores clarity and legitimacy instead of personal fit.
