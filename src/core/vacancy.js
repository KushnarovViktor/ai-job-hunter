'use strict';
// The one vacancy shape every source adapter produces. Everything downstream relies only on this.
const { strip, hash36 } = require('./text');
const { parseSalary } = require('./salary');

/**
 * @typedef {Object} Vacancy
 * @property {string} id          stable id: "<source>:<external id>" (max 50 chars, Telegram callback limit)
 * @property {string} source      adapter id, e.g. "dou"
 * @property {string} title
 * @property {string} company
 * @property {string} url         canonical link without tracking params
 * @property {string} location
 * @property {boolean|null} remote  true / false / null (unknown)
 * @property {{text:string,currency:string,minUsd:number|null,maxUsd:number|null}|null} salary
 * @property {number} postedAt    epoch ms (now if unknown)
 * @property {string} description plain text, max 1500 chars
 * @property {string|null} roleId  role preset id from the feed, if the feed is role specific
 */

function makeVacancy(p, ctx = {}) {
  const now = ctx.now || Date.now();
  const url = String(p.url || p.link || '').trim().split('#')[0].replace(/[?&](utm_[^&]+|trk[^&]*|refId=[^&]+|trackingId=[^&]+)/g, '').replace(/\?$/, '');
  const title = strip(p.title);
  const description = strip(p.description || '').slice(0, 1500);
  const ext = p.extId || (url.match(/(\d{5,})/) || [])[1] || hash36(url || title);
  let id = `${p.source}:${ext}`;
  if (id.length > 50) id = `${String(p.source).slice(0, 20)}:${hash36(id)}`;
  const posted = Date.parse(p.postedAt || '') || (typeof p.postedAt === 'number' ? p.postedAt : 0) || now;
  return {
    id,
    source: p.source,
    title,
    company: strip(p.company || ''),
    url,
    location: strip(p.location || ''),
    remote: p.remote === true ? true : p.remote === false ? false : null,
    salary: p.salary || parseSalary(`${p.salaryText || ''} ${title} ${description}`, ctx.rates),
    postedAt: posted,
    description,
    roleId: p.roleId || null
  };
}

module.exports = { makeVacancy };
