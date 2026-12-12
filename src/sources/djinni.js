'use strict';
// Djinni RSS by primary_keyword. Unknown keywords silently return the general feed,
// so role matching by title always runs downstream (see docs/adr/0004).
const { parseFeed, REMOTE_RE, OFFICE_RE } = require('./parse');

module.exports = {
  id: 'djinni', label: 'Djinni', everyMinutes: 30, silenceHours: 24,
  buildRequests({ roles }) {
    const seen = new Set(), out = [];
    for (const r of roles) for (const k of r.djinni || []) {
      if (seen.has(k)) continue; seen.add(k);
      out.push({ url: 'https://djinni.co/jobs/rss/?primary_keyword=' + encodeURIComponent(k) });
    }
    return out;
  },
  parse(text) {
    return parseFeed(text).map(x => {
      const hay = x.description || '';
      const remote = /full(y)? remote|remote only|only remote/i.test(hay) ? true
        : /\boffice\b|\bhybrid\b/i.test(hay) && !REMOTE_RE.test(hay) ? false : (OFFICE_RE.test(x.title) ? false : null);
      return { title: x.title, url: x.link, postedAt: x.pubDate, description: x.description, remote };
    });
  }
};
