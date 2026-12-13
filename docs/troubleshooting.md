# Troubleshooting

Start here: http://localhost:5678 → workflow → **Executions**. Open the latest run: green nodes worked, red ones failed, the numbers on the arrows show how many items passed.

| Symptom | Cause | Fix |
|---|---|---|
| `access to env vars denied` in Terminal | n8n was started without the keys | Stop it (Ctrl+C) and start with `~/start-n8n.command` |
| `EACCES: permission denied` on `npm install -g n8n` | No rights to install globally | `sudo npm install -g n8n` |
| Publish refused, "issues" on LinkedIn alert emails | IMAP credential missing | Create the `Gmail IMAP` credential (setup step 8) or delete the node |
| Cards never arrive, runs are green | `TELEGRAM_CHAT_ID` missing or you never pressed Start in your bot | The start window names missing keys; open the bot and press Start |
| Dozens of unrelated cards | Default settings show every role | Set `roles` and filters in `~/.ajh/config.json` (setup step 10) |
| `port 5678 is already in use` | Another n8n is running | `pkill -f n8n`, then start again |
| No runs in Executions | Workflow not published or n8n not running | Press Publish; check the Terminal window |
| Runs succeed, no cards | All vacancies filtered or already sent | Read the daily digest: it lists why vacancies were dropped; see below |
| `⚠️ AI Job Hunter config: ...` in Telegram | Invalid settings | Fix `~/.ajh/config.json`, run `node scripts/config.js validate`, restart n8n |
| Start window says "Fix ~/.ajh/config.json" | Invalid settings | The line above it names the problem |
| ✍️ / 📄 do not answer | Telegram buttons not published, or keys not loaded | Publish it; check `~/.n8n-keys`; see its Executions |
| Cards say "no AI score" | Gemini and Groq failed for 24 h | Check both keys and limits at aistudio.google.com and console.groq.com |
| Many cards marked "backup AI" | Gemini overloaded (503) | Normal; Groq takes over |
| LinkedIn alerts never arrive | Wrong mailbox, emails already opened, or the IMAP trigger lost the connection | Check the mailbox in the IMAP credential; mark an alert as unread and watch Executions; Unpublish and Publish the workflow |
| `AUTHENTICATIONFAILED` on IMAP | App password revoked (e.g. after a Google password change) | Create a new app password and update the credential |
| PDF not saved, warning in Telegram | Google Drive OAuth login expired (every 7 days in Testing mode) | Credentials → Google Drive → Sign in with Google → Save |
| Sheet row not written | Sheet not shared with the service account, wrong `SHEET_ID` or tab name | Share as Editor; check `SHEET_ID` and `SHEET_TAB` |
| LinkedIn search returns unrelated jobs | LinkedIn pads public results with "similar" jobs | Expected; the bot drops them by title. Rely on alerts for precision |
| Error 429 from LinkedIn or a site | Rate limit | Increase intervals in the schedule or batch settings |

## Seeing why a vacancy was filtered

The daily digest gives counts per reason. For a single vacancy: open a run, double-click «Decide and render», switch the input to **Table** and look at `result.score`, `result.work_format` and `result.location_allowed`. Rule filters before AI (role, level, age, salary, office, already seen) are counted in «Collect and filter».

## Manual runs

Do not test with "Execute workflow": manual runs do not save the bot's memory, so the same vacancies arrive again on the next scheduled run. Execute single nodes (Execute step) to inspect data instead.
