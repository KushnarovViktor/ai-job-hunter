'use strict';
// Node "Collect and filter": parse every response, normalize, dedupe, rule-filter, merge retries, cap.
const { boot } = require('./runtime');
const { makeVacancy } = require('../core/vacancy');
const { ruleFilter } = require('../core/filters');
const memory = require('../core/memory');

function responses(n8n) {
  const input = n8n.$input.all();
  let plan = [];
  try { plan = n8n.$('Plan sources').all(); } catch (e) { /* email path: no plan node in this execution */ }
  return input.map((it, i) => {
    const j = it.json || {};
    if (j.adapter === 'linkedin-email') return { req: { adapter: j.adapter, meta: j.meta }, data: j.data };
    const req = (plan[i] && plan[i].json) || {};
    const data = typeof j.data === 'string' ? j.data : j;   // text responses come as { data }, JSON ones as the object itself
    return { req, data, failed: !!j.error };
  });
}

function run(n8n) {
  const ctx = boot(n8n);
  const { cfg, store, now, adapters } = ctx;
  const fresh = [];
  const perAdapter = {};
  for (const { req, data, failed } of responses(n8n)) {
    const a = adapters[req.adapter];
    if (!a || failed) continue;
    let raw = [];
    try { raw = a.parse(data, req, ctx) || []; } catch (e) { memory.count(store, 'parseError:' + a.id, 1, now); continue; }
    perAdapter[a.id] = (perAdapter[a.id] || 0) + raw.length;
    for (const r of raw) {
      if (!r.title || !r.url) continue;
      const v = makeVacancy({ ...r, source: a.id }, { now, rates: ctx.market.rates });
      memory.count(store, 'found', 1, now);
      if (memory.seen(store, v)) { memory.count(store, 'drop:seen', 1, now); continue; }
      const { reason, role } = ruleFilter(v, { cfg, roles: ctx.roles, market: ctx.market, now });
      memory.markSent(store, v, now);                        // decided once, never re-evaluated
      if (reason) { memory.count(store, 'drop:' + reason, 1, now); continue; }
      fresh.push({ ...v, roleId: role.id });
    }
  }
  for (const [id, n] of Object.entries(perAdapter)) if (n) store.lastFetch[id] = now;

  // Vacancies whose AI scoring failed earlier: retry at most every 10 minutes, oldest first
  const retries = Object.values(store.retry).filter(r => now - r.last >= 9 * 60e3).sort((x, y) => x.first - y.first).map(r => ({ ...r.v, retry: true }));
  const batch = [...retries, ...fresh.sort((x, y) => y.postedAt - x.postedAt)].slice(0, cfg.maxPerRun);
  for (const v of batch) if (v.retry) store.retry[v.id].last = now;
  // Overflow is not lost: it goes to the retry queue and is picked up by the next runs
  for (const v of fresh.slice(Math.max(0, cfg.maxPerRun - retries.length))) if (!batch.includes(v)) store.retry[v.id] = { first: now, last: 0, v };
  // Bounded queue: with many roles the inflow can exceed AI capacity, so the oldest waiting ones go first
  const waiting = Object.values(store.retry).sort((a, b) => a.first - b.first);
  for (const r of waiting.slice(0, Math.max(0, waiting.length - cfg.maxQueue))) { delete store.retry[r.v.id]; memory.count(store, 'drop:queue', 1, now); }
  memory.count(store, 'fresh', fresh.length, now);
  return batch.map(v => ({ json: { v } }));
}
module.exports = { run, responses };
