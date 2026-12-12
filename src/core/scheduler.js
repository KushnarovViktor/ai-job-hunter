'use strict';
// One trigger every 10 minutes; each adapter declares how often it wants to run.
function dueAdapters(adapters, store, now = Date.now()) {
  return adapters.filter(a => now - (store.lastRun[a.id] || 0) >= a.everyMinutes * 60e3 - 60e3);
}
module.exports = { dueAdapters };
