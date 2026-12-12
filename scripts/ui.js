#!/usr/bin/env node
'use strict';
// Settings panel: a local web page to edit ~/.ajh/config.json and ~/.n8n-keys.
//   npm run ui            opens http://127.0.0.1:5679 in the browser
// Listens on 127.0.0.1 only. Every API call needs the one-time token from the start link,
// so other web pages open in the same browser cannot read or change your settings.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { generate } = require('./presets');
const { resolveConfig, DEFAULTS } = require('../src/core/config');
const { DOMAINS } = require('../src/ai/prompt');
const { ADAPTERS } = require('../src/sources');
const ats = require('../src/sources/ats');

const ROOT = path.join(__dirname, '..');
const HOME = os.homedir();
const CONFIG_FILE = process.env.AJH_CONFIG_FILE || path.join(HOME, '.ajh', 'config.json');
const KEYS_FILE = process.env.AJH_KEYS_FILE || path.join(HOME, '.n8n-keys');
const PORT = Number(process.env.AJH_UI_PORT || 5679);
const TOKEN = process.env.AJH_UI_TOKEN || crypto.randomBytes(16).toString('hex');
const KEYS = ['GEMINI_API_KEY', 'GROQ_API_KEY', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'JOOBLE_API_KEY',
  'OPENAI_API_KEY', 'OPENAI_BASE_URL', 'SHEET_ID', 'SHEET_TAB', 'DRIVE_FOLDER_ID'];
const PUBLIC_KEYS = ['TELEGRAM_CHAT_ID', 'OPENAI_BASE_URL', 'SHEET_ID', 'SHEET_TAB', 'DRIVE_FOLDER_ID']; // not secret: shown in full

const presets = generate();

