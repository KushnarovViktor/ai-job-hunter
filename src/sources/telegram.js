'use strict';
// Public Telegram channels through the web preview t.me/s/<channel>. No bot or login needed.
// Channel entry: "name" or { name, allRemote: true, requireCompany: true }
const { decode } = require('../core/text');
const { REMOTE_RE } = require('./parse');

const channelsOf = ({ cfg, roles, market }) => {
  const list = cfg.telegramChannels.length ? cfg.telegramChannels
    : [...roles.flatMap(r => r.telegram || []), ...(market.telegramChannels || [])];
  const seen = new Set();
  return list.map(c => (typeof c === 'string' ? { name: c } : c)).filter(c => c.name && !seen.has(c.name) && seen.add(c.name));
};

module.exports = {
  id: 'telegram', label: 'Telegram', everyMinutes: 60, silenceHours: 48,
  buildRequests(ctx) {
    return channelsOf(ctx).map(c => ({ url: 'https://t.me/s/' + c.name, meta: { channel: c.name, allRemote: !!c.allRemote, requireCompany: !!c.requireCompany } }));
  },
  parse(html, req) {
    const { channel, allRemote, requireCompany } = req.meta;
    const out = [];
    for (const p of String(html || '').split(`data-post="${channel}/`).slice(1)) {
      const idm = p.match(/^(\d+)/);
      const tm = p.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
      if (!idm || !tm) continue;
      const lines = decode(tm[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')).split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length || /^#|top_vacancies/i.test(lines[0])) continue;      // digests and ads
      const title = lines[0].replace(/^[^\p{L}\p{N}]+/u, '').replace(/[^\p{L}\p{N})\]]+$/u, '');
      if (!title || title.length > 90) continue;                             // a long first line is a post, not a vacancy
      const body = lines.join('\n');
      const cm = body.match(/(?:Company|Компанія|Компания)\s*[:\-–]\s*(.+)/i);
      if (requireCompany && !cm) continue;
      const links = [...p.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(x => decode(x[1]))
        .filter(u => !/^https?:\/\/(t\.me|telegram\.org|cdn\d*\.telesco\.pe)/.test(u));
      out.push({
        title: title.slice(0, 120), company: cm ? cm[1].trim() : '', extId: `${channel}-${idm[1]}`,
        url: links[0] || `https://t.me/${channel}/${idm[1]}`,
        postedAt: (p.match(/<time[^>]+datetime="([^"]+)"/) || [])[1] || '',
        description: lines.slice(1).join(' '),
        remote: allRemote || REMOTE_RE.test(body) ? true : null
      });
    }
    return out;
  }
};
