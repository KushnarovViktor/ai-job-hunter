'use strict';
// Test helpers: fixtures, a fake n8n context, and a runner for the generated Code nodes.
const fs = require('fs');
const path = require('path');
const fx = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const NOW = Date.parse('2026-12-12T08:00:00Z');

const CONFIG = {
  language: 'en', market: 'ua', roles: ['qa', 'release-manager'], minLevel: 'middle', workFormat: 'remote', locationCheck: true, minScore: 50, maxAgeDays: 7, maxPerRun: 5,
  salary: { targetUsd: 2400, floorUsd: 2000 }, dreamCompanies: ['Globex'], excludeCompanies: ['Kramerica'],
  companyBoards: [{ ats: 'greenhouse', slug: 'acme', company: 'Acme' }, { ats: 'lever', slug: 'acme', company: 'Acme' }],
  candidate: { name: 'Alex Example', profile: 'Manual QA Engineer, 4 years.', livesIn: 'Ukraine',
    base: { default: { headline: 'QA Engineer', summary: ['a', 'b'], jobs: [], skills: [['Tools', 'Postman']] } } }
};
const ENV = { AJH_CONFIG: JSON.stringify(CONFIG), GEMINI_API_KEY: 'g-test', GROQ_API_KEY: 'q-test', JOOBLE_API_KEY: 'j-test' };

/** Fake n8n globals. nodes: { 'Node name': [json, ...] } outputs of earlier nodes. */
function fakeN8n({ input = [], nodes = {}, env = ENV, store = {}, now = NOW } = {}) {
  const wrap = list => list.map(json => ({ json }));
  return {
    $input: { all: () => wrap(input), first: () => wrap(input)[0] },
    $: name => {
      if (!nodes[name]) throw new Error('Node not executed: ' + name);
      return { all: () => wrap(nodes[name]), first: () => wrap(nodes[name])[0], last: () => wrap(nodes[name]).slice(-1)[0], itemMatching: i => wrap(nodes[name])[i] };
    },
    $env: env, $getWorkflowStaticData: () => store, now
  };
}

/** Runs a generated Code node from workflows/*.json exactly as n8n would (top-level return). */
function runNode(workflow, name, ctx) {
  const wf = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflows', workflow), 'utf8'));
  const node = wf.nodes.find(n => n.name === name);
  if (!node) throw new Error('No node ' + name);
  const f = new Function('$input', '$', '$env', '$getWorkflowStaticData', node.parameters.jsCode.replace('now: Date.now()', 'now: __now'));
  const RealNow = Date.now;
  Date.now = () => ctx.now;
  try { return new Function('__now', 'return ' + f.toString())(ctx.now)(ctx.$input, ctx.$, ctx.$env, ctx.$getWorkflowStaticData); }
  finally { Date.now = RealNow; }
}
module.exports = { fx, NOW, CONFIG, ENV, fakeN8n, runNode };
