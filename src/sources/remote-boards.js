'use strict';
// Remote-only aggregators with open APIs: Himalayas and Jobicy. Every job here is remote by definition.
const { strip } = require('../core/text');
const { json } = require('./parse');

module.exports = {
  id: 'remote-boards', label: 'Remote boards', everyMinutes: 180, silenceHours: 48,
  buildRequests({ roles, market }) {
    const country = market.himalayasCountry ? '&country=' + encodeURIComponent(market.himalayasCountry) : '';
    // Many roles: take the latest jobs without a query; role matching by title happens downstream anyway
    if (roles.length > 5) return [
      { url: `https://himalayas.app/jobs/api/search?sort=recent${country}`, meta: { board: 'himalayas' } },
      { url: 'https://jobicy.com/api/v2/remote-jobs?count=100', meta: { board: 'jobicy' } }
    ];
    return roles.flatMap(r => [
      { url: `https://himalayas.app/jobs/api/search?q=${encodeURIComponent(r.linkedin)}${country}&sort=recent`, meta: { board: 'himalayas' } },
      { url: `https://jobicy.com/api/v2/remote-jobs?count=50&tag=${encodeURIComponent(r.linkedin)}`, meta: { board: 'jobicy' } }
    ]);
  },
  parse(data, req) {
    const d = json(data) || {};
    if (req.meta.board === 'himalayas') return (d.jobs || []).map(x => {
      const loc = (x.locationRestrictions || []).join(', ');
      return {
        title: x.title, company: x.companyName, url: /^https?:/.test(x.guid || '') ? x.guid : x.applicationLink,
        postedAt: x.pubDate ? x.pubDate * 1000 : '', extId: 'h' + String(x.guid || '').replace(/\D/g, '').slice(-12),
        location: loc || 'Worldwide', remote: true,
        salaryText: x.minSalary || x.maxSalary ? `${x.currency === 'EUR' ? '€' : '$'}${x.minSalary || x.maxSalary}-${x.maxSalary || x.minSalary} per ${x.salaryPeriod || 'year'}` : '',
        description: strip(x.excerpt || x.description).slice(0, 1500)
      };
    });
    return (d.jobs || []).map(x => ({
      title: x.jobTitle, company: x.companyName, url: x.url, postedAt: x.pubDate, extId: 'j' + x.id,
      location: x.jobGeo || '', remote: true, description: strip(x.jobExcerpt || '').slice(0, 1500)
    }));
  }
};
