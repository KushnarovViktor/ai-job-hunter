# 4. Role is always confirmed by the title

Status: accepted, 2.0

## Context
Feeds look role specific but are not reliable: LinkedIn guest search pads results with unrelated jobs and ignores filters, and Djinni RSS silently returns the general feed for an unknown `primary_keyword` (verified 2026-12 with `Front-End`).

## Decision
A vacancy belongs to a role only if its title matches the role's `include` pattern and not its `exclude` pattern. A feed's role hint only breaks ties between roles. Djinni keywords confirmed to work are listed per preset in `djinniVerified`.

## Consequences
- Bad or renamed keywords cost a few extra requests, never wrong cards.
- Title patterns are the main tuning point for precision; each preset is tested to match its own search query.
