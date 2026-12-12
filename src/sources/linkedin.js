'use strict';
// LinkedIn: guest search (no login) and job alert emails (IMAP).
const { strip } = require('../core/text');

const search = {
  id: 'linkedin-search', label: 'LinkedIn', everyMinutes: 120, silenceHours: 24,
  buildRequests({ cfg, roles, market }) {
    if (!market.linkedin) return [];
    // Up to 5 roles per request with OR, so "all roles" stays at a handful of requests
    const groups = [];
    for (let i = 0; i < roles.length; i += 5) groups.push(roles.slice(i, i + 5));
    const remote = cfg.workFormat === 'remote' ? '&f_WT=2' : '';
    return groups.map(g => ({
      url: 'https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=' +
        encodeURIComponent(g.map(r => (g.length > 1 ? `"${r.linkedin}"` : r.linkedin)).join(' OR ')) +
        `&geoId=${market.linkedin.geoId}${remote}&f_TPR=r86400&sortBy=DD&start=0`,
      meta: { roleId: g.length === 1 ? g[0].id : null }
    }));
  },
  // LinkedIn pads guest results with unrelated jobs and ignores f_WT: role and format are decided downstream
  parse(html) {
    const pick = (s, re) => { const m = s.match(re); return m ? strip(m[1]) : ''; };
    const out = [];
    for (const chunk of String(html || '').split(/<li[\s>]/).slice(1)) {
      const idm = chunk.match(/jobPosting:(\d{6,})/) || chunk.match(/jobs\/view\/[^"?]*?-(\d{6,})/) || chunk.match(/jobs\/view\/(\d{6,})/);
      const title = pick(chunk, /base-search-card__title[^>]*>([\s\S]*?)<\/h3>/) || pick(chunk, /<span class="sr-only">([\s\S]*?)<\/span>/);
      if (!idm || !title) continue;
      out.push({
        title, extId: idm[1], url: `https://www.linkedin.com/jobs/view/${idm[1]}/`,
        company: pick(chunk, /base-search-card__subtitle[^>]*>([\s\S]*?)<\/h4>/),
        location: pick(chunk, /job-search-card__location[^>]*>([\s\S]*?)<\/span>/),
        postedAt: (chunk.match(/datetime="([^"]+)"/) || [])[1] || '', remote: null
      });
    }
    return out;
  }
};

const email = {
  id: 'linkedin-email', label: 'LinkedIn', everyMinutes: Infinity, silenceHours: 48, passive: true,
  buildRequests() { return []; },
  // Plain-text part of "Job alert" emails: blocks separated by dashes, each with title, company, location and a /jobs/view/<id> link
  parse(text, req) {
    const out = [];
    const blocks = String(text || '').replace(/\r/g, '').split(/\n-{10,}\n/);
    for (const b of blocks) {
      const idm = b.match(/linkedin\.com\/(?:comm\/)?jobs\/view\/(\d+)/);
      if (!idm) continue;
      const groups = b.split(/\n\s*\n/).map(g => g.split('\n').map(s => s.trim()).filter(Boolean)).filter(g => g.length);
      const gi = groups.findIndex(g => g.some(l => /jobs\/view\//.test(l)));
      let head = groups[gi].filter(l => !/https?:\/\//.test(l));
      if (head.length < 3 && gi > 0) head = groups[gi - 1];
      const h = head.slice(-3);
      if (h.length < 2) continue;
      out.push({ title: h[0], company: h[1] || '', location: h[2] || '', extId: idm[1],
        url: `https://www.linkedin.com/jobs/view/${idm[1]}/`, postedAt: (req && req.meta && req.meta.date) || '', remote: null });
    }
    return out;
  }
};

module.exports = { search, email };
