# Setup

From zero to the first vacancy card in Telegram. About 40 minutes, free.

You need: a Mac or Linux computer that stays on while the bot works (or any server with Docker, Windows included), a Telegram account and a Google account.

**Minimum to see cards:** steps 1 to 4, 9 and 11. Steps 5 to 8 add the applications sheet, CV PDFs on Google Drive and LinkedIn alerts; you can do them later.

## 1. Install Node.js and n8n

1. Install Node.js 22 LTS: https://nodejs.org
2. In Terminal:
   ```
   npm install -g n8n
   ```
   If you see `EACCES: permission denied`, run `sudo npm install -g n8n` and enter your computer password.

## 2. Get the keys

| Key | Where | Needed for |
|---|---|---|
| `GEMINI_API_KEY` | https://aistudio.google.com/apikey → Create API key | AI scoring (required) |
| `GROQ_API_KEY` | https://console.groq.com/keys → Create API Key | Backup AI (recommended) |
| `TELEGRAM_BOT_TOKEN` | Telegram → @BotFather → `/newbot` | Cards (required) |
| `TELEGRAM_CHAT_ID` | Send any message to @userinfobot | Cards (required), a number like 123456789 |
| `JOOBLE_API_KEY` | https://jooble.org/api/about | Jooble source (optional) |
| `SHEET_ID`, `SHEET_TAB` | Step 5 | Applications sheet (optional) |
| `DRIVE_FOLDER_ID` | Step 6 | CV PDFs on Drive (optional) |

Open your new bot in Telegram and press **Start**, otherwise it cannot write to you.

## 3. Download the project and create your files

```
git clone https://github.com/KushnarovViktor/ai-job-hunter.git ~/ai-job-hunter
cd ~/ai-job-hunter && bash scripts/setup.sh
```

No git? Download the ZIP from the repository page (green **Code** button → Download ZIP), unpack it and rename the folder to `ai-job-hunter` in your home folder.

The setup creates three files in your home folder:

- `~/.n8n-keys`: your keys. Open it with `open -e ~/.n8n-keys` (Mac) or any text editor, fill in each value after `=` without spaces or quotes, save.
- `~/.ajh/config.json`: your settings (step 10).
- `~/start-n8n.command`: starts n8n with your keys and settings.

## 4. Start n8n

```
~/start-n8n.command
```

The window first checks your settings and names any missing key. Wait for `Editor is now accessible via: http://localhost:5678`, open it and create the owner account. Keep this window open (you can minimize it).

Always start n8n with this command. After any change to `~/.n8n-keys` or `~/.ajh/config.json`, restart: press Ctrl+C in this window and run the command again.

Docker instead (any OS, runs 24/7): `cp .env.example .env`, fill it in, `node scripts/config.js dotenv ~/.ajh/config.json`, `docker compose up -d`.

## 5. Google Sheet for the applications log (optional)

Without it, ✅ under a card still marks the card, but no row is written.

1. Create a Google Sheet with a tab named `Applications` and this header row (exact names):

   `Vacancy | Company | Job title | Status | Source | Resume | Response date | Notes | Cover letter | CV changes | CV PDF`

2. Put its ID (between `/d/` and `/edit` in the URL) into `SHEET_ID` in `~/.n8n-keys`.
3. Create a Google Cloud project: https://console.cloud.google.com/projectcreate (no billing needed).
4. Enable the Sheets API: https://console.cloud.google.com/apis/library/sheets.googleapis.com
5. Create a service account: https://console.cloud.google.com/iam-admin/serviceaccounts → Create → Keys → Add key → JSON.
6. Share the sheet with the service account email (Editor).
7. In n8n: http://localhost:5678/home/credentials → Create → **Google Service Account API** → paste the email and the private key from the JSON → Save. Name it exactly `Google Service Account account`.
8. Restart n8n (step 4).

## 6. Google Drive folder for CV PDFs (optional)

Without it, 📄 still sends the PDF to Telegram; only the copy on Drive and the link in the sheet are missing.

1. Enable the Drive API: https://console.cloud.google.com/apis/library/drive.googleapis.com
2. OAuth consent screen: https://console.cloud.google.com/auth/overview → External → add yourself as a test user.
3. Create an OAuth client: https://console.cloud.google.com/auth/clients → Web application → Authorized redirect URI `http://localhost:5678/rest/oauth2-credential/callback`.
4. In n8n: http://localhost:5678/home/credentials → Create → **Google Drive OAuth2 API** → paste Client ID and Secret → Sign in with Google → Save.
5. Create a folder on your Drive, copy its ID (after `/folders/` in the URL) into `DRIVE_FOLDER_ID` and restart n8n.

