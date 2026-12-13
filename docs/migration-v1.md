# Moving from v1 to v2

v1 keeps working; nothing forces the move. v2 changes where settings live, so plan about 20 minutes.

1. **Copy your settings into `~/.ajh/config.json`.**
   - v1 «Настройки» (`CANDIDATE`) → `candidate` (same field names). `base.qa` becomes `base.default`; `base.pm` becomes `base["release-manager"]` or `base["project-manager"]`.
   - v1 «Подготовить запрос AI» `TARGET` and `PROFILE` → `salary.targetUsd` and `candidate.profile`.
   - v1 «Собрать карточку» `DREAM` → `dreamCompanies`.
   - v1 «Компании ATS» list → `companyBoards` (fields `ats`, `slug`, `company` are the same).
   - Roles: QA plus the PM track = `["qa", "release-manager", "project-manager"]`.
   - v1 filters are not defaults in v2. To keep v1 behaviour set `"minLevel": "middle"`, `"workFormat": "remote"`, `"locationCheck": true`, `"minScore": 50`, `"maxAgeDays": 4`, `"salary": { "floorUsd": 2000 }`, or start from `config/examples/qa-remote-ukraine.json`.
2. **Validate:** `node scripts/config.js validate ~/.ajh/config.json`.
3. **Replace the start script:** run `bash scripts/setup.sh` again (keeps your keys and config).
4. **Import v2 as new workflows** and unpublish the v1 ones. Do not run both: they would send the same vacancies twice.
5. **Sheet:** v2 writes the column `Notes` instead of `Примечания` and `CV changes` instead of `Правки резюме`. Rename the two columns in your sheet.
6. The Telegram credential is no longer used and can be deleted.

v2 starts with an empty memory, so the first runs may resend vacancies you saw in the last days.
