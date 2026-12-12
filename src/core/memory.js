'use strict';
// Persistent state kept in n8n workflow static data. One namespace object, explicit retention.
const { norm } = require('./text');

const DAY = 864e5;

function open(store, now = Date.now()) {
  store.v = 2;
  store.sent = store.sent || {};          // id or twin key -> ts (30 days)
  store.retry = store.retry || {};        // id -> { first, last, v }
  store.lastRun = store.lastRun || {};    // adapter -> ts of last planned request
  store.lastFetch = store.lastFetch || {};// adapter -> ts of last non-empty response
  store.metrics = store.metrics || {};    // YYYY-MM-DD -> counters
  store.health = store.health || {};      // adapter -> date of last silence alert
  for (const [k, ts] of Object.entries(store.sent)) if (now - ts > 30 * DAY) delete store.sent[k];
  for (const d of Object.keys(store.metrics)) if (now - Date.parse(d) > 14 * DAY) delete store.metrics[d];
  return store;
}

const twinKey = v => (v.company ? `t:${norm(v.title)}|${norm(v.company)}` : '');
const seen = (store, v) => !!(store.sent[v.id] || (twinKey(v) && store.sent[twinKey(v)]));
function markSent(store, v, now = Date.now()) {
  store.sent[v.id] = now;
  const t = twinKey(v); if (t) store.sent[t] = now;
}

function count(store, key, n = 1, now = Date.now()) {
  const d = new Date(now).toISOString().slice(0, 10);
  const m = store.metrics[d] = store.metrics[d] || {};
  m[key] = (m[key] || 0) + n;
}

module.exports = { open, seen, markSent, twinKey, count, DAY };
