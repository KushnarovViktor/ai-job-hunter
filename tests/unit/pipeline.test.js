'use strict';
// End to end through the GENERATED workflow code (workflows/*.json), the way n8n runs it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fx, NOW, ENV, fakeN8n, runNode } = require('../helpers');

const WF = 'job-hunter.json';
const plan = store => runNode(WF, 'Plan sources', fakeN8n({ store })).map(i => i.json);
const answer = req => {
  if (req.url.includes('jobs.dou.ua') && req.url.includes('QA')) return { data: fx('dou.xml') };
  if (req.url.includes('djinni.co') && req.url.includes('=QA')) return { data: fx('djinni.xml') };
  if (req.url.includes('linkedin.com')) return { data: fx('linkedin-search.html') };
  if (req.url.includes('t.me/s/remote_qa_jobs')) return { data: fx('telegram.html') };
  if (req.url.includes('greenhouse')) return { data: fx('greenhouse.json') };
  if (req.url.includes('lever')) return { data: fx('lever.json') };
  if (req.url.includes('himalayas')) return { data: fx('himalayas.json') };
  if (req.url.includes('jooble')) return { data: fx('jooble.json') };
  return { error: { message: 'timeout' } };
};

test('full run: plan, collect, AI with fallback, decide, card, health', () => {
  const store = {};
  const reqs = plan(store);
  assert.ok(reqs.length >= 8, 'requests planned: ' + reqs.length);
  assert.ok(reqs.every(r => !/g-test|q-test|j-test/.test(JSON.stringify(r))), 'no secrets in items');
  assert.equal(plan(store).length, 0, 'nothing due 0 minutes later');

  const collected = runNode(WF, 'Collect and filter', fakeN8n({ input: reqs.map(answer), nodes: { 'Plan sources': reqs }, store })).map(i => i.json);
  assert.equal(collected.length, 5, 'capped at maxPerRun');
  const titles = collected.map(x => x.v.title);
  assert.ok(!titles.some(t => /Python|Sales|Warehouse|Junior/.test(t)), titles.join(' | '));
  assert.ok(Object.keys(store.retry).length > 0, 'overflow kept for the next run');
  assert.ok(store.metrics['2026-12-12']['drop:role'] > 0);

  const page = collected.map(() => ({ data: '<html><script type="application/ld+json">{"@type":"JobPosting","description":"Test web shop","hiringOrganization":{"name":"Acme"}}</script></html>' }));
  const built = runNode(WF, 'Build AI request', fakeN8n({ input: page, nodes: { 'Collect and filter': collected }, store })).map(i => i.json);
  assert.equal(built[0].ai.provider, 'gemini');
  assert.match(built[0].prompt, /JobPosting|Test web shop/);
  assert.deepEqual(built[0].chain, ['gemini', 'groq']);

  // First item: Gemini answers. Others: Gemini fails, Groq answers for the second one only.
  const ok = JSON.parse(fx('gemini-ok.json'));
  const read1 = runNode(WF, 'Read AI answer', fakeN8n({ input: built.map((_, i) => (i === 0 ? ok : { error: { message: '503' } })), nodes: { 'Build AI request': built } })).map(i => i.json);
  assert.equal(read1[0].hasNext, false);
  assert.equal(read1[1].hasNext, true);
  const next = runNode(WF, 'Next AI provider', fakeN8n({ input: read1.slice(1), store })).map(i => i.json);
  assert.equal(next[0].ai.provider, 'groq');
  assert.equal(next[0].ai.body.model, 'openai/gpt-oss-120b');
  const groqOk = { choices: [{ message: { content: ok.candidates[0].content.parts[0].text.replace('"score":82', '"score":40') } }] };
  const read2 = runNode(WF, 'Read next AI answer', fakeN8n({ input: next.map((_, i) => (i === 0 ? groqOk : {})), nodes: { 'Next AI provider': next } })).map(i => i.json);

  const cards = runNode(WF, 'Decide and render', fakeN8n({ input: [read1[0], ...read2], store })).map(i => i.json);
  assert.equal(cards.length, 1, 'score 40 dropped, failed ones wait for retry');
  const card = cards[0].telegram;
  assert.match(card.text, /🟢 <b>82<\/b> · apply/);
  assert.match(card.text, /🧭 /);
  assert.ok(!/[—–]/.test(card.text), 'no long dashes in the card');
  assert.equal(card.reply_markup.inline_keyboard[0][0].callback_data, 'a|' + read1[0].v.id);
  assert.ok(Object.keys(store.retry).length >= 7, 'AI failures and overflow queued');

  const health = runNode(WF, 'Health report', fakeN8n({ store, now: NOW + 864e5 })).map(i => i.json);
  assert.match(health[0].telegram.text, /Yesterday[\s\S]*sent 1/);
});

test('second run picks retries first, without new fetches', () => {
  const store = {};
  const reqs = plan(store);
  runNode(WF, 'Collect and filter', fakeN8n({ input: reqs.map(answer), nodes: { 'Plan sources': reqs }, store }));
  const later = NOW + 11 * 60e3;
  const again = runNode(WF, 'Collect and filter', fakeN8n({ input: [], nodes: { 'Plan sources': [] }, store, now: later })).map(i => i.json);
  assert.ok(again.length > 0 && again.every(x => x.v.retry));
});

