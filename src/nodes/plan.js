'use strict';
// Node "Plan sources": which adapters are due now, and their HTTP requests.
const { boot } = require('./runtime');
const { activeAdapters } = require('../sources');
const { dueAdapters } = require('../core/scheduler');

function run(n8n) {
  const ctx = boot(n8n);
  if (ctx.errors.length) {
    // Bad config must be loud: one Telegram message per day instead of silent nothing
    const day = new Date(ctx.now).toISOString().slice(0, 10);
    if (ctx.store.configAlert === day) return [];
    ctx.store.configAlert = day;
    return [{ json: { telegram: { text: '⚠️ AI Job Hunter config: ' + ctx.errors.join('; ') } } }];
  }
  const due = dueAdapters(activeAdapters(ctx.cfg, ctx.market).filter(a => !a.passive), ctx.store, ctx.now);
  const out = [];
  for (const a of due) {
    ctx.store.lastRun[a.id] = ctx.now;
    for (const r of a.buildRequests(ctx)) out.push({ json: { adapter: a.id, method: r.method || 'GET', url: r.url, body: r.body || null, meta: r.meta || {} } });
  }
  return out;
}
module.exports = { run };
