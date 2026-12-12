'use strict';
// Finds a salary in free text and converts it to USD per month.
// rates: units of local currency per 1 USD, e.g. { UAH: 42, EUR: 0.92, PLN: 3.9 }

const CUR = [
  ['USD', /^(\$|usd|дол)/i],
  ['EUR', /^(€|eur)/i],
  ['UAH', /^(грн|uah|₴)/i],
  ['PLN', /^(zł|pln)/i]
];
const RE = /(\$|€|usd|eur)?\s?(\d[\d\s  .,]*\d|\d)\s?([kк])?(?:\s?(?:[–—-]|to|до)\s?(\$|€)?\s?(\d[\d\s  .,]*\d|\d)\s?([kк])?)?\s?(\$|€|usd|eur|грн|uah|₴|zł|pln)?(\s*(?:per|\/|в|на)\s*(?:year|yr|annum|рік|год))?/gi;

const toNum = s => {
  let t = String(s).replace(/[\s  ]/g, '');
  t = t.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const x = Number(t);
  return Number.isFinite(x) ? x : 0;
};

function parseSalary(text, rates = {}) {
  const t = String(text || '');
  for (const m of t.matchAll(RE)) {
    const curTok = m[1] || m[4] || m[7];
    if (!curTok) continue; // a bare number is not a salary
    const cur = (CUR.find(([, re]) => re.test(curTok)) || [])[0];
    if (!cur) continue;
    let lo = toNum(m[2]) * (m[3] ? 1000 : 1);
    let hi = m[5] ? toNum(m[5]) * (m[6] || m[3] ? 1000 : 1) : lo;
    if (lo < 100) continue; // "3 years", "$5" and similar noise
    const rate = cur === 'USD' ? 1 : rates[cur];
    const textOut = m[0].replace(/\s+/g, ' ').trim();
    if (!rate) return { text: textOut, currency: cur, minUsd: null, maxUsd: null };
    let minUsd = lo / rate, maxUsd = hi / rate;
    if (m[8] || maxUsd > 40000) { minUsd /= 12; maxUsd /= 12; } // yearly salary
    return { text: textOut, currency: cur, minUsd: Math.round(minUsd), maxUsd: Math.round(maxUsd) };
  }
  return null;
}

module.exports = { parseSalary };
