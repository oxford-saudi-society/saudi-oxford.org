'use strict';
/* News: one file per story in src/content/news/. The News page is a list of headlines, each story has its own page, and the home page shows the latest few.
   On the published site News stays hidden, menu tab included, until there are MIN real stories; the review version always shows it, topped up with labelled examples. */
const fs = require('fs');
const path = require('path');
const PIC = require('./pictures.js');
const { SHOW, slot } = require('./sections.js');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = (o, lang) => (o && typeof o === 'object') ? (o[lang] || o.en || '') : (o || '');
const DIR = path.join(__dirname, '../src/content/news');
const MIN = 4;
const KINDS = {
  society: { en: 'Society', ar: 'الجمعية', many: { en: 'Society', ar: 'الجمعية' } },
  achievement: { en: 'Achievement', ar: 'إنجاز', many: { en: 'Achievements', ar: 'إنجازات' } },
  opportunity: { en: 'Opportunity', ar: 'فرصة', many: { en: 'Opportunities', ar: 'فرص' } },
};
const U = {
  en: { home: 'Home', news: 'News', all: 'All', every: 'All news', read: 'Read the story', by: 'Apply by', closed: 'Closed', more: 'More news', crumb: 'Breadcrumb', filter: 'Show', photo: 'to come' },
  ar: { home: 'الرئيسية', news: 'الأخبار', all: 'الكل', every: 'كل الأخبار', read: 'اقرأ الخبر', by: 'آخر موعد للتقديم', closed: 'انتهى التقديم', more: 'أخبار أخرى', crumb: 'مسار الصفحة', filter: 'اعرض', photo: 'لاحقًا' },
};
const EXAMPLES = [
  { kind: 'achievement', title: { en: '[Student’s name] wins [prize or award]', ar: '[اسم الطالب] يفوز بـ[الجائزة]' }, summary: { en: '[Two lines: what they did, their college and what comes next.]', ar: '[سطران: ماذا أنجز، وكليته، وخطوته القادمة.]' } },
  { kind: 'opportunity', title: { en: '[Scholarship or call for papers]', ar: '[منحة أو دعوة لتقديم أبحاث]' }, summary: { en: '[Who it is for, what it offers and when to apply by.]', ar: '[لمن هي، وماذا تقدّم، وآخر موعد للتقديم.]' } },
  { kind: 'achievement', title: { en: '[Name] publishes in [journal]', ar: '[الاسم] ينشر بحثًا في [المجلة]' }, summary: { en: '[One plain sentence on what the research found.]', ar: '[جملة واحدة واضحة عن نتيجة البحث.]' } },
].map((s) => Object.assign(s, { example: true }));

