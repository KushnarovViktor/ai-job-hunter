'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseSalary } = require('../../src/core/salary');
const { makeVacancy } = require('../../src/core/vacancy');
const { resolveConfig } = require('../../src/core/config');
const { ruleFilter } = require('../../src/core/filters');
const memory = require('../../src/core/memory');
const { dueAdapters } = require('../../src/core/scheduler');
const { decide } = require('../../src/core/decide');
const { i18n, LANGS } = require('../../src/i18n');
const presets = require('../../src/presets.generated');
const { CONFIG, NOW } = require('../helpers');

const rates = { UAH: 42, EUR: 0.92 };
const ctx = () => resolveConfig(CONFIG, presets, {});

test('salary: currencies, ranges, k, yearly, noise', () => {
  assert.deepEqual(parseSalary('Remote $2000-3000', rates), { text: '$2000-3000', currency: 'USD', minUsd: 2000, maxUsd: 3000 });
  assert.equal(parseSalary('110 000 - 140 000 грн', rates).maxUsd, 3333);
  assert.equal(parseSalary('$90k per year', rates).maxUsd, 7500);
  assert.equal(parseSalary('€3,500 – 4,000', rates).minUsd, 3804);
  assert.equal(parseSalary('3+ years experience', rates), null);
  assert.equal(parseSalary('team of 1500 people', rates), null);
});

test('vacancy: stable id, tracking params removed, id fits Telegram callback', () => {
  const v = makeVacancy({ source: 'linkedin-email', title: '<b>QA</b> &amp; Test', url: 'https://x.com/jobs/view/4200000001/?trackingId=abc' }, { now: NOW });
  assert.equal(v.id, 'linkedin-email:4200000001');
  assert.equal(v.title, 'QA & Test');
  assert.equal(v.url, 'https://x.com/jobs/view/4200000001/');
  const long = makeVacancy({ source: 'x'.repeat(40), title: 't', url: 'https://a.b/' + 'c'.repeat(80) }, { now: NOW });
  assert.ok(Buffer.byteLength('a|' + long.id) <= 64);
});

test('config: defaults, validation errors, unknown role and market', () => {
  const ok = ctx();
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.cfg.maxPerRun, 5);
  const open = resolveConfig({}, presets, {});
  assert.deepEqual(open.errors, []);
  assert.equal(open.cfg.maxPerRun, 3);
  assert.equal(open.roles.length, Object.keys(presets.roles).length, 'all roles by default');
  assert.deepEqual([open.cfg.minLevel, open.cfg.workFormat, open.cfg.minScore, open.cfg.locationCheck], ['any', 'any', 0, false]);
  const bad = resolveConfig({ market: 'mars', roles: ['wizard'], minLevel: 'god' }, presets, {});
  assert.equal(bad.errors.length, 4);
  assert.match(resolveConfig('{oops', presets, {}).errors[0], /not valid JSON/);
  assert.ok(resolveConfig({ roles: [{ id: 'custom', label: 'Custom', include: 'unicorn' }] }, presets, {}).roles[0].includeRe.test('Unicorn wrangler'));
});

test('every role preset compiles and matches its own label', () => {
  for (const r of Object.values(presets.roles)) {
    assert.ok(r.dou.length && r.djinni.length && r.linkedin && r.skills, r.id);
    const re = new RegExp(r.include, 'i');
    assert.doesNotThrow(() => r.exclude && new RegExp(r.exclude, 'i'));
    assert.ok(re.test(r.linkedin), `${r.id}: include must match "${r.linkedin}"`);
  }
});

test('rule filter: role, level, age, salary floor, office, excluded company', () => {
  const { cfg, roles, market } = ctx();
  const f = p => ruleFilter(makeVacancy({ source: 't', url: 'https://a.b/1', ...p }, { now: NOW, rates }), { cfg, roles, market, now: NOW }).reason;
  assert.equal(f({ title: 'QA Engineer', remote: true }), null);
  assert.equal(f({ title: 'Warehouse Operator' }), 'role');
  assert.equal(f({ title: 'QA Automation Engineer' }), 'role');
  assert.equal(f({ title: 'Junior QA Engineer' }), 'level');
  assert.equal(f({ title: 'QA Engineer', postedAt: NOW - 30 * 864e5 }), 'age');
  assert.equal(f({ title: 'QA Engineer', description: '$800' }), 'salary');
  assert.equal(f({ title: 'QA Engineer', remote: false }), 'office');
  assert.equal(f({ title: 'QA Engineer (office)' }), 'office');
  assert.equal(f({ title: 'QA Engineer', company: 'Kramerica' }), 'company');
  assert.equal(f({ title: 'Release Manager' }), null);
});

test('memory: twins across sources, 30 day retention, metrics', () => {
  const s = memory.open({}, NOW);
  memory.markSent(s, { id: 'dou:1', title: 'QA Engineer', company: 'Acme Soft' }, NOW);
  assert.ok(memory.seen(s, { id: 'djinni:9', title: 'QA engineer', company: 'ACME soft' }));
  memory.open(s, NOW + 31 * 864e5);
  assert.equal(Object.keys(s.sent).length, 0);
  memory.count(s, 'found', 3, NOW);
  assert.equal(s.metrics['2026-12-12'].found, 3);
});

