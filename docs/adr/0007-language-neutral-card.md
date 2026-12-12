# 7. Language-neutral card layout

Status: accepted, 2.0

## Context
The buttons workflow reads title, company, role and salary back from the card text (Telegram sends the message with the button press). With three interface languages, parsing words would break.

## Decision
Cards have a fixed structure: line 2 is the title link plus " · company", the role is on the `🧭` tag, money and format on the line starting with `💰` or `🌍`. Words around them come from `src/i18n`. Button data carries only `action|vacancyId`.

## Consequences
- The parser does not depend on the language; an end-to-end test parses a generated card.
- Changing the card layout requires changing the parser in the same commit.
