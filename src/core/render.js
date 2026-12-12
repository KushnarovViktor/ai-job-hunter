'use strict';
// Telegram card. Layout is language neutral for the buttons workflow: line 2 is the title link,
// role marker starts with 🧭, money/format line starts with 💰 or 🌍.
const { esc, short } = require('./text');

function sourceLabel(v, adapters, t) {
  if (v.source === 'ats') return t('companySite');
  const a = adapters[v.source];
  return a ? a.label : v.source;
}

function renderCard({ v, ai, role, dream, format, provider, cfg, market, t, adapters }) {
  const lines = [];
  const src = ' · 🔎 ' + esc(sourceLabel(v, adapters, t));
  const company = v.company || (ai && ai.company) || '';
  if (ai) {
    const icon = ai.score >= 75 ? '🟢' : ai.score >= 50 ? '🟡' : '🔴';
    lines.push(`${dream ? '⭐ ' : ''}${icon} <b>${ai.score}</b> · ${esc(t(ai.verdict))}${dream ? ` · <b>${esc(t('dream'))}</b>` : ''}${provider && provider !== cfg.ai.providers[0] ? ' · ' + esc(t('backupAi')) : ''}${src}`);
  } else {
    lines.push(`${dream ? '⭐ ' : ''}⚪ ${esc(t('noScore'))}${dream ? ` · <b>${esc(t('dream'))}</b>` : ''}${src}`);
  }
  lines.push(`<a href="${esc(v.url)}"><b>${esc(v.title)}</b></a>${company ? ' · ' + esc(company) : ''}`);

  const stated = (v.salary && v.salary.text) || (ai && ai.salary) || '';
  const vs = ai && { above: t('above'), within: t('within'), below: t('below') }[ai.salary_vs_target];
  const money = stated ? stated + (vs ? ' · ' + vs : '') : vs ? `≈ ${vs} (${t('estimate')})` : '';
  const fmt = format || (v.remote === true ? 'remote' : '');
  const fmtText = { remote: '🌍 ' + t('remote'), hybrid: '🌍 ' + t('hybrid'), office: '🏢 ' + t('office') }[fmt] || '';
  const ml = [money ? '💰 ' + esc(money) : '', esc(fmtText)].filter(Boolean).join(' · ');
  if (ml) lines.push(ml);

  const eng = ai && ai.english_required && !/not required/i.test(ai.english_required) ? 'English ' + ai.english_required : '';
  const tags = [ai && ai.experience_required, eng, ai && ai.domain, ai && ai.reservation === 'yes' && market.id === 'ua' ? '🛡 ' + t('reservation') : '']
    .filter(Boolean).map(esc);
  tags.unshift('🧭 ' + esc(role.label));
  if (tags.length) lines.push('📋 ' + tags.join(' · '));
  if (ai) {
    if (ai.description) lines.push('📝 ' + esc(short(ai.description, 160)));
    if (ai.sanctioned_market) lines.push('⛔ ' + esc(t('sanctioned')));
    if (ai.matches.length) lines.push('✔️ ' + esc(ai.matches.map(x => short(x, 50)).join(', ')));
    if (ai.gaps.length) lines.push('⚠️ ' + esc(ai.gaps.map(x => short(x, 50)).join(', ')));
    if (ai.summary) lines.push('💬 ' + esc(short(ai.summary, 140)));
  } else {
    lines.push('📊 ' + esc(t('aiFailed')));
  }
  return {
    text: lines.join('\n').slice(0, 4000),
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [
      [{ text: t('btnApplied'), callback_data: 'a|' + v.id }, { text: t('btnSkip'), callback_data: 's|' + v.id }],
      [{ text: t('btnLetter'), callback_data: 'l|' + v.id }, { text: t('btnCv'), callback_data: 'r|' + v.id }]
    ] }
  };
}
module.exports = { renderCard, sourceLabel };