test('LinkedIn email path works without the Plan node', () => {
  const store = {};
  const email = runNode(WF, 'Email to source', fakeN8n({ input: [{ textPlain: fx('linkedin-email.txt'), date: '2026-12-12T07:00:00Z' }] })).map(i => i.json);
  const out = runNode(WF, 'Collect and filter', fakeN8n({ input: email, store })).map(i => i.json);
  assert.deepEqual(out.map(x => x.v.title).sort(), ['Mobile QA Engineer', 'Release Manager']);
  assert.ok(store.lastFetch['linkedin-email']);
});

test('bad config: one loud Telegram alert per day, no fetching', () => {
  const store = {};
  const env = { ...ENV, AJH_CONFIG: '{"roles":["wizard"]}' };
  const out = runNode(WF, 'Plan sources', fakeN8n({ env, store })).map(i => i.json);
  assert.match(out[0].telegram.text, /Unknown role "wizard"/);
  assert.equal(runNode(WF, 'Plan sources', fakeN8n({ env, store })).length, 0);
});

test('interface language follows config', () => {
  const store = {};
  const env = { ...ENV, AJH_CONFIG: JSON.stringify({ ...JSON.parse(ENV.AJH_CONFIG), language: 'uk' }) };
  const v = { id: 'dou:1', source: 'dou', title: 'QA Engineer', company: 'Acme', url: 'https://a.b/1', remote: true, salary: null, description: '', roleId: 'qa' };
  const ai = { score: 90, verdict: 'apply', work_format: 'remote', location_allowed: 'yes', salary_vs_target: 'unknown', matches: [], gaps: [], description: '', summary: '' };
  const cards = runNode(WF, 'Decide and render', fakeN8n({ input: [{ v, result: ai, provider: 'gemini' }], env, store })).map(i => i.json);
  assert.match(cards[0].telegram.text, /відгукуватися/);
  assert.equal(cards[0].telegram.reply_markup.inline_keyboard[0][0].text, '✅ Відгукнувся');
});

test('buttons workflow: settings from config, parser reads a v2 card', () => {
  const B = 'telegram-buttons.json';
  const settings = runNode(B, 'Settings', fakeN8n({})).map(i => i.json);
  assert.equal(settings[0].candidate.name, 'Alex Example');
  assert.ok(!JSON.stringify(settings).includes('g-test'), 'no keys in Settings output');
  const v = { id: 'dou:310001', source: 'dou', title: 'QA Engineer', company: 'Acme', url: 'https://jobs.dou.ua/x/310001/', remote: true, salary: { text: '$2500' }, description: '', roleId: 'release-manager' };
  const ai = { score: 90, verdict: 'apply', work_format: 'remote', location_allowed: 'yes', salary_vs_target: 'within', matches: [], gaps: [], description: '', summary: '' };
  const card = runNode(WF, 'Decide and render', fakeN8n({ input: [{ v, result: ai, provider: 'gemini' }], store: {} }))[0].json.telegram;
  const text = card.text.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  const line2 = text.split('\n')[1];
  const update = { result: [{ update_id: 7, callback_query: { data: 'a|dou:310001', message: { chat: { id: 1 }, message_id: 5, text,
    entities: [{ type: 'text_link', offset: text.indexOf(line2), length: 'QA Engineer'.length, url: v.url }] } } }] };
  const out = runNode(B, 'Parse presses', fakeN8n({ input: [update], nodes: { Settings: settings } })).map(i => i.json);
  assert.equal(out[0].row['Job title'], 'QA Engineer');
  assert.equal(out[0].row.Company, 'Acme');
  assert.equal(out[0].row.Resume, 'Release Manager');
  assert.equal(out[0].row.Vacancy, v.url);
  assert.match(out[0].row.Notes, /\$2500/);
  assert.match(out[0].new_text, /✅ Applied/);
});

test('nothing passes: Collect returns diagnostics, Build AI request skips it', () => {
  const store = {};
  const out = runNode(WF, 'Collect and filter', fakeN8n({ input: [{ data: '<rss></rss>' }], nodes: { 'Plan sources': [{ adapter: 'dou', meta: {} }] }, store })).map(i => i.json);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].diagnostics.parsed, { dou: 0 });
  const built = runNode(WF, 'Build AI request', fakeN8n({ input: [{ error: {} }], nodes: { 'Collect and filter': out } }));
  assert.equal(built.length, 0);
});

test('every Code node that reads another node names it literally (n8n task runner only sends those)', () => {
  const fs = require('fs');
  for (const f of ['job-hunter.json', 'telegram-buttons.json']) {
    const wf = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../workflows', f), 'utf8'));
    for (const n of wf.nodes.filter(x => x.parameters.jsCode && x.parameters.jsCode.includes('n8n.$('))) {
      for (const [, name] of n.parameters.jsCode.matchAll(/n8n\.\$\((?:'([^']+)'|prevNode)\)/g)) {
        if (name) assert.ok(n.parameters.jsCode.includes(`$("${name}")`) || n.parameters.jsCode.includes(`$('${name}')`), `${f} / ${n.name}: ${name}`);
      }
      if (n.parameters.jsCode.includes('n8n.$(prevNode)')) assert.match(n.parameters.jsCode, /const __nodes = \{ "/, n.name);
    }
  }
});
