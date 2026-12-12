'use strict';
// Shared start of every Code node: config, presets, state, translations. n8n globals come in through `n8n`
// so every node is a plain function that tests can call with fakes.
const { resolveConfig } = require('../core/config');
const presets = require('../presets.generated');
const { i18n } = require('../i18n');
const memory = require('../core/memory');
const { byId } = require('../sources');

function boot(n8n) {
  const env = n8n.$env || {};
  const { cfg, roles, market, errors } = resolveConfig(env.AJH_CONFIG || '', presets, env);
  const store = memory.open(n8n.$getWorkflowStaticData('global'), n8n.now);
  const lang = i18n(cfg.language);
  return { cfg, roles, market, errors, store, t: lang.t, aiLanguage: lang.aiLanguage, adapters: byId, now: n8n.now || Date.now(), presets };
}
module.exports = { boot };
