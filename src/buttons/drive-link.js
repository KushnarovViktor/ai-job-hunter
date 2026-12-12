// Node "Remember PDF link": keeps the Google Drive link for the sheet; warns in Telegram when Drive failed.
const store = $getWorkflowStaticData('global');
store.ai = store.ai || {};
const warn = [];
$input.all().forEach((it, i) => {
  const src = $('Build CV PDF').itemMatching(i).json;
  const id = it.json && it.json.id;
  if (id && src.job_id) {
    const rec = store.ai[src.job_id] || {};
    rec.pdf = it.json.webViewLink || `https://drive.google.com/file/d/${id}/view`;
    rec.ts = Date.now();
    store.ai[src.job_id] = rec;
  } else if (!id) {
    warn.push({ json: {
      chat_id: src.chat_id,
      message_id: src.message_id,
      text: $('Settings').first().json.s.driveFail,
    } });
  }
});
return warn;