In Testing mode Google asks to sign in again every 7 days: Credentials → Google Drive → Sign in with Google → Save. The bot warns you in Telegram when a PDF could not be saved.

## 7. Telegram

Nothing to set up in n8n: messages go out with `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` from `~/.n8n-keys`.

## 8. LinkedIn job alerts (optional, recommended)

1. On LinkedIn create job alerts (Remote, your country, Daily, Email): https://www.linkedin.com/jobs/
2. Create a Google app password for the mailbox that receives them: https://myaccount.google.com/apppasswords (2-Step Verification must be on).
3. In n8n: http://localhost:5678/home/credentials → Create → **IMAP** → user: your Gmail, password: the app password, host `imap.gmail.com`, port 993, SSL on → Save. Name it `Gmail IMAP`.

Do not open these alert emails before the bot reads them: it only picks up unread ones.

**Skipping this step?** After importing Job Hunter (step 9), delete the node **LinkedIn alert emails**: n8n cannot publish a workflow whose trigger has no credential.

## 9. Import the workflows

Do this twice, once for `job-hunter.json` and once for `telegram-buttons.json`:

1. Open http://localhost:5678/workflow/new.
2. Click the three dots `⋯` at the top right → **Import from File...**.
3. In the file window press Cmd+Shift+G (Mac), paste `~/ai-job-hunter/workflows/job-hunter.json` (or `telegram-buttons.json`), press Enter, then **Open**.
4. Nodes with a warning sign need a credential: **Write to sheet** (step 5), **Save PDF to Drive** (step 6), **LinkedIn alert emails** (step 8). Open each and pick the credential, or delete LinkedIn alert emails if you skipped step 8.
5. Save (Cmd+S). Do not publish yet.

## 10. Your settings: do this before publishing

Out of the box the bot shows **every** IT vacancy for all 29 roles, scored against an example candidate. Before publishing, set your own.

**Easiest: the settings panel.** In a new Terminal window:

```
cd ~/ai-job-hunter && npm run ui
```

The browser opens a page with sections for roles, filters, domains, companies, sources, AI, your profile, base CV and keys. Save, then restart n8n (step 4). The panel works only on your computer and only through the link it prints.

**Or edit the file by hand:**

1. Open the settings: `open -e ~/.ajh/config.json` (Mac) or any text editor.
2. Set `roles` to your roles, for example `["qa", "release-manager"]`. The list: `node ~/ai-job-hunter/scripts/config.js roles`.
3. Replace `candidate` (name, contacts, `profile` with your real facts, `base.default` with your CV). Everything AI writes comes only from here.
4. Optional filters: `workFormat`, `minLevel`, `minScore`, `salary`, `locationCheck`. A strict ready example: `config/examples/qa-remote-ukraine.json`. All fields: [configuration.md](configuration.md).
5. Check and restart n8n:
   ```
   node ~/ai-job-hunter/scripts/config.js validate
   ```
   The check warns if the example candidate is still there.

## 11. Test, then publish

1. Open Job Hunter and press **Execute workflow** at the bottom. In 2 or 3 minutes up to 3 cards arrive in Telegram. Numbers on the arrows show how many vacancies passed each step.
2. Press ✍️ under a card, open the buttons workflow and press **Execute workflow**: a cover letter arrives as a reply.
3. Press **Publish** on both workflows. Only published workflows run on schedule: Job Hunter every 10 minutes, buttons every minute.

Manual runs do not remember sent vacancies, so a second manual run sends the same cards again. Published runs never repeat a vacancy.

Check later: http://localhost:5678/home/workflows → workflow → **Executions**. Every morning at 10:07 the bot sends a short report: how many vacancies were found, sent and why the rest were dropped.

## Updating later

1. In the project folder: `cd ~/ai-job-hunter && git pull` (or download the ZIP again).
2. Open each workflow, click the canvas, Cmd+A, Delete.
3. Three dots `⋯` → **Import from File...** → the new file from `~/ai-job-hunter/workflows/`.
4. Reselect credentials if asked, Save, Publish.

Settings, keys and the bot's memory of sent vacancies are kept.
