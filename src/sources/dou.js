'use strict';
// DOU.ua RSS by category. Title format: "<role> в <company>, <city or віддалено>".
const { parseFeed, REMOTE_RE } = require('./parse');

module.exports = {
  id: 'dou', label: 'DOU', everyMinutes: 30, silenceHours: 24,
  buildRequests({ roles }) {
    const seen = new Set(), out = [];
    for (const r of roles) for (const c of r.dou || []) {
      if (seen.has(c)) continue; seen.add(c);
      out.push({ url: 'https://jobs.dou.ua/vacancies/feeds/?category=' + encodeURIComponent(c), meta: { roleId: roles.length === 1 ? r.id : null } });
    }
    return out;
  },
  parse(text, req) {
    return parseFeed(text).map(x => {
      const k = x.title.lastIndexOf(' в ');
      const head = k > 0 ? x.title.slice(0, k) : x.title;
      const tail = k > 0 ? x.title.slice(k + 3) : '';
      const [company, ...where] = tail.split(',');
      const loc = where.join(',').trim();
      return {
        title: head, company: company || '', url: x.link, postedAt: x.pubDate, description: x.description,
        location: loc, remote: REMOTE_RE.test(loc || x.title), roleId: req.meta && req.meta.roleId
      };
    });
  }
};
