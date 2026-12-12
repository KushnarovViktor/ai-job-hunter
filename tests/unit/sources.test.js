'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { byId, activeAdapters } = require('../../src/sources');
const { resolveConfig } = require('../../src/core/config');
const presets = require('../../src/presets.generated');
const { fx, CONFIG } = require('../helpers');

const ctx = resolveConfig(CONFIG, presets, { JOOBLE_API_KEY: 'k' });
const parse = (id, data, meta = {}) => byId[id].parse(data, { adapter: id, meta }, ctx);

test('registry: market adapters, disabled and keyless ones skipped', () => {
  assert.ok(activeAdapters(ctx.cfg, ctx.market).some(a => a.id === 'jooble'));
  const noKey = resolveConfig(CONFIG, presets, {});
  assert.ok(!activeAdapters(noKey.cfg, noKey.market).some(a => a.id === 'jooble'));
  const off = resolveConfig({ ...CONFIG, sources: { dou: { enabled: false } } }, presets, {});
  assert.ok(!activeAdapters(off.cfg, off.market).some(a => a.id === 'dou'));
});

test('every adapter has the full contract', () => {
  for (const a of Object.values(byId)) {
    for (const k of ['id', 'label', 'everyMinutes', 'silenceHours', 'buildRequests', 'parse']) assert.ok(a[k] !== undefined, `${a.id}.${k}`);
    assert.ok(Array.isArray(a.buildRequests(ctx)), a.id);
  }
});

test('requests: one per category or keyword, deduped, no secrets in URLs', () => {
  const dou = byId.dou.buildRequests(ctx);
  assert.deepEqual(dou.map(r => r.url), ['https://jobs.dou.ua/vacancies/feeds/?category=QA', 'https://jobs.dou.ua/vacancies/feeds/?category=Project%20Manager', 'https://jobs.dou.ua/vacancies/feeds/?category=DevOps']);
  const j = byId.jooble.buildRequests(ctx);
  assert.ok(j.every(r => r.method === 'POST' && r.url.includes('{JOOBLE_API_KEY}')));
  assert.equal(byId.telegram.buildRequests(ctx).length, 2);
  assert.equal(byId.ats.buildRequests(ctx).length, 2);
});

test('DOU: company and city out of the title, remote from title', () => {
  const r = parse('dou', fx('dou.xml'));
  assert.equal(r.length, 4);
  assert.deepEqual([r[0].title, r[0].company, r[0].remote], ['Manual QA Engineer', 'Acme Soft', true]);
  assert.equal(r[1].remote, false);
});

test('Djinni, LinkedIn search and email, Telegram', () => {
  assert.equal(parse('djinni', fx('djinni.xml'))[0].remote, true);
  const ls = parse('linkedin-search', fx('linkedin-search.html'));
  assert.deepEqual([ls[0].title, ls[0].company, ls[0].extId], ['QA Engineer', 'Globex', '4100000001']);
  const le = parse('linkedin-email', fx('linkedin-email.txt'));
  assert.deepEqual(le.map(x => x.title), ['Mobile QA Engineer', 'Release Manager']);
  const tg = parse('telegram', fx('telegram.html'), { channel: 'remote_qa_jobs', allRemote: true });
  assert.equal(tg.length, 1);
  assert.deepEqual([tg[0].title, tg[0].company, tg[0].url, tg[0].remote], ['QA Engineer (Web)', 'Hooli', 'https://hooli.example/jobs/1', true]);
});

test('ATS: location allow-list of the market, company from config', () => {
  const gh = parse('ats', fx('greenhouse.json'), { ats: 'greenhouse', slug: 'acme', company: 'Acme' });
  assert.deepEqual(gh.map(x => x.url), ['https://boards.greenhouse.io/acme/jobs/901']);
  const lv = parse('ats', fx('lever.json'), { ats: 'lever', slug: 'acme', company: 'Acme' });
  assert.deepEqual([lv[0].company, lv[0].remote], ['Acme', true]);
});

test('remote boards and Jooble', () => {
  const h = parse('remote-boards', fx('himalayas.json'), { board: 'himalayas' });
  assert.equal(h[0].remote, true);
  assert.match(h[0].salaryText, /\$36000-48000 per year/);
  const j = parse('jooble', fx('jooble.json'));
  assert.deepEqual(j.map(x => x.remote), [true, null]);
});

test('broken responses never throw', () => {
  for (const a of Object.values(byId)) {
    const meta = { channel: 'x', ats: 'lever', board: 'jobicy' };
    for (const bad of ['', '<html>blocked</html>', '{"error":1}', null]) assert.doesNotThrow(() => a.parse(bad, { meta }, ctx), a.id);
  }
});

test('all roles: requests stay bounded (LinkedIn OR groups, unfiltered remote boards)', () => {
  const all = resolveConfig({ roles: 'all' }, presets, {});
  assert.equal(all.roles.length, Object.keys(presets.roles).length);
  const li = byId['linkedin-search'].buildRequests(all);
  assert.equal(li.length, Math.ceil(all.roles.length / 5));
  assert.match(decodeURIComponent(li[0].url), /" OR "/);
  assert.ok(!li[0].url.includes('f_WT'), 'no remote filter unless asked');
  assert.equal(byId['remote-boards'].buildRequests(all).length, 2);
});