function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return JSON.parse(fs.readFileSync(path.join(ROOT, 'config/config.example.json'), 'utf8'));
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}
function writePrivate(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text, { mode: 0o600 });
  fs.renameSync(tmp, file);                                     // atomic: a crash never leaves half a file
  fs.chmodSync(file, 0o600);
}
function readKeys() {
  const out = {};
  if (!fs.existsSync(KEYS_FILE)) return out;
  for (const line of fs.readFileSync(KEYS_FILE, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
function writeKeys(changes) {
  const lines = fs.existsSync(KEYS_FILE) ? fs.readFileSync(KEYS_FILE, 'utf8').split('\n') : fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8').split('\n');
  for (const [k, v] of Object.entries(changes)) {
    if (!KEYS.includes(k) || typeof v !== 'string') continue;
    const clean = v.trim().replace(/[\r\n]/g, '');
    const i = lines.findIndex(l => new RegExp(`^\\s*${k}\\s*=`).test(l));
    if (i >= 0) lines[i] = `${k}=${clean}`; else lines.push(`${k}=${clean}`);
  }
  writePrivate(KEYS_FILE, lines.join('\n').replace(/\n*$/, '\n'));
}
function keyStatus() {
  const k = readKeys();
  return Object.fromEntries(KEYS.map(n => [n, { set: !!k[n], value: PUBLIC_KEYS.includes(n) ? (k[n] || '') : '', hint: k[n] && !PUBLIC_KEYS.includes(n) ? '…' + k[n].slice(-4) : '' }]));
}
function warnings(cfg, keys) {
  const w = [];
  if (cfg.candidate.name === 'Alex Example') w.push('exampleCandidate');
  if (!cfg.candidate.profile) w.push('emptyProfile');
  for (const k of ['GEMINI_API_KEY', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID']) if (!keys[k]) w.push('missing:' + k);
  return w;
}

async function testKey(what, values) {
  const k = { ...readKeys(), ...Object.fromEntries(Object.entries(values || {}).filter(([, v]) => v)) };
  const ok = (r, label) => (r.ok ? { ok: true, message: label } : r.text().then(t => ({ ok: false, message: `HTTP ${r.status}: ${t.slice(0, 200)}` })));
  try {
    if (what === 'gemini') {
      if (!k.GEMINI_API_KEY) return { ok: false, message: 'GEMINI_API_KEY is empty' };
      return await ok(await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': k.GEMINI_API_KEY } }), 'Gemini key works');
    }
    if (what === 'groq') {
      if (!k.GROQ_API_KEY) return { ok: false, message: 'GROQ_API_KEY is empty' };
      return await ok(await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + k.GROQ_API_KEY } }), 'Groq key works');
    }
    if (what === 'telegram') {
      if (!k.TELEGRAM_BOT_TOKEN || !k.TELEGRAM_CHAT_ID) return { ok: false, message: 'TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are both needed' };
      const r = await fetch(`https://api.telegram.org/bot${k.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: k.TELEGRAM_CHAT_ID, text: '✅ AI Job Hunter: test message from the settings panel' })
      });
      const j = await r.json().catch(() => ({}));
      return j.ok ? { ok: true, message: 'Test message sent, check Telegram' } : { ok: false, message: j.description || `HTTP ${r.status}` };
    }
    return { ok: false, message: 'Unknown test' };
  } catch (e) { return { ok: false, message: 'Network error: ' + e.message }; }
}

function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', c => { s += c; if (s.length > 2e6) { reject(new Error('Too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); } });
  });
}
function send(res, code, data, type = 'application/json') {
  res.writeHead(code, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
  res.end(type === 'application/json' ? JSON.stringify(data) : data);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      return send(res, 200, fs.readFileSync(path.join(ROOT, 'ui/index.html'), 'utf8'), 'text/html');
    }
    if (!url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Not found' });
    // Token check, plus Host check against DNS rebinding
    if (req.headers['x-ajh-token'] !== TOKEN || !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || '')) return send(res, 403, { error: 'Forbidden' });

    if (req.method === 'GET' && url.pathname === '/api/state') {
      const raw = readConfig();
      const r = resolveConfig(raw, presets, readKeys());
      return send(res, 200, {
        config: raw, defaults: DEFAULTS, presets, domains: DOMAINS, ats: ats.ATS,
        adapters: ADAPTERS.map(a => ({ id: a.id, label: a.label, everyMinutes: Number.isFinite(a.everyMinutes) ? a.everyMinutes : null, silenceHours: a.silenceHours, needsSecret: a.needsSecret || null })),
        keys: keyStatus(), warnings: warnings(r.cfg, readKeys()), errors: r.errors,
        paths: { config: CONFIG_FILE.replace(HOME, '~'), keys: KEYS_FILE.replace(HOME, '~') }, configExists: fs.existsSync(CONFIG_FILE)
      });
    }
    if (req.method === 'POST' && url.pathname === '/api/check') {
      const { config } = await body(req);
      const r = resolveConfig(config || {}, presets, readKeys());
      return send(res, 200, { errors: r.errors, warnings: warnings(r.cfg, readKeys()), roles: r.roles.length });
    }
    if (req.method === 'POST' && url.pathname === '/api/config') {
      const { config } = await body(req);
      const r = resolveConfig(config || {}, presets, readKeys());
      if (r.errors.length) return send(res, 400, { errors: r.errors });
      const out = { $schema: path.join(ROOT, 'config/config.schema.json'), ...config };
      writePrivate(CONFIG_FILE, JSON.stringify(out, null, 2) + '\n');
      return send(res, 200, { ok: true, warnings: warnings(r.cfg, readKeys()) });
    }
    if (req.method === 'POST' && url.pathname === '/api/keys') {
      const { values } = await body(req);
      writeKeys(Object.fromEntries(Object.entries(values || {}).filter(([, v]) => typeof v === 'string' && v.trim())));
      return send(res, 200, { ok: true, keys: keyStatus() });
    }
    if (req.method === 'POST' && url.pathname === '/api/test') {
      const { what, values } = await body(req);
      return send(res, 200, await testKey(what, values));
    }
    return send(res, 404, { error: 'Not found' });
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
});

if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => {
    const link = `http://127.0.0.1:${PORT}/?t=${TOKEN}`;
    console.log(`AI Job Hunter settings: ${link}`);
    console.log(`Config: ${CONFIG_FILE}\nKeys:   ${KEYS_FILE}\nKeep this window open while you edit. Ctrl+C to stop.`);
    if (!process.env.AJH_UI_NO_OPEN) {
      const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
      const args = process.platform === 'win32' ? ['/c', 'start', '', link] : [link];
      execFile(opener, args, () => {});
    }
  });
}
module.exports = { server, TOKEN };
