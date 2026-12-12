'use strict';
// Rule filters applied before AI. Each returns a reason string when the vacancy must be dropped, or null.

const LEVEL_WORDS = {
  junior: /\b(trainee|intern|internship)\b|стаж|практикант/i,
  middle: /\b(trainee|intern|internship|junior|jun)\b|стаж|джун|початківець/i,
  senior: /\b(trainee|intern|internship|junior|jun|middle|mid)\b|стаж|джун|мідл/i
};

/** Which configured role does this vacancy belong to? */
function matchRole(v, roles) {
  // The title must match a role pattern even when the feed is role specific: some feeds pad results with other roles
  const fits = r => r.includeRe.test(v.title) && !(r.excludeRe && r.excludeRe.test(v.title));
  const hinted = v.roleId && roles.find(x => x.id === v.roleId && fits(x));
  return hinted || roles.find(fits) || null;
}

function ruleFilter(v, ctx) {
  const { cfg, roles, market, now } = ctx;
  const role = matchRole(v, roles);
  if (!role) return { reason: 'role' };
  if (LEVEL_WORDS[cfg.minLevel] && LEVEL_WORDS[cfg.minLevel].test(v.title)) return { reason: 'level', role };
  if (cfg.excludeTitleRe && cfg.excludeTitleRe.test(v.title)) return { reason: 'title', role };
  if (now - v.postedAt > cfg.maxAgeDays * 864e5) return { reason: 'age', role };
  if (v.salary && v.salary.maxUsd && v.salary.maxUsd < cfg.salary.floorUsd) return { reason: 'salary', role };
  const formats = cfg.workFormats || ['remote', 'hybrid', 'office'];
  if (v.remote === false && !formats.includes('office') && !formats.includes('hybrid')) return { reason: 'office', role };
  if (v.remote === true && !formats.includes('remote')) return { reason: 'format', role };
  if (cfg.excludeCompanyRe && v.company && cfg.excludeCompanyRe.test(v.company)) return { reason: 'company', role };
  if (cfg.workFormat === 'remote' && v.remote === null && market.officeTitleRe && market.officeTitleRe.test(v.title)) return { reason: 'office', role };
  return { reason: null, role };
}

module.exports = { ruleFilter, matchRole, LEVEL_WORDS };
