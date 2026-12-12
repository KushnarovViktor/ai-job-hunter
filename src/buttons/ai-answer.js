// Node "AI answer text": the letter is kept for the sheet; the CV JSON goes on to the PDF builder.
// Works for Gemini and OpenAI-compatible answers.
const T = $('Settings').first().json.s;
const store = $getWorkflowStaticData('global');
store.ai = store.ai || {};
for (const [k, val] of Object.entries(store.ai)) {
  if (Date.now() - (val.ts || 0) > 60 * 864e5) delete store.ai[k]; // kept 60 days
}
const items = $input.all();
return items.map((it, i) => {
  const v = $('Build AI answer request').itemMatching(i).json;
  let t = '';
  try { t = it.json.candidates[0].content.parts.map(p => p.text || '').join('').trim(); } catch (e) {}
  if (!t) try { t = String(it.json.choices[0].message.content || '').trim(); } catch (e) {}

  if (v.action === 'resume') {
    let ai = null;
    try { ai = JSON.parse(t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')); } catch (e) {}
    return { json: { kind: 'resume', chat_id: v.chat_id, message_id: v.message_id, job_id: v.job_id, title: v.title, company: v.company, cvKey: v.cvKey, roleLabel: v.roleLabel, ai, BASE: v.BASE, EDUCATION: v.EDUCATION, LANGUAGES: v.LANGUAGES } };
  }

  t = t.replace(/\s*[—–]\s*/g, ', ').replace(/\*\*/g, '');
  if (t && v.job_id) {
    const rec = store.ai[v.job_id] || {};
    rec.letter = t;
    rec.ts = Date.now();
    store.ai[v.job_id] = rec;
  }
  const text = t ? T.letterHead + (v.title ? ': ' + v.title : '') + '\n\n' + t : T.letterFail;
  // Escaped for HTML so Telegram keeps underscores in nicknames
  const safe = text.slice(0, 3900).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return { json: { kind: 'letter', chat_id: v.chat_id, message_id: v.message_id, text: safe } };
});
