# Setup

From zero to the first vacancy card in Telegram. About 40 minutes. Everything here is free.

You need: a Mac or Linux computer that stays on while you want the bot to work (or any server with Docker), a Telegram account and a Google account.

## 1. Install n8n

1. Install Node.js 22 LTS: https://nodejs.org
2. In Terminal:
   ```
   npm install -g n8n
   ```
3. Clone the repo:
   ```
   git clone https://github.com/<your-account>/ai-job-hunter.git
   cd ai-job-hunter
   ```

## 2. Get the keys

| Key | Where | Notes |
|---|---|---|
| `GEMINI_API_KEY` | https://aistudio.google.com/apikey → Create API key | Main AI, free tier 15 requests/min |
| `GROQ_API_KEY` | https://console.groq.com/keys → Create API Key | Backup AI, free tier |
| `TELEGRAM_BOT_TOKEN` | Telegram → @BotFather → `/newbot` | Keep it secret |
| `TELEGRAM_CHAT_ID` | Send any message to @userinfobot | A number like 123456789 |
| `JOOBLE_API_KEY` | https://jooble.org/api/about | Optional |
| `SHEET_ID`, `SHEET_TAB` | Step 5 | Applications log |
| `DRIVE_FOLDER_ID` | Step 6 | Folder for tailored CVs |

After creating the bot, open it in Telegram and press **Start**, otherwise it cannot write to you.

## 3. Keys and settings files

Clone the repo into your home folder and run the setup once:

```
git clone https://github.com/KushnarovViktor/ai-job-hunter.git ~/ai-job-hunter
cd ~/ai-job-hunter && zsh scripts/setup.sh
```

This creates three files in your home folder:

- `~/.n8n-keys`, the only place where keys live. Fill in each value after `=`, without spaces or quotes.
- `~/.ajh/config.json`, your settings (step 10).
- `~/start-n8n.command`, which validates the settings and starts n8n with them and the keys.

## 4. Start n8n

```
~/start-n8n.command
```

Wait for `Editor is now accessible via: http://localhost:5678`, open it and create the owner account. Keep this Terminal window open (you can minimize it). From now on always start n8n with this command: the plain `n8n` command does not see your keys and settings. If the settings have an error, the window shows it and n8n does not start.

Docker instead (any OS, runs 24/7): `cp .env.example .env`, fill it in, `node scripts/config.js dotenv ~/.ajh/config.json`, `docker compose up -d`.

## 5. Google Sheet for the applications log

1. Create a Google Sheet with a tab named `Applications` and this header row (exact names):

   `Vacancy | Company | Job title | Status | Source | Resume | Response date | Notes | Cover letter | CV changes | CV PDF`

2. Put its ID (between `/d/` and `/edit` in the URL) into `SHEET_ID` in `~/.n8n-keys`.
3. Create a Google Cloud project: https://console.cloud.google.com/projectcreate (no billing needed).
4. Enable the Sheets API: https://console.cloud.google.com/apis/library/sheets.googleapis.com
5. Create a service account: https://console.cloud.google.com/iam-admin/serviceaccounts → Create → Keys → Add key → JSON.
6. Share the sheet with the service account email (Editor).
7. In n8n: http://localhost:5678/home/credentials → Create → **Google Service Account API** → paste the email and the private key from the JSON → Save. Name it `Google Service Account account`.

## 6. Google Drive folder for CV PDFs

A service account cannot store files on a personal Drive, so Drive uses OAuth:

1. Enable the Drive API: https://console.cloud.google.com/apis/library/drive.googleapis.com
2. OAuth consent screen: https://console.cloud.google.com/auth/overview → External → add yourself as a test user.
3. Create an OAuth client: https://console.cloud.google.com/auth/clients → Web application → Authorized redirect URI `http://localhost:5678/rest/oauth2-credential/callback`.
4. In n8n: Credentials → Create → **Google Drive OAuth2 API** → paste Client ID and Secret → Sign in with Google → Save.
5. Create a folder on your Drive, copy its ID (after `/folders/` in the URL) into `DRIVE_FOLDER_ID`.

In Testing mode Google asks to sign in again every 7 days: Credentials → Google Drive → Sign in with Google → Save. The bot warns you in Telegram when a PDF could not be saved.

## 7. Telegram

Nothing to set up in n8n: the workflows send messages with `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` from `~/.n8n-keys`. Send any message to your bot once, so it is allowed to write to you.

## 8. LinkedIn job alerts (optional, recommended)

1. On LinkedIn create job alerts (Remote, Ukraine, Daily, Email): https://www.linkedin.com/jobs/
2. Create a Google app password for the mailbox that receives them: https://myaccount.google.com/apppasswords (2-Step Verification must be on).
3. n8n → Credentials → Create → **IMAP** → user: your Gmail, password: the app password, host `imap.gmail.com`, port 993, SSL on → Save. Name it `Gmail IMAP`.

Do not open these alert emails before the bot reads them: it only picks up unread ones.

## 9. Import the workflows

For each file in `workflows/`:

1. n8n → **Create workflow**.
2. Open the JSON file in a text editor, copy everything, click the empty canvas, paste (Cmd+V).
3. Open every node with a red warning (Google Sheets, Google Drive, IMAP) and select the matching credential.
4. Save (Cmd+S).

## 10. Your settings

Edit `~/.ajh/config.json`: language, market, roles, salary, dream companies and your candidate profile with a base CV. Every field is described in [configuration.md](configuration.md). Check it and restart n8n:

```
node ~/ai-job-hunter/scripts/config.js validate
```

## 11. Publish

Press **Publish** on both workflows. Scheduled runs work only for the published version.

Check: http://localhost:5678/workflow → each workflow → **Executions**. Runs should appear every 10 minutes (Job Hunter) and every minute (Telegram buttons) with status Succeeded.

The first cards arrive within 30-60 minutes, fewer on weekends. Press ✍️ on a card: if a letter arrives within a minute, everything works.

## Updating later

`git pull` in the repo, then import the new version of each workflow over the old one: open the workflow, click the canvas, Cmd+A, Delete, paste the new JSON, reselect credentials if asked, Save, Publish. Your settings and keys live outside the workflows and are kept, and so is the bot's memory.
