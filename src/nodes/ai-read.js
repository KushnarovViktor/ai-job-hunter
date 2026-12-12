'use strict';
// Nodes "Read AI answer" and "Read next AI answer": parse the answer of the HTTP node before them.
// No config needed here, so this bundle stays small.
const { PROMPT_VERSION } = require('../ai/prompt');
const providers = require('../ai/providers');

/** prevNode: the node that produced the request (its items pair 1:1 with the HTTP answers). */
function run(n8n, prevNode) {
  const reqs = n8n.$(prevNode).all();
  return n8n.$input.all().map((it, i) => {
    const req = reqs[i].json;
    const result = providers.parseResult(providers.textOf(it.json || {}));
    const hasNext = !result && req.step + 1 < req.chain.length;
    return { json: { ...req, result, provider: result ? req.ai.provider : null, promptVersion: PROMPT_VERSION, hasNext } };
  });
}

module.exports = { run };
