'use strict';
// Resolves the user config (from env AJH_CONFIG) against presets, validates it and fills defaults.
// Output is a plain object every other module can rely on without null checks.

const DEFAULTS = {
  language: 'en',
  market: 'ua',
  roles: ['qa'],
  minLevel: 'middle',          // junior | middle | senior: drops titles below this level
  workFormat: 'remote',        // remote | any
  maxAgeDays: 7,
  maxPerRun: 10,
  minScore: 50,
  salary: { targetUsd: 0, floorUsd: 0 },
  dreamCompanies: [],
  excludeCompanies: [],
  excludeTitleWords: [],
  sources: {},                 // per adapter overrides: { dou: { enabled: false } }
  extraFeeds: [],              // [{ name, url, roleId? }] any RSS/Atom feed
  telegramChannels: [],        // public channel usernames, override market list when not empty
  companyBoards: [],           // [{ name, ats: greenhouse|lever|ashby|workable, slug }]
  ai: { providers: ['gemini', 'groq'], models: {} },
  candidate: { name: '', profile: '', ndaWords: [] }
};

function deepMerge(a, b) {
  if (Array.isArray(b) || typeof b !== 'object' || b === null) return b === undefined ? a : b;
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b)) out[k] = deepMerge(out[k], v);
  return out;
}

const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function resolveConfig(raw, presets, env = {}) {
  const errors = [];
  let user = raw;
  if (typeof raw === 'string') {
    try { user = raw.trim() ? JSON.parse(raw) : {}; } catch (e) { errors.push('AJH_CONFIG is not valid JSON: ' + e.message); user = {}; }
  }
  const cfg = deepMerge(DEFAULTS, user || {});
  const market = presets.markets[cfg.market];
  if (!market) errors.push(`Unknown market "${cfg.market}". Known: ${Object.keys(presets.markets).join(', ')}`);
  const roles = [];
  for (const id of [].concat(cfg.roles)) {
    if (typeof id === 'object' && id) { // custom role inline
      if (!id.id || !id.include) errors.push('Custom role needs id and include'); else roles.push(id);
      continue;
    }
    const r = presets.roles[id];
    if (!r) errors.push(`Unknown role "${id}". Known: ${Object.keys(presets.roles).join(', ')}`); else roles.push(r);
  }
  if (!roles.length) errors.push('No valid roles configured');
  if (!['junior', 'middle', 'senior', 'any'].includes(cfg.minLevel)) errors.push('minLevel must be junior, middle, senior or any');
  if (!['remote', 'any'].includes(cfg.workFormat)) errors.push('workFormat must be remote or any');
  cfg.excludeTitleRe = cfg.excludeTitleWords.length ? new RegExp(cfg.excludeTitleWords.map(escRe).join('|'), 'i') : null;
  cfg.excludeCompanyRe = cfg.excludeCompanies.length ? new RegExp(`^(${cfg.excludeCompanies.map(escRe).join('|')})$`, 'i') : null;
  cfg.dreamRe = cfg.dreamCompanies.length ? new RegExp(`\\b(${cfg.dreamCompanies.map(escRe).join('|')})\\b`, 'i') : null;
  const mk = market || presets.markets.ua;
  const marketOut = { ...mk, officeTitleRe: mk.officeTitle ? new RegExp(mk.officeTitle, 'iu') : null, locationAllowRe: mk.locationAllow ? new RegExp(mk.locationAllow, 'i') : null };
  const compiled = roles.map(r => ({ ...r, includeRe: new RegExp(r.include, 'i'), excludeRe: r.exclude ? new RegExp(r.exclude, 'i') : null }));
  cfg.secrets = {
    gemini: env.GEMINI_API_KEY || '', groq: env.GROQ_API_KEY || '', openai: env.OPENAI_API_KEY || '',
    openaiBase: env.OPENAI_BASE_URL || 'https://api.openai.com/v1', jooble: env.JOOBLE_API_KEY || ''
  };
  return { cfg, roles: compiled, market: marketOut, errors };
}

module.exports = { resolveConfig, DEFAULTS, deepMerge };
