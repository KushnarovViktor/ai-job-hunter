'use strict';
// Node "Health report" (daily): silent sources and yesterday's funnel in one message.
const { boot } = require('./runtime');
const { activeAdapters } = require('../sources');
const { esc } = require('../core/text');

function run(n8n) {
  const ctx = boot(n8n);
  const { store, now, t, cfg } = ctx;
  const lines = [];
  // Silence: an adapter that returned nothing for longer than its own limit. One alert per adapter per day.
  const day = new Date(now).toISOString().slice(0, 10);
  const silent = [];
  for (const a of activeAdapters(cfg, ctx.market)) {
    if (a.id === 'rss' && !cfg.extraFeeds.length) continue;
    if (a.id === 'ats' && !cfg.companyBoards.length) continue;
    const last = store.lastFetch[a.id];
    if (!last) { store.lastFetch[a.id] = now; continue; } // first run: start counting from now
    const h = Math.floor((now - last) / 3600e3);
    if (h >= a.silenceHours && store.health[a.id] !== day) { store.health[a.id] = day; silent.push(t('silenceLine', { src: a.label, h })); }
  }
  if (silent.length) lines.push(`🔕 <b>${esc(t('silenceTitle'))}</b>`, ...silent.map(esc), '');

  const y = new Date(now - 864e5).toISOString().slice(0, 10);
  const m = store.metrics[y];
  if (m) {
    const drops = Object.entries(m).filter(([k, n]) => k.startsWith('drop:') && n).sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${t('reasons.' + k.slice(5))} ${n}`).join(', ');
    lines.push(`📊 <b>${esc(t('digestTitle'))}</b>`, esc(t('digestLine', { found: m.found || 0, fresh: m.fresh || 0, scored: m.scored || 0, sent: m.sent || 0 })));
    if (drops) lines.push(esc(t('digestDrops', { list: drops })));
  }
  if (!lines.length) return [];
  return [{ json: { telegram: { text: lines.join('\n').trim(), parse_mode: 'HTML', disable_web_page_preview: true } } }];
}
module.exports = { run };
