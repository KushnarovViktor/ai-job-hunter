'use strict';
// Company career sites through public ATS APIs. Config: companyBoards: [{ ats, slug, company }]
const { strip } = require('../core/text');
const { parseFeed, json } = require('./parse');

const URLS = {
  lever: s => `https://api.lever.co/v0/postings/${s}?mode=json`,
  greenhouse: s => `https://boards-api.greenhouse.io/v1/boards/${s}/jobs`,
  greenhouse_eu: s => `https://boards-api.eu.greenhouse.io/v1/boards/${s}/jobs`,
  ashby: s => `https://api.ashbyhq.com/posting-api/job-board/${s}`,
  workable: s => `https://apply.workable.com/api/v1/widget/accounts/${s}`,
  recruitee: s => `https://${s}.recruitee.com/api/offers/`,
  teamtailor: s => `https://${s}.teamtailor.com/jobs.rss`,
  smartrecruiters: s => `https://api.smartrecruiters.com/v1/companies/${s}/postings`,
  breezy: s => `https://${s}.breezy.hr/json`
};
const iso = v => (v ? new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v).toISOString() : '');

const PARSERS = {
  lever: d => (Array.isArray(d) ? d : []).map(x => ({
    title: x.text, url: x.hostedUrl, postedAt: iso(x.createdAt), extId: x.id,
    location: [x.categories && x.categories.location, x.workplaceType].filter(Boolean).join(' '),
    description: (x.descriptionPlain || '').slice(0, 1500),
    remote: x.workplaceType === 'remote' ? true : x.workplaceType === 'onsite' || x.workplaceType === 'hybrid' ? false : null
  })),
  greenhouse: d => ((d && d.jobs) || []).map(x => ({
    title: x.title, url: x.absolute_url, postedAt: x.first_published || x.updated_at, extId: String(x.id),
    location: (x.location && x.location.name) || '', remote: /remote/i.test((x.location && x.location.name) || '') ? true : null
  })),
  ashby: d => ((d && d.jobs) || []).map(x => ({
    title: x.title, url: x.jobUrl, postedAt: x.publishedAt, extId: x.id, location: x.location || '',
    description: strip(x.descriptionPlain || '').slice(0, 1500), remote: x.isRemote === true ? true : x.workplaceType === 'OnSite' ? false : null
  })),
  workable: d => ((d && d.jobs) || []).map(x => ({
    title: x.title, url: x.url || x.shortlink, postedAt: x.published_on || x.created_at, extId: x.shortcode,
    location: [x.city, x.country].filter(Boolean).join(', '), remote: x.telecommuting ? true : null
  })),
  recruitee: d => ((d && d.offers) || []).map(x => ({
    title: x.title, url: x.careers_url, postedAt: x.published_at || x.created_at, extId: String(x.id), location: x.location || '',
    description: strip(x.description).slice(0, 1500), remote: x.remote ? true : null
  })),
  teamtailor: d => parseFeed(d).map(x => ({ title: x.title, url: x.link, postedAt: x.pubDate, description: x.description, remote: null })),
  smartrecruiters: (d, c) => ((d && d.content) || []).map(x => ({
    title: x.name, url: `https://jobs.smartrecruiters.com/${c.slug}/${x.id}`, postedAt: x.releasedDate, extId: String(x.id),
    location: x.location ? [x.location.city, x.location.country].filter(Boolean).join(', ') : '', remote: x.location && x.location.remote ? true : null
  })),
  breezy: d => (Array.isArray(d) ? d : []).map(x => ({
    title: x.name, url: x.url, postedAt: x.published_date, extId: String(x.id),
    location: (x.location && x.location.name) || '', remote: x.location && x.location.is_remote ? true : null
  }))
};
PARSERS.greenhouse_eu = PARSERS.greenhouse;

module.exports = {
  id: 'ats', label: 'Company sites', everyMinutes: 180, silenceHours: 24,
  ATS: Object.keys(URLS),
  buildRequests({ cfg }) {
    return cfg.companyBoards.filter(c => URLS[c.ats] && c.slug).map(c => ({ url: URLS[c.ats](c.slug), meta: { ats: c.ats, slug: c.slug, company: c.company || c.slug } }));
  },
  parse(data, req, ctx) {
    const c = req.meta;
    const d = c.ats === 'teamtailor' ? data : json(data);
    const allow = ctx && ctx.market && ctx.market.locationAllowRe;
    return PARSERS[c.ats](d, c)
      .filter(j => !j.location || !allow || allow.test(j.location) || j.remote === true)
      .map(j => ({ ...j, company: c.company }));
  }
};