test('scheduler: each adapter runs at its own pace', () => {
  const store = { lastRun: { a: NOW - 5 * 60e3, b: NOW - 31 * 60e3 } };
  const due = dueAdapters([{ id: 'a', everyMinutes: 30 }, { id: 'b', everyMinutes: 30 }, { id: 'c', everyMinutes: 120 }], store, NOW);
  assert.deepEqual(due.map(a => a.id), ['b', 'c']);
});

test('decide: remote only has no exceptions, dream bypasses score, AI failure still sends', () => {
  const { cfg } = ctx();
  const ai = (p = {}) => ({ score: 80, work_format: 'remote', location_allowed: 'yes', ...p });
  const v = { company: 'Acme', remote: null };
  assert.equal(decide({ v, ai: ai(), cfg }).send, true);
  assert.equal(decide({ v: { company: 'Globex' }, ai: ai({ work_format: 'hybrid' }), cfg }).reason, 'office');
  assert.equal(decide({ v: { company: 'Globex' }, ai: ai({ score: 20 }), cfg }).send, true);
  assert.equal(decide({ v, ai: ai({ score: 20 }), cfg }).reason, 'score');
  assert.equal(decide({ v, ai: ai({ location_allowed: 'no' }), cfg }).reason, 'location');
  assert.equal(decide({ v: { company: 'Acme', remote: false }, ai: ai({ work_format: 'unknown' }), cfg }).reason, 'office');
  assert.equal(decide({ v, ai: null, cfg }).send, true);
});

test('i18n: every language has every key', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map(x => k + '.' + x) : [k])).sort();
  const base = keys(i18n('en').dict);
  for (const l of LANGS) assert.deepEqual(keys(i18n(l).dict), base, l);
  assert.equal(i18n('uk').t('silenceLine', { src: 'DOU', h: 30 }), 'DOU: 30 год без вакансій');
  assert.equal(i18n('xx').t('apply'), 'apply');
});

test('open defaults: nothing is filtered except role and age', () => {
  const { cfg, roles, market } = resolveConfig({}, presets, {});
  const f = p => ruleFilter(makeVacancy({ source: 't', url: 'https://a.b/1', ...p }, { now: NOW, rates }), { cfg, roles, market, now: NOW }).reason;
  assert.equal(f({ title: 'Junior Python Developer', remote: false, description: '$500' }), null);
  assert.equal(f({ title: 'Office Manager' }), 'role');
  const ai = { score: 5, work_format: 'office', location_allowed: 'no' };
  assert.equal(decide({ v: { company: 'X' }, ai, cfg }).send, true);
});

test('live run fixes: analytics is not marketing, salary ranges keep a hyphen', () => {
  const { roles } = resolveConfig({}, presets, {});
  const { matchRole } = require('../../src/core/filters');
  assert.equal(matchRole({ title: 'Senior Manager, Product Analytics (Growth)' }, roles).id, 'data-analyst');
  assert.equal(matchRole({ title: 'Growth Marketing Manager' }, roles).id, 'marketing');
  const { parseResult } = require('../../src/ai/providers');
  const r = parseResult(JSON.stringify({ score: 10, salary: '$115,000 – $135,000 USD', summary: 'Good role — apply' }));
  assert.equal(r.salary, '$115,000-$135,000 USD');
  assert.equal(r.summary, 'Good role, apply');
});

test('work formats and domains', () => {
  const mk = c => resolveConfig(c, presets, {}).cfg;
  const ai = p => ({ score: 80, work_format: 'remote', location_allowed: 'yes', domain: 'Fintech', ...p });
  const v = { company: 'X' };
  const hybridOk = mk({ workFormats: ['remote', 'hybrid'] });
  assert.equal(decide({ v, ai: ai({ work_format: 'hybrid' }), cfg: hybridOk }).send, true);
  assert.equal(decide({ v, ai: ai({ work_format: 'office' }), cfg: hybridOk }).reason, 'office');
  const officeOnly = mk({ workFormats: ['office'] });
  assert.equal(decide({ v, ai: ai(), cfg: officeOnly }).reason, 'format');
  assert.deepEqual(mk({ workFormat: 'remote' }).workFormats, ['remote']);
  const dom = mk({ domains: ['Fintech', 'iGaming'], excludeDomains: ['Crypto'] });
  assert.equal(decide({ v, ai: ai(), cfg: dom }).send, true);
  assert.equal(decide({ v, ai: ai({ domain: 'Telecom' }), cfg: dom }).reason, 'domain');
  assert.equal(decide({ v, ai: ai({ domain: '' }), cfg: dom }).send, true, 'unknown domain passes');
  assert.equal(decide({ v, ai: ai({ domain: 'Crypto' }), cfg: mk({ excludeDomains: ['crypto'] }) }).reason, 'domain');
  assert.ok(resolveConfig({ workFormats: ['moon'] }, presets, {}).errors.length);
});
