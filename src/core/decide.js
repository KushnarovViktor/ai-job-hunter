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
  // Remote only means remote only: no exception for dream companies (user rule)
  if (cfg.workFormat === 'remote' && (format === 'office' || format === 'hybrid')) return { send: false, reason: 'office', dream };
  if (cfg.locationCheck && ai.location_allowed === 'no') return { send: false, reason: 'location', dream };
  if (!dream && ai.score < cfg.minScore) return { send: false, reason: 'score', dream };
  return { send: true, reason: null, dream, format };
}
module.exports = { decide };
