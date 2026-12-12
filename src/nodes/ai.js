'use strict';
// Nodes around the AI calls.
//   "Build AI request"  : page text + prompt + first provider
//   "Next AI provider"  : request for the next provider in the chain
const { boot } = require('./runtime');
const { buildPrompt, pageText } = require('../ai/prompt');
const providers = require('../ai/providers');

function build(n8n) {
  const ctx = boot(n8n);
  const chain = providers.chain(ctx.cfg);
  const src = n8n.$('Collect and filter').all();
  return n8n.$input.all().map((it, i) => {
    const v = src[i] && src[i].json.v;
    if (!v) return null;                                  // diagnostics item from Collect: nothing to score
    const role = ctx.roles.find(r => r.id === v.roleId) || ctx.roles[0];
    const page = typeof it.json.data === 'string' ? pageText(it.json.data) : '';
    const prompt = buildPrompt({ v, role, roles: ctx.roles, cfg: ctx.cfg, market: ctx.market, lang: ctx.aiLanguage, page });
    const first = chain.length ? providers.request(chain[0], prompt, ctx.cfg) : null;
    return { json: { v, prompt, chain, step: 0, ai: first || { provider: 'none', url: 'https://invalid.localhost/', body: {} } } };
  }).filter(Boolean);
}

function next(n8n) {
  const ctx = boot(n8n);
  return n8n.$input.all().map(it => {
    const j = it.json;
    const step = j.step + 1;
    return { json: { ...j, step, ai: providers.request(j.chain[step], j.prompt, ctx.cfg) } };
  });
}
module.exports = { build, next };
