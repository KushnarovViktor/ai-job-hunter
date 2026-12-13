'use strict';
// Interface strings for Telegram. Add a language by adding one object with the same keys.
const S = {
  en: {
    apply: 'apply', maybe: 'maybe', skip: 'skip', dream: 'dream company', backupAi: 'backup AI', noScore: 'no AI score',
    remote: 'Remote', hybrid: 'Hybrid', office: 'office', above: 'above target', within: 'within target', below: 'below target',
    estimate: 'AI estimate', reservation: 'reservation', sanctioned: 'Looks linked to a sanctioned market',
    aiFailed: 'Both AI providers failed for 24 h. Check the vacancy yourself.',
    btnApplied: '✅ Applied', btnSkip: '❌ Skip', btnLetter: '✍️ Letter', btnCv: '📄 CV',
    silenceTitle: 'Silence in sources', silenceLine: '{src}: {h} h without vacancies', details: 'Details',
    digestTitle: 'Yesterday', digestLine: 'found {found} · new {fresh} · scored {scored} · sent {sent}',
    digestDrops: 'dropped: {list}',
    companySite: 'company site', reasons: { format: 'other format', domain: 'domain', queue: 'queue full', company: 'excluded company', role: 'other roles', level: 'level', title: 'title words', age: 'too old', salary: 'salary', office: 'office/hybrid', seen: 'already seen', location: 'location', score: 'low score' },
    letterHead: '✍️ Cover letter', letterFail: '⚠️ AI did not answer (limit or error). Press the button again in a minute.',
    cvHead: '📄 CV for the vacancy', cvBase: '⚠️ AI did not answer, sending the base version. Press «📄 CV» again in a minute for a tailored one.',
    match: 'Match', matched: 'Matched', gaps: 'Missing', advice: 'Tip', check: 'Check', driveFail: '⚠️ PDF was not saved to Google Drive. Probably the Google login expired: n8n → Credentials → Google Drive → Sign in with Google → Save.',
    markedApplied: '✅ Applied', markedSkipped: '❌ Skipped'
  },
  uk: {
    apply: 'відгукуватися', maybe: 'подумати', skip: 'пропустити', dream: 'компанія мрії', backupAi: 'запасний AI', noScore: 'без оцінки AI',
    remote: 'Remote', hybrid: 'Гібрид', office: 'офіс', above: 'вище цілі', within: 'в межах цілі', below: 'нижче цілі',
    estimate: 'оцінка AI', reservation: 'бронювання', sanctioned: 'Схоже на зв’язок з ринком країни-агресора',
    aiFailed: 'Обидва AI не відповідали добу. Перевір вакансію сам.',
    btnApplied: '✅ Відгукнувся', btnSkip: '❌ Не підходить', btnLetter: '✍️ Лист', btnCv: '📄 Резюме',
    silenceTitle: 'Тиша в джерелах', silenceLine: '{src}: {h} год без вакансій', details: 'Деталі',
    digestTitle: 'Вчора', digestLine: 'знайдено {found} · нових {fresh} · оцінено {scored} · надіслано {sent}',
    digestDrops: 'відсіяно: {list}',
    companySite: 'сайт компанії', reasons: { format: 'інший формат', domain: 'домен', queue: 'черга переповнена', company: 'виключена компанія', role: 'інші ролі', level: 'рівень', title: 'слова в назві', age: 'застарілі', salary: 'зарплата', office: 'офіс/гібрид', seen: 'вже бачені', location: 'локація', score: 'низька оцінка' },
    letterHead: '✍️ Супровідний лист', letterFail: '⚠️ AI не відповів (ліміт або збій). Натисни кнопку ще раз за хвилину.',
    cvHead: '📄 Резюме під вакансію', cvBase: '⚠️ AI не відповів, надсилаю базову версію. Натисни «📄 Резюме» ще раз за хвилину.',
    match: 'Збіг', matched: 'Збіглося', gaps: 'Бракує', advice: 'Порада', check: 'Перевірка', driveFail: '⚠️ PDF не збережено на Google Drive. Ймовірно, злетів вхід Google: n8n → Credentials → Google Drive → Sign in with Google → Save.',
    markedApplied: '✅ Відгукнувся', markedSkipped: '❌ Не підходить'
  },
  ru: {
    apply: 'откликаться', maybe: 'подумать', skip: 'пропустить', dream: 'компания мечты', backupAi: 'запасной AI', noScore: 'без оценки AI',
    remote: 'Remote', hybrid: 'Гибрид', office: 'офис', above: 'выше цели', within: 'в рамках цели', below: 'ниже цели',
    estimate: 'оценка AI', reservation: 'бронь', sanctioned: 'Похоже на связь с рынком страны-агрессора',
    aiFailed: 'Оба AI не отвечали сутки. Проверь вакансию сам.',
    btnApplied: '✅ Откликнулся', btnSkip: '❌ Не подходит', btnLetter: '✍️ Письмо', btnCv: '📄 Резюме',
    silenceTitle: 'Тишина в источниках', silenceLine: '{src}: {h} ч без вакансий', details: 'Подробности',
    digestTitle: 'Вчера', digestLine: 'найдено {found} · новых {fresh} · оценено {scored} · отправлено {sent}',
    digestDrops: 'отсеяно: {list}',
    companySite: 'сайт компании', reasons: { format: 'другой формат', domain: 'домен', queue: 'очередь переполнена', company: 'исключённая компания', role: 'другие роли', level: 'уровень', title: 'слова в названии', age: 'старые', salary: 'зарплата', office: 'офис/гибрид', seen: 'уже видел', location: 'локация', score: 'низкая оценка' },
    letterHead: '✍️ Сопроводительное письмо', letterFail: '⚠️ AI не ответил (лимит или сбой). Нажми кнопку ещё раз через минуту.',
    cvHead: '📄 Резюме под вакансию', cvBase: '⚠️ AI не ответил, отправляю базовую версию. Нажми «📄 Резюме» ещё раз через минуту.',
    match: 'Совпадение', matched: 'Совпало', gaps: 'Не хватает', advice: 'Совет', check: 'Проверка', driveFail: '⚠️ PDF не сохранился на Google Drive. Скорее всего, слетел вход Google: n8n → Credentials → Google Drive → Sign in with Google → Save.',
    markedApplied: '✅ Откликнулся', markedSkipped: '❌ Не подходит'
  }
};
const AI_LANG = { en: 'English', uk: 'Ukrainian', ru: 'Russian' };

function i18n(lang) {
  const d = S[lang] || S.en;
  const t = (key, vars = {}) => String(key.split('.').reduce((o, k) => (o || {})[k], d) ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return { t, dict: d, aiLanguage: AI_LANG[lang] || 'English' };
}
module.exports = { i18n, LANGS: Object.keys(S) };
