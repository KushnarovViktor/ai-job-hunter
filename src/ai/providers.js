'use strict';
// Provider chain. Requests carry no keys: the HTTP node adds them from env, so keys never land in execution data.
const MODELS = { gemini: 'gemini-flash-lite-latest', groq: 'openai/gpt-oss-120b', openai: 'gpt-4o-mini' };

function request(provider, prompt, cfg) {
  const model = (cfg.ai.models || {})[provider] || MODELS[provider];
  if (provider === 'gemini') return {
    provider, model,
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    body: { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }
  };
  const base = provider === 'groq' ? 'https://api.groq.com/openai/v1' : cfg.secrets.openaiBase.replace(/\/$/, '');
  return {
    provider, model, url: `${base}/chat/completions`,
    body: { model, messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' }, temperature: 0.2 }
  };
}

/** Providers that have a key, in configured order. */
const chain = cfg => cfg.ai.providers.filter(p => cfg.secrets[p]);

/** Text out of a Gemini or OpenAI-compatible response, or '' */
function textOf(r) {
  try { if (r.candidates) return r.candidates[0].content.parts.map(p => p.text || '').join('').trim(); } catch (e) { /* fallthrough */ }
  try { if (r.choices) return String(r.choices[0].message.content || '').trim(); } catch (e) { /* fallthrough */ }
  return '';
}

const ENUMS = {
  verdict: ['apply', 'maybe', 'skip'], work_format: ['remote', 'hybrid', 'office', 'unknown'],
  location_allowed: ['yes', 'no', 'unknown'], salary_vs_target: ['above', 'within', 'below', 'unknown'], reservation: ['yes', 'no', 'unknown']
};
/** Parse and sanitize the model's JSON so downstream code can trust every field. */
function parseResult(text) {
  let o;
  try { o = JSON.parse(String(text).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')); } catch (e) { return null; }
  if (!o || typeof o !== 'object') return null;
  const s = Math.round(Number(o.score));
  if (!Number.isFinite(s)) return null;
  const out = { ...o, score: Math.max(0, Math.min(100, s)) };
  for (const [k, vals] of Object.entries(ENUMS)) out[k] = vals.includes(o[k]) ? o[k] : vals[vals.length - 1];
  if (!ENUMS.verdict.includes(o.verdict)) out.verdict = out.score >= 75 ? 'apply' : out.score >= 50 ? 'maybe' : 'skip';
  out.matches = [].concat(o.matches || []).filter(x => typeof x === 'string').slice(0, 2);
  out.gaps = [].concat(o.gaps || []).filter(x => typeof x === 'string').slice(0, 2);
  out.sanctioned_market = o.sanctioned_market === true || o.russia_related === true;
  // Long dashes are not used in output: ranges become "a-b", other dashes become commas
  const fix = s => s.replace(/(\d[\d,.]*[kK]?)\s*[—–]\s*(?=[$€£]?\d)/g, '$1-').replace(/\s*[—–]\s*/g, ', ');
  for (const k of ['company', 'domain', 'salary', 'experience_required', 'english_required', 'description', 'summary']) out[k] = typeof o[k] === 'string' ? fix(o[k]) : '';
  return out;
}

module.exports = { request, chain, textOf, parseResult, MODELS };
