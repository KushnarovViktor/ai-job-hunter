'use strict';
// Node "Settings" of the buttons workflow: candidate, interface strings and roles from AJH_CONFIG.
// Other nodes of that workflow read $('Settings').first().json. No keys here: HTTP nodes read them from env.
const { resolveConfig } = require('../core/config');
const presets = require('../presets.generated');
const { i18n } = require('../i18n');

function run(n8n) {
  const env = n8n.$env || {};
  const { cfg, roles, errors } = resolveConfig(env.AJH_CONFIG || '', presets, env);
  const lang = i18n(cfg.language);
  const c = cfg.candidate;
  return [{ json: {
    errors,
    language: cfg.language,
    aiLanguage: lang.aiLanguage,
    timeZone: cfg.timeZone || 'Europe/Kyiv',
    s: lang.dict,
    roles: roles.map(r => ({ id: r.id, label: r.label, skills: r.skills })),
    candidate: {
      name: c.name || '', fileName: c.fileName || String(c.name || 'Candidate').replace(/\s+/g, '_'),
      location: c.location || '', email: c.email || '', linkedin: c.linkedin || '', telegram: c.telegram || '', phone: c.phone || '',
      availability: c.availability || 'available to start 2 weeks after an offer',
      profile: c.profile || '', ndaRule: c.ndaRule || '', ndaWords: c.ndaWords || [],
      letterFacts: c.letterFacts || '', headlineRoles: c.headlineRoles || roles.map(r => r.label).join(', '),
      base: c.base || {}, education: c.education || '', languages: c.languages || ''
    }
  } }];
}
module.exports = { run };
