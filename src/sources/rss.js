'use strict';
// Any RSS or Atom feed from config: extraFeeds: [{ name, url, roleId? }]
const { parseFeed, REMOTE_RE, OFFICE_RE } = require('./parse');
module.exports = {
  id: 'rss', label: 'RSS', everyMinutes: 60, silenceHours: 72,
  buildRequests({ cfg }) { return cfg.extraFeeds.filter(f => f.url).map(f => ({ url: f.url, meta: { name: f.name || 'RSS', roleId: f.roleId || null } })); },
  parse(text, req) {
    return parseFeed(text).map(x => ({
      title: x.title, url: x.link, postedAt: x.pubDate, description: x.description, roleId: req.meta.roleId,
      remote: REMOTE_RE.test(x.title + ' ' + x.description) ? true : OFFICE_RE.test(x.title) ? false : null
    }));
  }
};
