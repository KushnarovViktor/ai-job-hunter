# Adding a source

A source is one module in `src/sources/` with a fixed contract. It does no network calls and keeps no state.

```js
'use strict';
const { parseFeed, REMOTE_RE } = require('./parse');

module.exports = {
  id: 'example-board',          // unique, used in config.sources and in vacancy ids
  label: 'Example Board',       // shown on cards and in alerts
  everyMinutes: 60,             // how often it is fetched
  silenceHours: 48,             // daily report warns after this long without results
  buildRequests({ cfg, roles, market }) {
    return roles.map(r => ({ url: 'https://example.com/jobs.rss?q=' + encodeURIComponent(r.linkedin) }));
  },
  parse(text, request, ctx) {
    return parseFeed(text).map(x => ({
      title: x.title, url: x.link, postedAt: x.pubDate, description: x.description,
      remote: REMOTE_RE.test(x.title + ' ' + x.description) ? true : null   // null = unknown, AI decides
    }));
  }
};
```

Then:

1. Register it in `src/sources/index.js`.
2. Add its id to the `adapters` list of the markets where it makes sense (`presets/markets/*.json`).
3. Save a real response as `tests/fixtures/example-board.xml` (remove personal data) and add a test in `tests/unit/sources.test.js`.
4. `npm test`, then commit `src/`, `presets/`, `tests/` and the rebuilt `workflows/`.

Rules: public endpoints only, no bypassing bot protection, no logins. If a key is needed, set `needsSecret` and add a placeholder like `{JOOBLE_API_KEY}` handled in the HTTP node URL expression, so the key never enters item data (ADR 5).
