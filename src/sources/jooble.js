'use strict';
// Jooble REST API (free key). The key never enters item data: the HTTP node swaps {JOOBLE_API_KEY} from env.
const { json, REMOTE_RE } = require('./parse');

module.exports = {
  id: 'jooble', label: 'Jooble', everyMinutes: 720, silenceHours: 48, needsSecret: 'jooble',
  buildRequests({ roles, market }) {
    if (!market.jooble) return [];
    return roles.map(r => ({
      method: 'POST',
      url: `https://${market.jooble.host}/api/{JOOBLE_API_KEY}`,
      body: { keywords: `${r.linkedin} remote`, location: market.jooble.location || '' }
    }));
  },
  parse(data) {
    const d = json(data);
    return ((d && d.jobs) || []).map(x => {
      const text = [x.location, x.type, x.snippet, x.title].join(' ');
      return {
        title: x.title, company: x.company, url: x.link, postedAt: x.updated, extId: String(x.id || ''),
        salaryText: x.salary, location: x.location, description: [x.location, x.type, x.salary, x.snippet].filter(Boolean).join(' '),
        remote: REMOTE_RE.test(text) ? true : false // Jooble mixes office jobs in: no remote word means office
      };
    });
  }
};
