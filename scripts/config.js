#!/usr/bin/env node
'use strict';
// Config helper. Uses the same resolver as the workflows, so "valid here" means "valid in n8n".
//   node scripts/config.js validate [file]   check a config and print a summary
//   node scripts/config.js env [file]        print it minified (the start script exports it as AJH_CONFIG)
//   node scripts/config.js dotenv [file]     write or replace the AJH_CONFIG line in ./.env (Docker)
//   node scripts/config.js roles             list role presets
const fs = require('fs');
const os = require('os');
const path = require('path');
const { generate } = require('./presets');
const { resolveConfig } = require('../src/core/config');

const [cmd = 'validate', fileArg] = process.argv.slice(2);
const file = fileArg || path.join(os.homedir(), '.ajh', 'config.json');
const presets = generate();

if (cmd === 'roles') {
  for (const r of Object.values(presets.roles)) console.log(r.id.padEnd(18), r.label);
  process.exit(0);
}
let raw;
try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`Cannot read ${file}: ${e.message}`); process.exit(1); }
delete raw.$schema;
const { cfg, roles, market, errors } = resolveConfig(raw, presets, process.env);
if (errors.length) { console.error('Config errors:\n- ' + errors.join('\n- ')); process.exit(1); }
const min = JSON.stringify(raw);
if (cmd === 'env') process.stdout.write(min);
else if (cmd === 'dotenv') {
  const envFile = path.join(process.cwd(), '.env');
  const lines = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8').split('\n').filter(l => !l.startsWith('AJH_CONFIG=')) : [];
  lines.push('AJH_CONFIG=' + min);
  fs.writeFileSync(envFile, lines.filter((l, i, a) => l || i < a.length - 1).join('\n') + '\n');
  console.log('AJH_CONFIG written to .env');
} else {
  console.log(`OK: ${market.label}, language ${cfg.language}, roles: ${raw.roles === undefined || raw.roles === 'all' ? 'all ' + roles.length : roles.map(r => r.id).join(', ')}`);
  console.log(`Remote only: ${cfg.workFormat === 'remote' ? 'yes' : 'no'}, min level ${cfg.minLevel}, min score ${cfg.minScore}, salary floor $${cfg.salary.floorUsd}`);
  if (!cfg.candidate.profile) console.log('Warning: candidate.profile is empty, AI scores will be generic');
  if (cfg.candidate.name === 'Alex Example') console.log('Warning: candidate is still the example (Alex Example): replace it with your own profile and base CV');
  // Keys are loaded by the start script before this check runs, so missing ones can be named here
  for (const k of ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'GEMINI_API_KEY']) if (!process.env[k]) console.log(`Warning: ${k} is not set in ~/.n8n-keys, cards cannot be sent or scored`);
  if (Buffer.byteLength(min) > 100000) console.log('Warning: config is over 100 KB, keep CV texts short');
}
