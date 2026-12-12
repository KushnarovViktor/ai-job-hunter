// Node "Build CV PDF": base CV for the role + checked AI edits, rendered as a PDF without external services.
const SET = $('Settings').first().json;
const C = SET.candidate;
const T = SET.s;
const CONTACTS = { email: C.email, linkedin: C.linkedin, telegram: C.telegram ? 'https://t.me/' + C.telegram : '', phone: C.phone };
const store = $getWorkflowStaticData('global');
store.ai = store.ai || {};

// Words that must never leave (NDA) and seniority the AI must not add
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NDA_RE = (C.ndaWords || []).length ? new RegExp('\\b(' + C.ndaWords.map(escRe).join('|') + ')', 'i') : /$^/;
const LEVEL_RE = /\b(senior|lead|head|principal|junior|middle|staff)\b/gi;
const noDash = (s) => String(s || '').replace(/\s*[—–]\s*/g, ', ').replace(/\*\*/g, '').trim();
// Google Drive file name: company, date, CV version
const driveName = (company, track) => {
  const d = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
  const c = String(company || 'Company').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Company';
  return c + ' ' + d + ' ' + track + ' CV.pdf';
};
const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;

// ---------- PDF ----------
function makePdf(cv) {
  const W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const clean = (s) => String(s || '')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-').replace(/•/g, '\x95').replace(/ /g, ' ')
    .replace(/[^\x20-\x7E\xB7\x95]/g, '');
  const cw = (ch, bold) => { const c = ch.charCodeAt(0); if (c === 0xB7) return 278; if (c === 0x95) return 350; const t = bold ? W_BOLD : W_REG; return t[c - 32] || 556; };
  const tw = (s, size, bold) => { let w = 0; for (const ch of s) w += cw(ch, bold); return w * size / 1000; };
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/\x95/g, '\\225').replace(/\xB7/g, '\\267');

  const PW = 595.28, PH = 841.89, M = 48, CW = PW - 2 * M;
  const pages = []; let ops = []; let annots = []; let y = PH - M;
  const newPage = () => { if (ops.length) pages.push({ ops, annots }); ops = []; annots = []; y = PH - M; };
  const need = (h) => { if (y - h < M) newPage(); };
  const text = (x, yy, s, size, bold, color) => {
    const col = color || '0 0 0';
    ops.push(`BT ${col} rg /${bold ? 'F2' : 'F1'} ${size} Tf ${x.toFixed(2)} ${yy.toFixed(2)} Td (${esc(s)}) Tj ET`);
  };
  // runs: [{t, bold, url}] wrapped into width
  const para = (runs, size, opts = {}) => {
    const lead = opts.lead || size * 1.32; const x0 = M + (opts.indent || 0); const maxW = CW - (opts.indent || 0);
    const words = [];
    for (const r of runs) { const parts = clean(r.t).split(/(\s+)/).filter(p => p.length); for (const p of parts) words.push({ t: p, bold: !!r.bold, url: r.url, sp: /^\s+$/.test(p) }); }
    const lines = []; let line = []; let lw = 0;
    for (const w of words) {
      const ww = tw(w.sp ? ' ' : w.t, size, w.bold);
      if (!w.sp && lw + ww > maxW && line.length) { while (line.length && line[line.length - 1].sp) line.pop(); lines.push(line); line = []; lw = 0; }
      if (w.sp && !line.length) continue;
      line.push(w); lw += ww;
    }
    if (line.length) lines.push(line);
    lines.forEach((ln, i) => {
      need(lead); y -= lead;
      if (i === 0 && opts.bullet) text(x0 - 11, y, '\x95', size, false);
      let x = x0; let seg = null;
      const flush = () => { if (!seg) return; text(seg.x, y, seg.s, size, seg.bold, seg.url ? '0.05 0.27 0.63' : null); if (seg.url) { const w2 = tw(seg.s, size, seg.bold); annots.push([seg.x, y - 2, seg.x + w2, y + size, seg.url]); ops.push(`0.05 0.27 0.63 RG 0.5 w ${seg.x.toFixed(2)} ${(y - 1.5).toFixed(2)} m ${(seg.x + w2).toFixed(2)} ${(y - 1.5).toFixed(2)} l S`); } seg = null; };
      for (const w of ln) {
        const s = w.sp ? ' ' : w.t;
        if (seg && seg.bold === w.bold && seg.url === w.url) seg.s += s; else { flush(); seg = { x, s, bold: w.bold, url: w.url }; }
        x += tw(s, size, w.bold);
      }
      flush();
    });
  };
  const gap = (h) => { y -= h; };
  const section = (title) => {
    need(40); gap(10); y -= 13; text(M, y, title.toUpperCase(), 11.5, true, '0.10 0.10 0.10');
    y -= 5; ops.push(`0.6 0.6 0.6 RG 0.7 w ${M} ${y.toFixed(2)} m ${(PW - M).toFixed(2)} ${y.toFixed(2)} l S`); gap(2);
  };

  // Header
  y -= 20; text(M, y, clean(cv.name), 20, true);
  gap(4); para([{ t: cv.headline, bold: true }], 11.5);
  gap(1); para([
    { t: CONTACTS.email, url: 'mailto:' + CONTACTS.email }, { t: ' · ' },
    { t: 'LinkedIn', url: CONTACTS.linkedin }, { t: ' · ' },
    ...(CONTACTS.telegram ? [{ t: 'Telegram', url: CONTACTS.telegram }, { t: ' · ' }] : []), { t: [CONTACTS.phone, C.location].filter(Boolean).join(' · ') },
  ], 10);

  section('Summary');
  cv.summary.forEach((p, i) => { if (i) gap(3); para([{ t: p }], 10.5); });

  section('Work Experience');
  cv.jobs.forEach((j, i) => {
    if (i) gap(7);
    need(48);
    para([{ t: j.title, bold: true }, { t: ' · ' + j.company + (j.domain ? ' · ' + j.domain : '') }], 11);
    para([{ t: j.dates }], 9.5, { lead: 13 });
    gap(1);
    j.bullets.forEach(b => para([{ t: b }], 10.5, { indent: 12, bullet: true, lead: 13.6 }));
  });

  section('Skills');
  cv.skills.forEach(([k, v]) => para([{ t: k + ': ', bold: true }, { t: v }], 10.5, { indent: 12, bullet: true, lead: 13.6 }));

  section('Education');
  para([{ t: cv.education }], 10.5);
  section('Languages');
  para([{ t: cv.languages }], 10.5);
  newPage();

  // assemble objects
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const fontEnc = '/Encoding /WinAnsiEncoding';
  const f1 = add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica ${fontEnc} >>`);
  const f2 = add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold ${fontEnc} >>`);
  const pagesId = objs.length + 1; objs.push(null);
  const kids = [];
  for (const p of pages) {
    const content = p.ops.join('\n');
    const cid = add(`<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`);
    const aids = p.annots.map(a => add(`<< /Type /Annot /Subtype /Link /Rect [${a.slice(0, 4).map(n => n.toFixed(2)).join(' ')}] /Border [0 0 0] /A << /S /URI /URI (${esc(a[4])}) >> >>`));
    const pid = add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cid} 0 R${aids.length ? ` /Annots [${aids.map(i => i + ' 0 R').join(' ')}]` : ''} >>`);
    kids.push(pid);
  }
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
  const info = add(`<< /Title (${esc(clean(cv.name + ' CV'))}) /Author (${esc(clean(cv.name))}) /Producer (n8n) >>`);
  const cat = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return { buf: Buffer.from(out, 'latin1'), pages: kids.length };
}


const out = [];
for (const it of $input.all()) {
  const j = it.json;
  if (j.kind !== 'resume') continue;
  const ai = j.ai && typeof j.ai === 'object' ? j.ai : null;
  const notes = [];
  const base = j.BASE[j.cvKey];
  if (!base) continue; // no base CV in config: nothing to tailor (docs/configuration.md, candidate.base)
  const track = String(j.roleLabel || j.cvKey || 'CV').replace(/[\\/:*?"<>|]/g, '-');

  // Headline
  let headline = base.headline;
  if (ai && typeof ai.headline === 'string') {
    const h = noDash(ai.headline).replace(LEVEL_RE, '').replace(/\s{2,}/g, ' ').replace(/^[\s·,]+|[\s·,]+$/g, '');
    if (h.length >= 10 && h.length <= 90 && !NDA_RE.test(h)) headline = h; else notes.push('base headline kept');
  }

  // Summary
  let summary = base.summary;
  if (ai && Array.isArray(ai.summary) && ai.summary.length) {
    const s = ai.summary.slice(0, 2).map(noDash).filter(Boolean);
    const ok = s.length && s.every(p => words(p) >= 15 && words(p) <= 95 && !NDA_RE.test(p));
    if (ok) summary = s; else notes.push('base summary kept');
  }

  // Bullet order: every number once, at most 2 dropped from the first job
  const jobs = base.jobs.map((job, ji) => {
    const want = ai && ai.order && Array.isArray(ai.order[String(ji)]) ? ai.order[String(ji)] : null;
    if (!want) return job;
    const seen = new Set();
    const idx = want.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n < job.bullets.length && !seen.has(n) && seen.add(n));
    const minKeep = ji === 0 ? job.bullets.length - 2 : job.bullets.length;
    const full = idx.length >= minKeep ? idx : idx.concat(job.bullets.map((_, n) => n).filter(n => !seen.has(n)));
    return { ...job, bullets: full.map(n => job.bullets[n]) };
  });

  // Skill group order
  let skills = base.skills;
  if (ai && Array.isArray(ai.skills_order)) {
    const pos = (name) => { const k = ai.skills_order.findIndex(x => String(x).toLowerCase().trim() === name.toLowerCase()); return k < 0 ? 99 : k; };
    skills = [...base.skills].sort((a, b) => pos(a[0]) - pos(b[0]));
  }

  const cv = { name: C.name, headline, summary, jobs, skills, education: j.EDUCATION, languages: j.LANGUAGES };
  const { buf, pages } = makePdf(cv);
  const fileName = `${C.fileName}_${track.replace(/[^\p{L}\p{N}]+/gu, '_')}_CV.pdf`;

  // Summary for Telegram and the sheet
  const m = ai && ai.match ? ai.match : {};
  const list = (a) => Array.isArray(a) ? a.slice(0, 6).map(x => '• ' + noDash(x)).join('\n') : '';
  const lines = [];
  lines.push(`${T.cvHead} (${track})${j.title ? ': ' + j.title : ''}${j.company ? ' (' + j.company + ')' : ''}`);
  if (!ai) lines.push(T.cvBase);
  if (Number.isFinite(Number(m.score))) lines.push(`${T.match}: ${Math.max(0, Math.min(100, Math.round(Number(m.score))))}%`);
  if (list(m.matched)) lines.push(T.matched + ':\n' + list(m.matched));
  if (list(m.gaps)) lines.push(T.gaps + ':\n' + list(m.gaps));
  if (m.advice) lines.push(T.advice + ': ' + noDash(m.advice));
  if (notes.length) lines.push(T.check + ': ' + notes.join(', '));
  let caption = lines.join('\n\n');
  if (caption.length > 1000) caption = caption.slice(0, 990) + '…';

  if (j.job_id) {
    const rec = store.ai[j.job_id] || {};
    rec.resume = [track, headline, Number.isFinite(Number(m.score)) ? Math.round(Number(m.score)) + '%' : '', Array.isArray(m.gaps) && m.gaps.length ? T.gaps + ': ' + m.gaps.slice(0, 4).map(noDash).join('; ') : ''].filter(Boolean).join(' · ');
    rec.cvLabel = track;
    rec.ts = Date.now();
    store.ai[j.job_id] = rec;
  }

  out.push({
    json: { chat_id: j.chat_id, message_id: j.message_id, job_id: j.job_id, caption, fileName, pages, track, driveName: driveName(j.company, track) },
    binary: { data: { data: buf.toString('base64'), mimeType: 'application/pdf', fileName, fileExtension: 'pdf' } },
  });
}
return out;
