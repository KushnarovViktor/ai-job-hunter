'use strict';
// Node "Decide and render": final rules, retry queue, Telegram payloads, metrics.
const { boot } = require('./runtime');
const { decide } = require('../core/decide');
const { renderCard } = require('../core/render');
const memory = require('../core/memory');

const RETRY_WINDOW = 24 * 3600e3;

function run(n8n) {
  const ctx = boot(n8n);
  const { cfg, store, now } = ctx;
  const out = [];
  for (const it of n8n.$input.all()) {
    const { v, result: ai, provider } = it.json;
    if (!ai) {
      const rec = store.retry[v.id] || { first: now, last: now, v };
      if (now - rec.first < RETRY_WINDOW) { store.retry[v.id] = { ...rec, last: now, v }; memory.count(store, 'aiRetry', 1, now); continue; }
    }
    delete store.retry[v.id];
    if (ai) memory.count(store, 'scored', 1, now);
    const d = decide({ v, ai, cfg });
    if (!d.send) { memory.count(store, 'drop:' + d.reason, 1, now); continue; }
    const role = ctx.roles.find(r => r.id === v.roleId) || ctx.roles[0];
    memory.count(store, 'sent', 1, now);
    out.push({ json: { telegram: renderCard({ v, ai, role, dream: d.dream, format: d.format, provider, cfg, market: ctx.market, t: ctx.t, adapters: ctx.adapters }), id: v.id, score: ai ? ai.score : null } });
  }
  return out;
}
module.exports = { run };
