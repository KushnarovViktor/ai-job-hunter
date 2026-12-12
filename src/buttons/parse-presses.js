// Node "Parse presses": button presses under cards. The card layout is language neutral (see src/core/render.js).
const S = $('Settings').first().json;
const T = S.s;
const res = $input.first().json || {};
const updates = res.result || [];
if (!updates.length) return [];

const next_offset = Math.max(...updates.map(u => u.update_id)) + 1;
const nowStr = new Date().toLocaleString('sv-SE', { timeZone: S.timeZone }).slice(0, 16);
const out = [];
const done = new Set(); // one card is handled once even if a button was pressed several times

const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Card text back to HTML so the link and bold survive the edit
function toHtml(text, entities) {
  const opens = {}, closes = {};
  for (const e of (entities || [])) {
    let o = '', c = '';
    if (e.type === 'bold') { o = '<b>'; c = '</b>'; }
    else if (e.type === 'italic') { o = '<i>'; c = '</i>'; }
    else if (e.type === 'text_link') { o = `<a href="${escH(e.url)}">`; c = '</a>'; }
    else continue;
    (opens[e.offset] = opens[e.offset] || []).push({ o, len: e.length });
    (closes[e.offset + e.length] = closes[e.offset + e.length] || []).unshift({ c, len: e.length });
  }
  let html = '';
  for (let i = 0; i <= text.length; i++) {
    if (closes[i]) html += closes[i].sort((a, b) => a.len - b.len).map(x => x.c).join('');
    if (opens[i]) html += opens[i].sort((a, b) => b.len - a.len).map(x => x.o).join('');
    if (i < text.length) html += escH(text[i]);
  }
  return html;
}
const sourceOf = url => {
  const h = (String(url).match(/^https?:\/\/([^/]+)/) || [])[1] || '';
  const map = [['dou.ua', 'DOU'], ['djinni', 'Djinni'], ['linkedin', 'LinkedIn'], ['jooble', 'Jooble'], ['t.me', 'Telegram'],
    ['lever.co', 'Lever'], ['greenhouse', 'Greenhouse'], ['recruitee', 'Recruitee'], ['teamtailor', 'Teamtailor'],
    ['smartrecruiters', 'SmartRecruiters'], ['breezy', 'Breezy'], ['himalayas', 'Himalayas'], ['jobicy', 'Jobicy']];
  const f = map.find(([k]) => h.includes(k));
  return f ? f[1] : h.replace(/^www\./, '');
};

for (const u of updates) {
  const cq = u.callback_query;
  if (!cq || !cq.message) continue;
  const [code, job_id = ''] = String(cq.data || '').split('|');
  const action = { a: 'applied', s: 'skipped', l: 'letter', r: 'resume' }[code] || null;
  if (!action) continue;

  const key = cq.message.chat.id + ':' + cq.message.message_id + ':' + code;
  if (done.has(key)) continue;
  done.add(key);

  const text = cq.message.text || '';
  const ents = cq.message.entities || [];
  if ((action === 'applied' || action === 'skipped') && /\n\n(✅|❌) /.test(text)) continue; // already marked

  const line = e => {
    const l = text.split('\n').find(x => x.startsWith(e));
    return l ? l.slice(e.length).trim() : '';
  };
  const link = ents.find(e => e.type === 'text_link');
  const isNew = !!link && !line('🔗'); // v1 cards had 🔗 🆕 🏢 📌 lines
  const url = isNew ? link.url : line('🔗');
  const title = isNew ? text.slice(link.offset, link.offset + link.length) : line('🆕');
  let company = line('🏢');
  if (isNew) {
    const l2 = text.split('\n')[1] || '';
    const rest = l2.slice(title.length);
    company = rest.startsWith(' · ') ? rest.slice(3).trim() : '';
  }
  // Role: the 🧭 tag on the card (label of a role preset)
  const roleLine = (text.match(/🧭 ([^·\n]+)/) || [])[1] || '';
  const role = S.roles.find(r => r.label === roleLine.trim()) || S.roles[0] || { id: 'default', label: '' };

  // Letter and CV buttons: the card stays, AI prepares an answer
  if (action === 'letter' || action === 'resume') {
    out.push({ json: { action, job_id, next_offset, chat_id: cq.message.chat.id, message_id: cq.message.message_id,
      card: text, url, title, company, roleId: role.id, roleLabel: role.label } });
    continue;
  }
  let salary = '', format = '';
  if (isNew) {
    const ml = text.split('\n').find(x => x.startsWith('💰') || x.startsWith('🌍')) || '';
    const mm = ml.match(/💰 ([^·]+)/);
    salary = mm && !ml.split('🌍')[0].includes('(' + T.estimate + ')') ? mm[1].trim() : '';
    const fm = ml.match(/🌍 (.+)$/);
    format = fm ? fm[1].trim() : '';
  } else {
    salary = line('💰').split(' · ')[0];
    format = line('🌍');
  }
  const mark = action === 'applied' ? `${T.markedApplied} ${nowStr}` : T.markedSkipped;
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: S.timeZone }));
  const dateShort = [d.getDate(), d.getMonth() + 1, d.getFullYear() % 100].map(n => String(n).padStart(2, '0')).join('.');

  out.push({ json: {
    action,
    next_offset,
    chat_id: cq.message.chat.id,
    message_id: cq.message.message_id,
    new_text: toHtml(text, ents) + '\n\n' + mark,
    job_id,
    // One row of the applications sheet
    row: {
      'Vacancy': url,
      'Company': company,
      'Job title': title,
      'Status': 'Waiting',
      'Source': isNew ? sourceOf(url) : line('📌'),
      'Resume': role.label,
      'Response date': dateShort,
      'Notes': [salary, format].filter(Boolean).join(' · ')
    }
  }});
}

// No valid presses: still confirm the updates we received
if (!out.length) return [{ json: { action: 'none', next_offset } }];
return out;
