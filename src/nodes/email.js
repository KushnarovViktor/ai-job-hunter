'use strict';
// Node "Email to source": an IMAP email becomes one source response for Collect.
function run(n8n) {
  return n8n.$input.all().map(i => ({ json: {
    adapter: 'linkedin-email',
    data: i.json.textPlain || i.json.text || '',
    meta: { date: i.json.date || '' }
  } }));
}
module.exports = { run };
