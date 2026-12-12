'use strict';
// Settings panel server: token protection, validation before saving, keys never echoed back.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajh-ui-'));
process.env.AJH_CONFIG_FILE = path.join(dir, 'config.json');
process.env.AJH_KEYS_FILE = path.join(dir, 'keys');
process.env.AJH_UI_TOKEN = 'tok';
fs.writeFileSync(process.env.AJH_KEYS_FILE, '# comment\nGEMINI_API_KEY=AIzaSECRET9876\n');
const { server } = require('../../scripts/ui.js');

test('settings server', async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (p, data, token = 'tok') => fetch(base + p, { method: data ? 'POST' : 'GET', headers: { 'x-ajh-token': token, 'content-type': 'application/json' }, body: data && JSON.stringify(data) });
  try {
    assert.equal((await fetch(base + '/')).status, 200, 'page is public');
    assert.equal((await call('/api/state', null, 'wrong')).status, 403, 'API needs the token');
    const st = await (await call('/api/state')).json();
    assert.equal(st.keys.GEMINI_API_KEY.hint, '…9876');
    assert.ok(!JSON.stringify(st).includes('SECRET'), 'secret keys never leave the server');
    assert.equal(st.configExists, false);

    const bad = await call('/api/config', { config: { roles: ['wizard'] } });
    assert.equal(bad.status, 400);
    assert.ok(!fs.existsSync(process.env.AJH_CONFIG_FILE), 'invalid config is not written');

    const ok = await call('/api/config', { config: { language: 'uk', roles: ['qa'], workFormats: ['remote', 'hybrid'], domains: ['Fintech'] } });
    assert.equal(ok.status, 200);
    const saved = JSON.parse(fs.readFileSync(process.env.AJH_CONFIG_FILE, 'utf8'));
    assert.deepEqual(saved.workFormats, ['remote', 'hybrid']);
    assert.equal((fs.statSync(process.env.AJH_CONFIG_FILE).mode & 0o777).toString(8), '600');

    await call('/api/keys', { values: { TELEGRAM_CHAT_ID: '42', GROQ_API_KEY: '', EVIL: 'x' } });
    const keys = fs.readFileSync(process.env.AJH_KEYS_FILE, 'utf8');
    assert.match(keys, /^# comment$/m, 'comments kept');
    assert.match(keys, /^TELEGRAM_CHAT_ID=42$/m);
    assert.match(keys, /^GEMINI_API_KEY=AIzaSECRET9876$/m, 'empty field does not erase a saved key');
    assert.ok(!keys.includes('EVIL'), 'unknown names ignored');
  } finally { server.close(); }
});
