// Node "Applied rows": only applied vacancies go to the sheet, one row each, flattened so cells stay one line high
const store = $getWorkflowStaticData('global');
const ai = store.ai || {};
store.applied = store.applied || {};
for (const [k, t] of Object.entries(store.applied)) if (Date.now() - t > 60 * 864e5) delete store.applied[k];
const flat = (s) => String(s || '').replace(/\s*\n+\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
return $input.all()
  .filter(i => i.json.action === 'applied')
  .filter(i => { const id = i.json.job_id; if (!id) return true; if (store.applied[id]) return false; store.applied[id] = Date.now(); return true; })
  .map(i => {
    const rec = ai[i.json.job_id] || {};
    const row = { ...i.json.row };
    if (rec.cvLabel) row['Resume'] = rec.cvLabel;
    return { json: { ...row, 'Cover letter': flat(rec.letter), 'CV changes': flat(rec.resume), 'CV PDF': rec.pdf || '' } };
  });