const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T12:00:00Z'));
/* what is wrong with a story, or '' */
function problem(s) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug || '')) return 'the short name for the link needs lower-case letters, digits and hyphens';
  if (!KINDS[s.kind]) return 'it needs a type: society, achievement or opportunity';
  if (!isDay(s.date)) return 'it needs a date';
  if (s.deadline && !isDay(s.deadline)) return 'the closing date is not a date';
  if (!L(s.title, 'en') || !L(s.summary, 'en') || !L(s.text, 'en')) return 'it needs a headline, a summary and a text in English';
  if (s.photo && !L(s.alt, 'en')) return 'its photo needs a line saying what it shows';
  return '';
}
/* published stories, newest first; one that is incomplete is left out with a warning, so it cannot take the site down */
function load(dir = DIR) {
  const seen = new Set(), out = [];
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort() : []) {
    let s; try { s = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { console.warn(`news: ${f} left out: it is not valid JSON`); continue; }
    if (s.published === false) continue;
    s.date = String(s.date || '').slice(0, 10); s.deadline = String(s.deadline || '').slice(0, 10);
    const why = problem(s) || (seen.has(s.slug) ? 'another story uses the same link' : '');
    if (why) { console.warn(`news: ${f} left out: ${why}`); continue; }
    seen.add(s.slug); out.push(s);
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}
const isLive = (stories, show = SHOW) => show || stories.length >= MIN;

const day = (d, lang) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const when = (s, lang) => s.example ? `<span class="ph">[${lang === 'ar' ? 'التاريخ' : 'Date'}]</span>`
  : s.deadline ? `<span data-deadline="${s.deadline}" data-closed="${U[lang].closed}">${U[lang].by} <time datetime="${s.deadline}">${esc(day(s.deadline, lang))}</time></span>`
    : `<time datetime="${s.date}">${esc(day(s.date, lang))}</time>`;
const meta = (s, lang) => `<p class="nw-meta"><b>${esc(KINDS[s.kind][lang])}</b>${when(s, lang)}</p>`;
const title = (s, lang) => esc(L(s.title, lang)).replace(/[\d٠-٩]+–[\d٠-٩]+/g, '<span class="nw">$&</span>'); // years stay on one line
const head = (s, tag, lang, urlFor) => `<${tag}>${s.example ? title(s, lang) : `<a href="${urlFor('news:' + s.slug, lang)}">${title(s, lang)}</a>`}</${tag}>`;
const pic = (s, lang, sizes) => s.photo ? `<div class="nw-pic">${PIC.img(s.photo, L(s.alt, lang), sizes)}</div>` : SHOW && s.kind !== 'opportunity' ? `<div class="nw-pic">${slot(U[lang].photo, lang)}</div>` : '';
const withExamples = (stories) => SHOW ? [...stories, ...EXAMPLES] : stories;

function chips(stories, lang) {
  const kinds = Object.keys(KINDS).filter((k) => stories.some((s) => s.kind === k));
  return kinds.length < 2 ? '' : `<div class="chips nw-chips" role="group" aria-label="${U[lang].filter}" hidden>${['', ...kinds].map((k) => `<button type="button" class="chip${k ? '' : ' on'}" data-kind="${k}" aria-pressed="${!k}">${esc(k ? KINDS[k].many[lang] : U[lang].all)}</button>`).join('')}</div>`;
}
const row = (s, lang, urlFor, tag = 'h2') => `<li data-kind="${s.kind}"${s.photo || (SHOW && s.kind !== 'opportunity') ? '' : ' class="plain"'}>${meta(s, lang)}<div class="nw-copy">${head(s, tag, lang, urlFor)}<p>${esc(L(s.summary, lang))}</p></div>${pic(s, lang, '(max-width:860px) 104px, 240px')}</li>`;
const listHtml = (stories, lang, urlFor) => { const all = withExamples(stories); return `${chips(all, lang)}<ul class="nw-list">${all.map((s) => row(s, lang, urlFor)).join('')}</ul>`; };

/* home: the newest story with a photo, large, and up to three more beside it */
function homeHtml(stories, lang, urlFor) {
  const all = withExamples(stories); if (!stories.length) return '';
  const lead = stories.find((s) => s.photo) || stories[0], rest = all.filter((s) => s !== lead).slice(0, 3);
  return `<div class="nw-strip" data-newest="${stories[0].date}"><div class="nw-lead">${pic(lead, lang, '(max-width:860px) 100vw, 50vw')}${meta(lead, lang)}${head(lead, 'h3', lang, urlFor)}<p>${esc(L(lead.summary, lang))}</p></div>
      <ul>${rest.map((s) => `<li>${meta(s, lang)}${head(s, 'h3', lang, urlFor)}<p>${esc(L(s.summary, lang))}</p></li>`).join('')}</ul></div>`;
}

function link(s, lang) {
  const url = String((s.link && s.link.url) || '').trim(), label = L(s.link && s.link.label, lang);
  if (!label || !/^(https:\/\/|\/(?!\/))/.test(url)) return '';
  const inside = url.startsWith('/');
  return `<p class="nw-link"><a class="btn btn-p" href="${esc(inside && lang === 'ar' ? '/ar' + url : url)}"${inside ? '' : ' target="_blank" rel="noopener"'}>${esc(label)}</a></p>`;
}
function storyHtml(s, lang, urlFor, stories) {
  const u = U[lang], others = stories.filter((x) => x !== s).slice(0, 3);
  const paras = L(s.text, lang).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return `<section class="band nw-story"><div class="wrap">
    <nav class="crumbs" aria-label="${u.crumb}"><a href="${urlFor('home', lang)}">${u.home}</a><span>/</span><a href="${urlFor('news', lang)}">${u.news}</a><span>/</span><span aria-current="page">${esc(L(s.title, lang))}</span></nav>
    <article>${meta(s, lang)}<h1>${title(s, lang)}</h1><p class="lede">${esc(L(s.summary, lang))}</p>
      ${s.photo ? `<figure>${PIC.img(s.photo, L(s.alt, lang), '(max-width:900px) 100vw, 820px', 'fetchpriority="high"')}${L(s.caption, lang) ? `<figcaption>${esc(L(s.caption, lang))}</figcaption>` : ''}</figure>` : ''}
      <div class="nw-text">${paras.map((p) => `<p>${esc(p)}</p>`).join('')}${link(s, lang)}</div></article>
  </div></section>
  ${others.length ? `<section class="band tint"><div class="wrap"><div class="sec-row"><h2 class="wide-h">${u.more}</h2><a class="more" href="${urlFor('news', lang)}">${u.every}</a></div><ul class="nw-list">${others.map((x) => row(x, lang, urlFor, 'h3')).join('')}</ul></div></section>` : ''}`;
}
const jsonLd = (s, lang, base, urlFor) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: L(s.title, lang), description: L(s.summary, lang), datePublished: s.date, image: s.photo ? [base + s.photo] : undefined, mainEntityOfPage: base + urlFor('news:' + s.slug, lang), publisher: { '@type': 'Organization', name: 'Oxford Saudi Society', logo: { '@type': 'ImageObject', url: base + '/assets/seal-880.webp' } } }).replace(/</g, '\\u003c')}</script>`;

module.exports = { MIN, KINDS, load, problem, isLive, listHtml, homeHtml, storyHtml, jsonLd };
