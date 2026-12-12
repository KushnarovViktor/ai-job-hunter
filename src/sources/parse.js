'use strict';
// Format parsers shared by adapters: RSS/Atom, JSON-LD JobPosting, safe JSON.
const { decode } = require('../core/text');

function parseFeed(xml) {
  const s = String(xml || '');
  const blocks = [...s.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => m[2]);
  return blocks.map(b => {
    const tag = t => {
      const r = b.match(new RegExp('<' + t + '\\b[^>]*>([\\s\\S]*?)</' + t + '>'));
      return r ? r[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').trim() : '';
    };
    const href = (b.match(/<link\b[^>]*href="([^"]+)"/) || [])[1];
    return {
      title: tag('title'),
      link: decode(tag('link') || href || ''),
      pubDate: tag('pubDate') || tag('published') || tag('updated'),
      description: tag('description') || tag('content') || tag('summary'),
      category: tag('category'),
      guid: tag('guid') || tag('id')
    };
  });
}

function json(data) {
  if (data && typeof data === 'object') return data;
  try { return JSON.parse(String(data)); } catch (e) { return null; }
}

// JS \b is ASCII only, so Cyrillic words need Unicode lookarounds
const REMOTE_RE = /(?<![\p{L}])(remote|віддален\p{L}*|удал[её]нн?\p{L}*|дистанц\p{L}*|work from home|wfh|fully distributed)/iu;
const OFFICE_RE = /(?<![\p{L}])(office|on.?site|onsite|hybrid|офіс\p{L}*|офис\p{L}*|гібрид\p{L}*|гибрид\p{L}*)(?![\p{L}])/iu;

module.exports = { parseFeed, json, REMOTE_RE, OFFICE_RE };
