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
  const diag = { input: 0, plan: 0, parsed: {}, errors: [] };
  try { return collect(n8n, diag); } catch (e) { return [{ json: { diagnostics: { ...diag, fatal: String(e && e.stack || e).slice(0, 800) } } }]; }
}

function collect(n8n, diag) {
  const ctx = boot(n8n);
  const { cfg, store, now, adapters } = ctx;
  const fresh = [];
  const perAdapter = {};
  const list = responses(n8n);
  diag.input = list.length;
  try { diag.plan = n8n.$('Plan sources').all().length; } catch (e) { diag.plan = 'n/a: ' + e.message; }
  for (const { req, data, failed } of list) {
    const a = adapters[req.adapter];
    if (!a || failed) { diag.parsed[req.adapter || 'unknown'] = diag.parsed[req.adapter || 'unknown'] || (failed ? 'failed' : 'no adapter'); continue; }
    let raw = [];
    try { raw = a.parse(data, req, ctx) || []; } catch (e) {
      memory.count(store, 'parseError:' + a.id, 1, now);
      if (diag.errors.length < 3) diag.errors.push(a.id + ': ' + String(e && e.stack || e).slice(0, 300));
      continue;
    }
    diag.parsed[a.id] = (typeof diag.parsed[a.id] === 'number' ? diag.parsed[a.id] : 0) + raw.length;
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
  // Nothing to score: return a diagnostics item so a manual run shows why (the next node ignores it)
  if (!batch.length) return [{ json: { diagnostics: { ...diag, fresh: fresh.length, today: store.metrics[new Date(now).toISOString().slice(0, 10)], now: new Date(now).toISOString() } } }];
  return batch.map(v => ({ json: { v } }));
}
module.exports = { run, responses };
