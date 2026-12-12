'use strict';
// Final decision after AI. Returns { send: bool, reason, dream }.
function decide({ v, ai, cfg }) {
  const company = v.company || (ai && ai.company) || '';
  const dream = !!(cfg.dreamRe && cfg.dreamRe.test(company));
  if (cfg.excludeCompanyRe && company && cfg.excludeCompanyRe.test(company)) return { send: false, reason: 'company', dream };
  if (!ai) return { send: true, reason: null, dream };            // AI failed for 24 h: show it rather than lose it
  let format = ai.work_format;
  if (format === 'unknown' && v.remote === true) format = 'remote';
  if (format === 'unknown' && v.remote === false) format = 'office';
  // Formats the user did not pick are never shown, dream companies included (user rule)
  const allowed = cfg.workFormats || ['remote', 'hybrid', 'office'];
  if ((format === 'office' || format === 'hybrid') && !allowed.includes(format)) return { send: false, reason: 'office', dream };
  if (format === 'remote' && !allowed.includes('remote')) return { send: false, reason: 'format', dream };
  const domain = ai.domain || '';
  if (domain && cfg.excludeDomainsRe && cfg.excludeDomainsRe.test(domain)) return { send: false, reason: 'domain', dream };
  if (domain && cfg.domainsRe && !cfg.domainsRe.test(domain) && !dream) return { send: false, reason: 'domain', dream };
  if (cfg.locationCheck && ai.location_allowed === 'no') return { send: false, reason: 'location', dream };
  if (!dream && ai.score < cfg.minScore) return { send: false, reason: 'score', dream };
  return { send: true, reason: null, dream, format };
}
module.exports = { decide };
