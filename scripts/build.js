'use strict';
// Builds both n8n workflows from src/ and presets/. Output: workflows/*.json
//   node scripts/build.js          build
//   node scripts/build.js --check  fail if the committed workflows differ from a fresh build (used in CI)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { bundle } = require('./bundle');
const { generate } = require('./presets');

const root = path.join(__dirname, '..');
const src = f => path.join(root, 'src', f);
const id = name => crypto.createHash('md5').update(name).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*/, '$1-$2-$3-$4-$5');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const code = (name, pos, entry, call, refs = []) => ({
  id: id(name), name, type: 'n8n-nodes-base.code', typeVersion: 2, position: pos,
  parameters: { jsCode: bundle(src(entry), call, path.join(root, 'src'), refs) }
});
const http = (name, pos, p, opts = {}) => ({
  id: id(name), name, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: pos, onError: 'continueRegularOutput',
  parameters: { ...p, options: { timeout: 20000, ...opts } }
});
const textResponse = { response: { response: { responseFormat: 'text' } } };
const schedule = (name, pos, rule) => ({ id: id(name), name, type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: pos, parameters: { rule } });
const ifNode = (name, pos, expr) => ({
  id: id(name), name, type: 'n8n-nodes-base.if', typeVersion: 2, position: pos,
  parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 1 },
    conditions: [{ id: id(name + 'c'), leftValue: expr, rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} }
});
const aiCall = (name, pos) => http(name, pos, {
  method: 'POST', url: '={{ $json.ai.url }}', sendHeaders: true,
  headerParameters: { parameters: [
    { name: 'x-goog-api-key', value: "={{ $json.ai.provider === 'gemini' ? $env.GEMINI_API_KEY : '' }}" },
    { name: 'Authorization', value: "={{ 'Bearer ' + ($json.ai.provider === 'groq' ? $env.GROQ_API_KEY : $json.ai.provider === 'openai' ? $env.OPENAI_API_KEY : '') }}" }
  ] },
  sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.ai.body) }}'
}, { timeout: 60000, batching: { batch: { batchSize: 1, batchInterval: 6000 } } });
const sendTelegram = (name, pos) => http(name, pos, {
  method: 'POST', url: '=https://api.telegram.org/bot{{ $env.TELEGRAM_BOT_TOKEN }}/sendMessage',
  sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify(Object.assign({ chat_id: $env.TELEGRAM_CHAT_ID }, $json.telegram)) }}'
}, { batching: { batch: { batchSize: 1, batchInterval: 1100 } } });

function link(conns, from, to, out = 0) {
  conns[from] = conns[from] || { main: [] };
  while (conns[from].main.length <= out) conns[from].main.push([]);
  conns[from].main[out].push({ node: to, type: 'main', index: 0 });
}

