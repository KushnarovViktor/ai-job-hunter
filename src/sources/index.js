'use strict';
// Adapter registry. To add a source: write a module with { id, label, everyMinutes, silenceHours, buildRequests, parse }
// and register it here. Nothing else in the pipeline changes.
const linkedin = require('./linkedin');
const ADAPTERS = [
  require('./dou'), require('./djinni'), require('./jooble'),
  linkedin.search, linkedin.email,
  require('./telegram'), require('./ats'), require('./remote-boards'), require('./rss')
];
const byId = Object.fromEntries(ADAPTERS.map(a => [a.id, a]));

/** Adapters active for this config: market list + always-on config-driven ones, minus disabled. */
function activeAdapters(cfg, market) {
  const ids = new Set([...(market.adapters || []), 'rss']);
  return ADAPTERS.filter(a => ids.has(a.id) && !(cfg.sources[a.id] && cfg.sources[a.id].enabled === false))
    .filter(a => !a.needsSecret || cfg.secrets[a.needsSecret])
    .map(a => ({ ...a, everyMinutes: (cfg.sources[a.id] && cfg.sources[a.id].everyMinutes) || a.everyMinutes }));
}
module.exports = { ADAPTERS, byId, activeAdapters };
