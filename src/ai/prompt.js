'use strict';
// Scoring prompt. Bump PROMPT_VERSION on any change: it is stored with each result for comparisons.
const PROMPT_VERSION = 'score-2.1';
// Shared list: the settings UI offers the same names, so domain filters match AI answers
const DOMAINS = ['Fintech', 'Banking', 'Crypto', 'iGaming', 'Gaming', 'eCommerce', 'Marketplace', 'Retail', 'EdTech', 'HealthTech', 'SaaS', 'AI/ML', 'Cybersecurity', 'Telecom', 'Media', 'AdTech', 'MarTech', 'Travel', 'Logistics', 'Automotive', 'GovTech', 'HRTech', 'PropTech', 'Outsourcing'];

function pageText(html) {
  const clean = s => String(s || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  const s = String(html || '');
  // Most boards embed the vacancy as JSON-LD JobPosting: the most reliable part of the page
  for (const m of s.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const jp = [].concat(JSON.parse(m[1].trim())).flatMap(x => x['@graph'] || [x]).find(x => /JobPosting/.test(String(x['@type'])));
      if (jp) return [
        'Company: ' + ((jp.hiringOrganization && jp.hiringOrganization.name) || ''),
        'Location type: ' + (jp.jobLocationType || ''),
        'Applicant location: ' + JSON.stringify(jp.applicantLocationRequirements || ''),
        'Employment: ' + (jp.employmentType || ''),
        'Salary: ' + JSON.stringify(jp.baseSalary || ''),
        'Description: ' + clean(jp.description)
      ].join('\n').slice(0, 6000) + '\n\nPage text: ' + clean(s).slice(0, 4000);
    } catch (e) { /* not JSON, ignore */ }
  }
  return clean(s).slice(0, 10000);
}

function buildPrompt({ v, role, roles, cfg, market, lang, page }) {
  const target = cfg.salary.targetUsd ? `$${cfg.salary.targetUsd} per month` : 'not stated';
  const where = cfg.candidate.livesIn || market.label;
  return `You are a strict career assistant. Evaluate how well ONE vacancy fits the candidate. Analyze only the main vacancy on the page and ignore "similar jobs", menus and ads.

Candidate profile (ground truth, assume nothing beyond it):
${cfg.candidate.profile || '(no profile given: judge by role, level and location only)'}
Target roles: ${roles.length > 8 ? 'any IT role' : roles.map(r => r.label).join(', ')}. This vacancy matched the role "${role.label}" (typical skills: ${role.skills}).
Minimum level: ${cfg.minLevel}. Work formats wanted: ${(cfg.workFormats || ['remote', 'hybrid', 'office']).join(', ')}. Target salary: ${target}.
If the profile is empty, score how clear, fresh and legitimate the vacancy is, not personal fit.
The candidate lives in ${where} and can work only from there.

Vacancy title: ${v.title}
Company (from source): ${v.company || 'unknown'}
Location (from source): ${v.location || 'unknown'}
URL: ${v.url}
Snippet: ${v.description.slice(0, 600)}
Vacancy page text (may be empty or partial):
${page || '(page not available, use the title and snippet only)'}

Return JSON only:
{
 "score": integer 0-100, realistic chance and fit for this candidate,
 "verdict": "apply" | "maybe" | "skip",
 "company": string or "",
 "domain": the product domain, one of: ${DOMAINS.join(", ")}; or another short English name if none fits; "" if unclear,
 "work_format": "remote" | "hybrid" | "office" | "unknown",
 "location_allowed": "yes" | "no" | "unknown" (can a person living in ${where} take this job without relocation, foreign residency or a foreign work permit?),
 "salary": salary as written or "",
 "salary_vs_target": "above" | "within" | "below" | "unknown" (no stated salary: estimate from level, company and the ${market.label} market, or "unknown"),
 "salary_basis": "stated" | "estimated",
 "experience_required": like "3+ years" or "",
 "english_required": like "B2" or "not required" or "",
 "reservation": "yes" | "no" | "unknown" (does the company offer military service reservation; "unknown" outside Ukraine),
 "sanctioned_market": true | false (works for or with Russia or Belarus),
 "description": ONE sentence in ${lang}, max 20 words: product and main tasks,
 "matches": up to 2 strings in ${lang}, max 5 words each,
 "gaps": up to 2 strings in ${lang}, max 5 words each,
 "summary": one sentence in ${lang}, max 15 words: apply or not and why
}`;
}

module.exports = { buildPrompt, pageText, PROMPT_VERSION, DOMAINS };