function jobHunter() {
  const nodes = [
    schedule('Every 10 minutes', [0, 0], { interval: [{ field: 'minutes', minutesInterval: 10 }] }),
    code('Plan sources', [220, 0], 'nodes/plan.js', 'run(n8n)'),
    ifNode('Config OK?', [440, 0], '={{ !$json.telegram }}'),
    http('Fetch sources', [660, 0], {
      method: '={{ $json.method }}',
      url: "={{ $json.url.replace('{JOOBLE_API_KEY}', $env.JOOBLE_API_KEY || '') }}",
      sendHeaders: true,
      headerParameters: { parameters: [{ name: 'User-Agent', value: UA }, { name: 'Accept', value: 'application/json, application/rss+xml, text/html;q=0.9, */*;q=0.8' }, { name: 'Accept-Language', value: 'uk-UA,uk;q=0.9,en;q=0.8' }] },
      sendBody: '={{ !!$json.body }}', specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.body || {}) }}'
    }, { ...textResponse, batching: { batch: { batchSize: 1, batchInterval: 1500 } } }),
    { id: id('LinkedIn alert emails'), name: 'LinkedIn alert emails', type: 'n8n-nodes-base.emailReadImap', typeVersion: 2, position: [440, 220],
      parameters: { options: { customEmailConfig: '["UNSEEN", ["OR", ["FROM", "jobalerts-noreply@linkedin.com"], ["FROM", "jobs-noreply@linkedin.com"]]]', forceReconnect: 30 } },
      credentials: { imap: { name: 'Gmail IMAP' } } },
    code('Email to source', [660, 220], 'nodes/email.js', 'run(n8n)'),
    code('Collect and filter', [880, 0], 'nodes/collect.js', 'run(n8n)', ['Plan sources']),
    http('Fetch vacancy page', [1100, 0], {
      url: "={{ $json.v ? $json.v.url : 'https://invalid.localhost/' }}", sendHeaders: true, headerParameters: { parameters: [{ name: 'User-Agent', value: UA }] }
    }, { ...textResponse, batching: { batch: { batchSize: 1, batchInterval: 1500 } } }),
    code('Build AI request', [1320, 0], 'nodes/ai.js', 'build(n8n)', ['Collect and filter']),
    aiCall('AI call', [1540, 0]),
    code('Read AI answer', [1760, 0], 'nodes/ai-read.js', "run(n8n, 'Build AI request')", ['Build AI request']),
    ifNode('Try next AI?', [1980, 0], '={{ $json.hasNext }}'),
    code('Next AI provider', [2200, 160], 'nodes/ai.js', 'next(n8n)'),
    aiCall('AI call (next provider)', [2420, 160]),
    code('Read next AI answer', [2640, 160], 'nodes/ai-read.js', "run(n8n, 'Next AI provider')", ['Next AI provider']),
    code('Decide and render', [2860, 0], 'nodes/decide.js', 'run(n8n)'),
    sendTelegram('Send to Telegram', [3080, 0]),
    schedule('Daily at 10:07', [2640, -220], { interval: [{ field: 'cronExpression', expression: '7 10 * * *' }] }),
    code('Health report', [2860, -220], 'nodes/health.js', 'run(n8n)')
  ];
  const c = {};
  link(c, 'Every 10 minutes', 'Plan sources');
  link(c, 'Plan sources', 'Config OK?');
  link(c, 'Config OK?', 'Fetch sources', 0);
  link(c, 'Config OK?', 'Send to Telegram', 1);
  link(c, 'Fetch sources', 'Collect and filter');
  link(c, 'LinkedIn alert emails', 'Email to source');
  link(c, 'Email to source', 'Collect and filter');
  link(c, 'Collect and filter', 'Fetch vacancy page');
  link(c, 'Fetch vacancy page', 'Build AI request');
  link(c, 'Build AI request', 'AI call');
  link(c, 'AI call', 'Read AI answer');
  link(c, 'Read AI answer', 'Try next AI?');
  link(c, 'Try next AI?', 'Next AI provider', 0);
  link(c, 'Try next AI?', 'Decide and render', 1);
  link(c, 'Next AI provider', 'AI call (next provider)');
  link(c, 'AI call (next provider)', 'Read next AI answer');
  link(c, 'Read next AI answer', 'Decide and render');
  link(c, 'Decide and render', 'Send to Telegram');
  link(c, 'Daily at 10:07', 'Health report');
  link(c, 'Health report', 'Send to Telegram');
  return { name: 'AI Job Hunter v2', nodes, connections: c, pinData: {}, settings: { executionOrder: 'v1', saveManualExecutions: true }, meta: { templateCredsSetupCompleted: false } };
}

function main() {
  generate();
  const out = { 'job-hunter.json': jobHunter(), 'telegram-buttons.json': require('./build-buttons').buttons({ code, http, schedule, ifNode, id, link, sendTelegram, root }) };
  const check = process.argv.includes('--check');
  let dirty = false;
  for (const [f, wf] of Object.entries(out)) {
    const file = path.join(root, 'workflows', f);
    const text = JSON.stringify(wf, null, 2) + '\n';
    if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('Out of date: workflows/' + f); dirty = true; } }
    else { fs.writeFileSync(file, text); console.log(`workflows/${f}: ${wf.nodes.length} nodes, ${Math.round(text.length / 1024)} KB`); }
  }
  if (dirty) { console.error('Run: node scripts/build.js'); process.exit(1); }
}
if (require.main === module) main();
module.exports = { jobHunter };
