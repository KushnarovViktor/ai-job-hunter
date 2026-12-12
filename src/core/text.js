'use strict';
// Text helpers shared by all modules. Pure functions, no n8n globals.

const ENTITIES = { '&nbsp;': ' ', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&' };

function decode(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;|&quot;|&#39;|&#x27;|&lt;|&gt;|&amp;/g, m => ENTITIES[m]);
}

function strip(s) {
  const once = String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, ' ');
  return decode(decode(once)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Lowercase letters and digits only: used for "same title + same company" comparisons
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const short = (s, n) => { const t = String(s || '').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };

function hash36(s) {
  let h = 0;
  for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

module.exports = { decode, strip, esc, norm, short, hash36 };
