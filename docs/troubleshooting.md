# Troubleshooting

Start here: http://localhost:5678 → workflow → **Executions**. Open the latest run: green nodes worked, red ones failed, the numbers on the arrows show how many items passed.

| Symptom | Cause | Fix |
|---|---|---|
| `access to env vars denied` in Terminal | n8n was started without the keys | Stop it (Ctrl+C) and start with `~/start-n8n.command` |
| `port 5678 is already in use` | Another n8n is running | `pkill -f n8n`, then start again |
| No runs in Executions | Workflow not published or n8n not running | Press Publish; check the Terminal window |
| Runs succeed, no cards | All vacancies filtered or already sent | Open a long run: compare items into and out of «Собрать карточку»; see below |
| ✍️ / 📄 do not answer | Telegram buttons not published, or keys not loaded | Publish it; check `~/.n8n-keys`; see its Executions |
| Cards say "without AI score" | Gemini and Groq failed for 24 h | Check both keys and limits at aistudio.google.com and console.groq.com |
| Many cards marked "backup AI" | Gemini overloaded (503) | Normal; Groq takes over |
| LinkedIn alerts never arrive | Wrong mailbox, emails already opened, or the IMAP trigger lost the connection | Check the mailbox in the IMAP credential; mark an alert as unread and watch Executions; Unpublish and Publish the workflow |
| `AUTHENTICATIONFAILED` on IMAP | App password revoked (e.g. after a Google password change) | Create a new app password and update the credential |
| PDF not saved, warning in Telegram | Google Drive OAuth login expired (every 7 days in Testing mode) | Credentials → Google Drive → Sign in with Google → Save |
| Sheet row not written | Sheet not shared with the service account, wrong `SHEET_ID` or tab name | Share as Editor; check `SHEET_ID` and `SHEET_TAB` |
| LinkedIn search returns unrelated jobs | LinkedIn pads public results with "similar" jobs | Expected; the bot drops them by title. Rely on alerts for precision |
| Error 429 from LinkedIn or a site | Rate limit | Increase intervals in the schedule or batch settings |

## Seeing why a vacancy was filtered

Open a run, double-click «Собрать карточку», switch the input to **Table** and look at `score`, `work_format` and `ukraine_allowed`. A vacancy is dropped if the format is office or hybrid, `ukraine_allowed` is `no`, or the score is below `MIN_SCORE` (unless it is a dream company).

## Manual runs

Do not test with "Execute workflow": manual runs do not save the bot's memory, so the same vacancies arrive again on the next scheduled run. Execute single nodes (Execute step) to inspect data instead.
