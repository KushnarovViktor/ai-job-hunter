// Node "Build AI answer request": cover letter or CV tailoring. Candidate data comes from "Settings".
// No keys in item data: the AI HTTP nodes read them from env.
const v = $('Only AI requests').item.json;
const S = $('Settings').first().json;
const C = S.candidate;
const BASE = C.base;
const EDUCATION = C.education;
const LANGUAGES = C.languages;
const PROFILE = C.profile + (C.ndaRule ? '\nNDA rule: ' + C.ndaRule : '');
// CV version for this role: base[roleId], then base.default, then the first one given
const cvKey = BASE[v.roleId] ? v.roleId : BASE.default ? 'default' : Object.keys(BASE)[0];
const role = S.roles.find(r => r.id === v.roleId) || { label: v.roleLabel || 'the role', skills: '' };
const html = typeof $json.data === 'string' ? $json.data : '';
const clean = s => String(s || '')
  .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
let ld = '';
for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
  try {
    const jp = [].concat(JSON.parse(m[1].trim())).flatMap(x => x['@graph'] || [x]).find(x => /JobPosting/.test(String(x['@type'])));
    if (jp) { ld = 'Company: ' + ((jp.hiringOrganization && jp.hiringOrganization.name) || '') + '\nDescription: ' + clean(jp.description); break; }
  } catch (e) {}
}
const vacancy = (ld || clean(html)).slice(0, 8000);

const track = `This vacancy is a ${role.label} role${role.skills ? ' (typical skills: ' + role.skills + ')' : ''}: lead with the experience from the profile that proves these skills.`;

const listBase = (t) => {
  const b = BASE[t];
  if (!b) return '(no base CV given: build headline and summary from the profile only)';
  return `Base CV:\nHeadline: ${b.headline}\nSummary:\n${b.summary.map((p, i) => `S${i}: ${p}`).join('\n')}\n` +
    b.jobs.map((j, ji) => `Job ${ji}: ${j.title} at ${j.company}\n` + j.bullets.map((x, bi) => `  ${ji}.${bi}: ${x}`).join('\n')).join('\n') +
    `\nSkill groups: ${b.skills.map(s => s[0]).join(' | ')}`;
};

const letterTask = `Write a cover letter in English for this vacancy. It must match the CV he sends, so use only these facts and numbers: ${C.letterFacts}.
Structure, plain text, 110-150 words:
"Hello," on its own line.
Paragraph 1, 1-2 sentences: the role name, one specific thing about the company or product taken from the vacancy, and why the profile fits. Do not start with "I want to apply" or "I am writing".
Paragraph 2, 2-3 sentences: the 2-3 facts above that best match the vacancy requirements, with numbers, plus the tools the vacancy asks for that the candidate really has.
Paragraph 3, one sentence: ${C.availability}, happy to talk.
Then "Best regards," and "${C.name}" on separate lines${C.telegram ? ', then "Telegram: @' + C.telegram + '"' : ''}.
Rules: first person, confident and specific; numbers from the current job must not be presented as career totals; one idea per sentence, short sentences; no generic phrases like "strong background", "passionate" or "I am confident"; no placeholders or square brackets; no em or en dashes; no markdown. Never claim experience the candidate does not have. Respect the NDA rule if there is one. ${track}`;

const resumeTask = `Tailor the candidate's CV to this vacancy so it ranks high in ATS and AI screening and reads well for a recruiter. Answer with JSON only.

${listBase(cvKey)}

Return this JSON:
{
 "headline": "one line, max 70 characters, mirrors the vacancy job title wording where it is truthful; only roles from this list: ${C.headlineRoles}; no seniority words",
 "summary": ["paragraph 1, 45-75 words", "paragraph 2, 25-55 words"],
 "order": {"0": [bullet numbers of job 0 in the best order for this vacancy], "1": [...]},
 "skills_order": [skill group names in the best order],
 "match": {"score": 0-100, "matched": ["up to 6 vacancy requirements he covers"], "gaps": ["up to 4 vacancy requirements he does not cover"], "advice": "1-2 sentences in ${S.aiLanguage}: what to stress in the interview"}
}
Rules:
- Rewrite only headline and summary. Use the vacancy's own key terms in the summary where the profile supports them, naturally, with no keyword stuffing and no copying of the vacancy text.
- Keep the strongest numbers from the profile in the summary.
- Every claim must come from the profile. Never add tools, domains, seniority or experience he does not have. If the vacancy needs something he lacks, put it in gaps, not in the CV.
- In "order", list every bullet number of that job exactly once, most relevant first. You may drop at most 2 least relevant bullets of job 0. Jobs 2 and 3 can be left out of "order".
- "matched" lists only requirements the profile clearly proves. Anything the profile does not prove always goes to "gaps", never to "matched", headline or summary.
- "matched" and "gaps" in English, short. Respect the NDA rule if there is one. No em or en dashes.
${track}`;

const prompt = `${PROFILE}

Vacancy card:
${v.card}

Vacancy page (may be partial or empty):
${vacancy || '(page not available, use the card only)'}

Task:
${v.action === 'letter' ? letterTask : resumeTask}`;

const generationConfig = v.action === 'letter' ? { temperature: 0.4 } : { temperature: 0.3, responseMimeType: 'application/json' };
return { json: { ...v, cvKey, BASE, EDUCATION, LANGUAGES, body: { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig } } };
