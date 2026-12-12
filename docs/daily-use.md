# Daily use

## Starting the bot

After a reboot or after closing Terminal:

```
~/start-n8n.command
```

Keep the window open. Nothing else is needed: the workflows are published and run on schedule.

## Reading a card

The bot speaks the language set in `language` (English, Ukrainian or Russian); cover letters and CVs are in English. A card looks like this:

```
⭐ 🟢 82 · apply · dream company · 🔎 Djinni
Manual QA Engineer · Example Company
💰 $2500 · within target · 🌍 Remote
📋 3+ years · English B2 · 🧭 PM · Fintech · 🛡 reservation
📝 What the job is about, one sentence
✔️ The strongest matches
⚠️ The biggest gaps
💬 Should you apply and why
```

- 🟢 75+, 🟡 50-74, 🔴 below 50 (only dream companies arrive with red).
- "backup AI" means Groq scored it because Gemini was busy.
- The title is a link to the vacancy.

## Buttons

| Button | What happens |
|---|---|
| ✍️ Letter | A cover letter for this vacancy arrives as a reply, about 110-150 words |
| 📄 CV | A PDF tailored to the vacancy arrives with the match %, matched requirements, gaps and an interview tip; a copy goes to your Drive folder |
| ✅ Applied | The card is marked and a row is added to your sheet with the letter and CV notes |
| ❌ Skip | The card is marked as skipped |

Press ✍️ and 📄 before ✅, so the letter and CV link end up in the sheet row. Pressing ✅ twice does not create a second row.

## The sheet

One row per application: vacancy link, company, title, Status (`Waiting`; change it yourself to Invite or Reject), source, which CV was used, date, salary and format, the cover letter, CV notes and the PDF link. Use it to answer recruiter questions and to track your response rate.

## Why there are no cards

Usually nothing is broken:

- The bot remembers every vacancy it processed for 30 days; clearing the Telegram chat does not reset this.
- Weekends and evenings bring few new vacancies.
- Most vacancies do not pass the filters (office, hybrid, abroad, low score).

To check, open Job Hunter → Executions, find a run that took more than a few seconds and look at the item counts between nodes. See [troubleshooting.md](troubleshooting.md).

## Daily report

Once a day at 10:07 the bot sends:

- **📊 Yesterday:** found, new, scored and sent, plus why the rest was dropped (other roles, level, office, low score...). If "sent" is zero for days, this tells you which filter to loosen.
- **🔕 Silence in sources**, only when needed: a source returned nothing longer than its limit. Usually a changed site or LinkedIn emails that were opened before the bot read them.
