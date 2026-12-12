# AI Job Hunter

[![tests](https://github.com/KushnarovViktor/ai-job-hunter/actions/workflows/tests.yml/badge.svg)](https://github.com/KushnarovViktor/ai-job-hunter/actions/workflows/tests.yml) ![n8n](https://img.shields.io/badge/n8n-2.x-EA4B71) ![License: MIT](https://img.shields.io/badge/license-MIT-blue) ![version](https://img.shields.io/badge/version-2.0%20beta-orange)

[English](README.md) · **Українська**

Безкоштовний помічник для пошуку роботи на **будь-яку IT-роль** на [n8n](https://n8n.io), який працює на вашому комп'ютері. Бот збирає свіжі вакансії, AI оцінює кожну за **вашим** профілем, і в Telegram приходять лише ті, на які варто витратити час. З картки одним натисканням можна отримати супровідний лист і резюме PDF під вакансію, а кожен відгук записується в Google Таблицю.

## Що нового у 2.0

- **Працює одразу:** за замовчуванням показує всі IT-вакансії, які знайде; фільтри вмикаєте самі, лише потрібні.
- **29 готових ролей:** QA, QA Automation, Release, Project і Product Manager, бізнес- і дата-аналітики, Data і ML інженери, Front-end, Python, Java, .NET, Node.js, PHP, Go, Full-stack, iOS, Android, Flutter / React Native, DevOps, Security, дизайн, підтримка, технічний письменник, Scrum Master, рекрутер, маркетинг, продажі. Або своя роль у п'ять рядків.
- **Ринки як пресети:** Україна (стабільно), Європа віддалено і глобальна віддалена робота (preview).
- **Один файл налаштувань** `~/.ajh/config.json` замість правок у вузлах. Оновлення workflow не чіпає налаштування. Перевірка при старті та автопідказки в редакторі.
- **Мова інтерфейсу:** українська, англійська або російська, одним полем.
- **Джерела як адаптери:** DOU, Djinni, Jooble, LinkedIn, Telegram-канали, 9 систем найму компаній, Himalayas, Jobicy, будь-який RSS. Нове джерело додається одним файлом.
- **Ключі не потрапляють у дані виконань:** їх читають лише HTTP-вузли зі змінних середовища.
- **Щоденний звіт:** скільки знайдено, оцінено, надіслано і чому решту відсіяно, плюс попередження про тишу в джерелах.
- **Збірка з вихідного коду і тести в CI.**

Версія 1 лежить у [legacy/v1](legacy/v1). Перехід: [docs/migration-v1.md](docs/migration-v1.md).

## Швидкий старт

1. Встановіть Node.js 22 і n8n: `npm install -g n8n`.
2. Склонуйте репозиторій у `~/ai-job-hunter` і запустіть `zsh scripts/setup.sh`.
3. Заповніть ключі в `~/.n8n-keys` і налаштування в `~/.ajh/config.json`. Перевірка: `npm run config -- ~/.ajh/config.json`.
4. Запустіть n8n через `~/start-n8n.command`, відкрийте http://localhost:5678 і імпортуйте обидва файли з `workflows/`.
5. Підключіть облікові дані Google та IMAP, натисніть **Publish** в обох workflow.

Повна інструкція (англійською): [docs/setup.md](docs/setup.md). Усі налаштування: [docs/configuration.md](docs/configuration.md).

## Принципи

- **Лише правда.** Листи й резюме тільки з фактів вашого профілю.
- **Лише публічні дані.** Без обходу захисту сайтів і без входу в акаунти за вас.
- **Відгукуєтеся ви.** Бот знаходить, оцінює і готує; рішення за вами.
- **Безкоштовно.** n8n на вашому комп'ютері, безкоштовні рівні Gemini і Groq.

## Ліцензія

MIT, див. [LICENSE](LICENSE).
