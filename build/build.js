#!/usr/bin/env node
/* Oxford Saudi Society — static site build.
   Reads src/template.html + src/content/*, writes dist/ with one page per route, in English and, when settings.arabic is on, in Arabic.
   No framework: cheerio for HTML, plain Node. Run: npm run build */
'use strict';
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const EV = require('./events');
const FAQ = require('./faq');
const SEC = require('./sections');
const NEWS = require('./news');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

/* ── content ───────────────────────────────────────────────────── */
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readDir = (dir) => fs.existsSync(dir)
  ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => readJson(path.join(dir, f)))
  : [];
const settings = readJson(path.join(SRC, 'content/settings.json'));
/* The Arabic version is stored but switched off (settings.arabic). ARABIC=1 or ARABIC=0 overrides it for one build; the bilingual tests use that. */
const ARABIC = process.env.ARABIC ? process.env.ARABIC === '1' : settings.arabic === true;
const LANGS = ARABIC ? ['en', 'ar'] : ['en'];
const AR_RUN = /[\u0600-\u06FF\u200c-\u200f]+/g;
/* English-only pages: no language buttons, no second-language lines, no Arabic form field or font */
function englishOnly($) {
  $('.lang, .fa, [data-f="name_ar"], [lang="ar"]').remove();
  $('[data-search]').each((i, el) => { $(el).attr('data-search', $(el).attr('data-search').replace(AR_RUN, ' ').replace(/\s+/g, ' ').trim()); });
  $('link[href*="IBM+Plex+Sans+Arabic"]').each((i, el) => { $(el).attr('href', $(el).attr('href').replace(/family=IBM\+Plex\+Sans\+Arabic:[^&]*&/, '')); });
  $('noscript').each((i, el) => { $(el).html($(el).html().replace(/ data-ar="[^"]*"/g, '').replace(/ data-ar=&quot;.*?&quot;/g, '')); }); // parsed as plain text, so its translations are still attached
  $('html').attr('data-langs', 'en');
}
const roles = readJson(path.join(SRC, 'content/roles.json'));
const committees = readDir(path.join(SRC, 'content/committees')).sort((a, b) => String(b.term).localeCompare(String(a.term)));
// the sitting committee, see committeeGroups: its leading positions in the order entered, then everyone else from A to Z, and the Senior Member, who advises them, last. A position nobody holds yet shows only with placeholders
committees.filter((c) => c.current && c.members).forEach((c) => { const all = c.members.filter((m) => m.name || SEC.SHOW), senior = (m) => m.role === 'senior-member'; c.members = [...all.filter(SEC.leads), ...all.filter((m) => !SEC.leads(m) && !senior(m)).sort((a, b) => a.name.localeCompare(b.name, 'en')), ...all.filter(senior)]; });
const events = EV.loadEvents();
const faq = FAQ.load();
const optional = (f, d) => { const p = path.join(SRC, 'content', f); return fs.existsSync(p) ? readJson(p) : d; };
const photos = optional('gallery.json', { photos: [] }).photos || [];
const past = readJson(path.join(SRC, 'content/past-events.json'));
const news = NEWS.load();
const newsLive = NEWS.isLive(news);
const partnerList = optional('partners.json', { partners: [] }).partners || [];
const photoCredits = optional('photo-credits.json', { photos: [] }).photos || [];
const hasPhotos = SEC.shots(photos).length > 0;
const welcomeNote = optional('welcome.json', { welcome: {} }).welcome || {};
const people = readDir(path.join(SRC, 'content/people')).filter((p) => p.name && p.published !== false).sort((a, b) => String(a.name).localeCompare(String(b.name)));
for (const p of people) if (!SEC.GROUPS.includes(p.group)) console.warn(`people: ${p.name} is neither a current student nor an alumnus, so the Community page does not list them`);
const BASE = (settings.domain || 'https://www.saudi-oxford.org').replace(/\/$/, '');

const L = (obj, lang) => (obj && typeof obj === 'object') ? (obj[lang] || obj.en || '') : (obj || '');

/* ── routes ────────────────────────────────────────────────────── */
const ROUTES = [
  { id: 'home', path: '', title: { en: 'Oxford Saudi Society', ar: 'الجمعية السعودية في أكسفورد' },
    desc: { en: 'A home for Saudi culture in the heart of Oxford. Events, membership, volunteering and community for Saudi students, researchers, alumni and friends at the University of Oxford.',
            ar: 'ملتقى السعوديين وأصدقاء المملكة في أكسفورد. فعاليات وعضوية وتطوّع ومجتمع للطلبة والباحثين والخريجين والأصدقاء السعوديين في جامعة أكسفورد.' } },
  { id: 'about', path: 'about', title: { en: 'About', ar: 'عن الجمعية' }, desc: { en: 'Who we are, what we stand for and the committee behind the Oxford Saudi Society.', ar: 'من نحن وما نؤمن به واللجنة التي تقف خلف الجمعية السعودية في أكسفورد.' } },
  { id: 'events', path: 'events', title: { en: 'Events & Gatherings', ar: 'فعاليات وأنشطة الجمعية' }, desc: { en: 'The Oxford Saudi Society programme for 2026–27: celebrations, community gatherings, research conversations and shared traditions in Oxford. Dates and venues are proposed until confirmed.', ar: 'برنامج الجمعية السعودية في أكسفورد ٢٠٢٦–٢٠٢٧: احتفالات ولقاءات مجتمعية وحوارات بحثية وتقاليد مشتركة. المواعيد والأماكن مقترحة حتى تأكيدها.' } },
  { id: 'past-events', path: 'past-events', nav: 'events', title: { en: 'Past events', ar: 'فعاليات سابقة' }, desc: { en: 'National Days, Eids, talks and culture tables: what the Oxford Saudi Society has done over the past ten years.', ar: 'أيام وطنية وأعياد ولقاءات وموائد ثقافية: ما قدّمته الجمعية السعودية في أكسفورد في السنوات العشر الماضية.' }, og: '/assets/photos/past/2022-09-national-day-banner.webp' },
  { id: 'community', path: 'community', title: { en: 'Community', ar: 'مجتمعنا' }, desc: { en: 'Students, alumni and friends of the Oxford Saudi Society — a public directory of people who have chosen to be listed.', ar: 'طلبة وخريجون وأصدقاء الجمعية السعودية في أكسفورد — دليل عام لمن اختار الظهور فيه.' } },
  { id: 'ideas', path: 'ideas', title: { en: 'Ideas', ar: 'أفكار' }, desc: { en: 'Suggest, vote on and discuss ideas for the Oxford Saudi Society — the committee reviews the board every term.', ar: 'اقترح أفكاراً للجمعية السعودية في أكسفورد وصوّت عليها وناقشها — تراجع اللجنة اللوحة كل فصل دراسي.' } },
  { id: 'join', path: 'join', title: { en: 'Join', ar: 'انضم إلينا' }, desc: { en: 'Join the Oxford Saudi Society: free for Saudi nationals with an Oxford connection, a small annual fee for other members. Or subscribe to the mailing list, or register to volunteer.', ar: 'انضم إلى الجمعية السعودية في أكسفورد: عضوية مجانية للسعوديين المرتبطين بأكسفورد ورسم سنوي بسيط لغيرهم. أو اشترك في القائمة البريدية أو سجّل للتطوع.' } },
  { id: 'faq', path: 'faq', title: { en: 'Student guide: studying and living in Oxford', ar: 'دليل الطالب: الدراسة والحياة في أكسفورد' }, desc: { en: 'Practical answers for Saudi students in Oxford: Safir and the Cultural Bureau, arrival and transport, housing, University services, daily life, prayer and health, and the Society itself.', ar: 'إجابات عملية للطلبة السعوديين في أكسفورد: سفير والملحقية، الوصول والتنقل، السكن، الخدمات الجامعية، الحياة اليومية، الصلاة والصحة، والجمعية نفسها.' } },
  { id: 'privacy', path: 'privacy', title: { en: 'Privacy notice', ar: 'إشعار الخصوصية' }, desc: { en: 'How the Oxford Saudi Society handles your information.', ar: 'كيف تتعامل الجمعية السعودية في أكسفورد مع بياناتك.' } },
  { id: 'terms', path: 'terms', title: { en: 'Terms of use', ar: 'شروط الاستخدام' }, desc: { en: 'Terms of use for the Oxford Saudi Society website.', ar: 'شروط استخدام موقع الجمعية السعودية في أكسفورد.' } },
  { id: 'photo-credits', path: 'photo-credits', title: { en: 'Photo credits', ar: 'حقوق الصور' }, desc: { en: 'The photographers behind the pictures on the Oxford Saudi Society website, and the licences they chose.', ar: 'المصورون الذين نعرض صورهم في موقع الجمعية السعودية في أكسفورد، ورخص استخدامها.' } },
  { id: 'past-committees', path: 'committees', title: { en: 'Committees', ar: 'مجالس إدارة الجمعية' }, desc: { en: 'The people who have served on the committees of the Oxford Saudi Society.', ar: 'من تولّى قيادة الجمعية السعودية في أكسفورد عبر الأعوام.' } },
  { id: 'gallery', path: 'gallery', nav: 'about', title: { en: 'Photos', ar: 'الصور' }, desc: { en: 'Photos from Oxford Saudi Society events and gatherings.', ar: 'صور من فعاليات الجمعية السعودية في أكسفورد ولقاءاتها.' } },
  { id: 'partners', path: 'partners', nav: 'about', title: { en: 'Partner with us', ar: 'الشراكات' }, desc: { en: 'Ways to work with the Oxford Saudi Society: support an event, share your expertise, host us or reach students.', ar: 'طرق التعاون مع الجمعية السعودية في أكسفورد: ادعم فعالية، أو شارك خبرتك، أو استضفنا، أو تواصل مع الطلبة.' } },
  { id: 'contact', path: 'contact', nav: 'about', title: { en: 'Contact', ar: 'تواصل معنا' }, desc: { en: 'How to reach the Oxford Saudi Society committee.', ar: 'كيف تتواصل مع لجنة الجمعية السعودية في أكسفورد.' } },
];
if (!hasPhotos) ROUTES.splice(ROUTES.findIndex((r) => r.id === 'gallery'), 1); // no photos yet: no page, no links
// News joins the menu once there is a story; where the row of tabs gets tight, Ideas gives way (site.css) and stays in the footer and on the home page
if (newsLive) {
  ROUTES.push({ id: 'news', path: 'news', title: { en: 'News', ar: 'الأخبار' }, desc: { en: 'News from the Oxford Saudi Society: what our members achieve and what the Society is doing.', ar: 'أخبار الجمعية السعودية في أكسفورد: إنجازات أعضائها وأنشطتها.' } });
  for (const n of news) ROUTES.push({ id: 'news:' + n.slug, view: 'story', nav: 'news', path: 'news/' + n.slug, story: n, title: { en: L(n.title, 'en'), ar: L(n.title, 'ar') }, desc: { en: L(n.summary, 'en'), ar: L(n.summary, 'ar') }, og: n.photo || undefined });
}
// one page per event, in both languages
for (const e of events) {
  ROUTES.push({ id: 'event:' + e.slug, view: 'event', nav: 'events', path: 'events/' + e.slug, event: e,
    title: { en: e.title.en, ar: e.title.ar }, desc: { en: e.description.en, ar: e.description.ar }, og: e.image && e.image.web });
}
const urlFor = (routeId, lang) => {
  const r = ROUTES.find((x) => x.id === routeId);
  const p = r && r.path ? r.path + '/' : '';
  return (lang === 'ar' ? '/ar/' : '/') + p;
};

/* ── helpers ───────────────────────────────────────────────────── */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ph = (text) => `<span class="ph">${esc(text)}</span>`;
const CATS = { exec: ['Executive', 'اللجنة التنفيذية'], events: ['Events', 'لجنة الفعاليات'], media: ['Media, PR & Outreach', 'الإعلام والعلاقات العامة'], other: ['Committee', 'اللجنة'] };
const TAGS = { free: ['Free', 'مجاناً'], open: ['All welcome', 'الكل مرحّب به'], booking: ['Booking', 'التسجيل مطلوب'], members: ['Members', 'للأعضاء'] };
const S = {
  en: { namePh: '[Name]', termTitle: (t) => `<bdi dir="ltr">${esc(t)}</bdi> Committee`, nMembers: (n) => `${n} members`, tracing: 'Years we are still tracing', helpH: 'Did you serve on a committee?',
        trace: (email) => `We are still tracing the committees of these years. If you served on one, or know who did, email ${email} and we will add the names.`,
         book: 'Book a place',
        weekPh: '[Week]', datePh: '[Date]', venuePh: '[Venue]', nextPh: '[Event name]', nextSubPh: '[Date and time] · [Venue]', emailPh: '[hello@address]' },
  ar: { namePh: '[الاسم]', termTitle: (t) => `لجنة <bdi dir="ltr">${esc(t)}</bdi>`, nMembers: (n) => `${n} أعضاء`, tracing: 'أعوام ما زلنا نوثّقها', helpH: 'هل كنت عضواً في إحدى اللجان؟',
        trace: (email) => `ما زلنا نوثّق أسماء أعضاء اللجان في هذه الأعوام. إن كنت عضواً في إحداها أو تعرف أعضاءها، راسلنا على ${email} لنضيف الأسماء.`,
         book: 'احجز مقعداً',
        weekPh: '[الأسبوع]', datePh: '[التاريخ]', venuePh: '[المكان]', nextPh: '[اسم الفعالية]', nextSubPh: '[التاريخ والوقت] · [المكان]', emailPh: '[hello@address]' },
};
const roleOf = (id) => roles.find((r) => r.id === id) || null;
const initials = (name) => { const w = String(name || '').trim().split(/\s+/).map((x) => x.replace(/^(al-|ال)/i, '')).filter(Boolean); return (w.length > 1 ? [w[0], w[w.length - 1]] : w).map((x) => x.charAt(0)).join(/[؀-ۿ]/.test(name) ? ' ' : '').toUpperCase(); };
const safeHttp = (u) => { try { const x = new URL(String(u || '').trim()); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; } catch (e) { return ''; } };
const linkedinUrl = (u) => { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; const s = safeHttp(u); if (!s) return ''; try { if (!/(^|\.)linkedin\.com$/i.test(new URL(s).hostname)) return ''; } catch (e) { return ''; } return s; };
/* Society social accounts (settings.social): each platform with a link filled in is listed by name in the footer. */
const SOCIAL = [['instagram', 'Instagram', 'إنستغرام'], ['x', 'X', 'إكس'], ['linkedin', 'LinkedIn', 'لينكدإن']];
const socialLinks = () => { const so = settings.social || {}; return SOCIAL.map(([k, en, ar]) => ({ k, en, ar, href: safeHttp(so[k]) })).filter((x) => x.href); };
const socialHtml = (lang) => socialLinks().map((x) => `<li><a href="${esc(x.href)}" target="_blank" rel="noopener me">${esc(lang === 'ar' ? x.ar : x.en)}</a></li>`).join('\n          ');
const emailHtml = (lang) => settings.email ? `<a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>` : ph(S[lang].emailPh);

/* ── renderers ─────────────────────────────────────────────────── */
function memberCard(m, lang, c0) { // c0: on the current committee, so a picture sent through the members' form may appear here
  const name = m.name || '', shown = name ? (lang === 'ar' && m.nameAr ? m.nameAr : name) : '';
  const r = roleOf(m.role); const role = r ? r[lang] || r.en : (m.role || '');
  const av = m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy">` : (name ? `<span class="ini" aria-hidden="true">${esc(initials(shown))}</span>` : SEC.BUST);
  return `<div class="person"${m.photo || !c0 ? '' : SEC.who(m)}><div class="av">${av}</div><p class="nm">${shown ? esc(shown).replace(/\S+-\S+/g, '<span class="nw">$&</span>') : ph(S[lang].namePh)}</p><p class="rl">${esc(role)}${m.college ? ' · ' + esc(m.college) : ''}</p></div>`;
}
function committeeGrid(c, lang) {
  const cards = (list) => `<div class="grid4 cm-grid">${list.map((m) => memberCard(m, lang, c.current)).join('')}</div>`;
  const cat = (title, list) => (list.length ? `<div class="cat"><p class="lbl">${esc(title)}</p>${cards(list)}</div>` : '');
  if (c.current) return SEC.committeeGroups((c.members || []).filter((m) => m.role !== 'volunteer'), lang).map((g) => cat(...g)).join(''); // volunteers are on the About page only
  const groups = {}; const order = ['exec', 'events', 'media', 'other'];
  (c.members || []).forEach((m) => { const r = roleOf(m.role); const k = r ? (r.cat || 'other') : 'other'; (groups[k] = groups[k] || []).push(m); });
  return order.filter((k) => groups[k]).map((k) => cat(CATS[k][lang === 'ar' ? 1 : 0], groups[k])).join('');
}
const currentTerm = () => committees.find((c) => c.current) || committees[0] || null;
function committeesHtml(lang) {
  const cur = currentTerm(); const s = S[lang]; let h = '';
  const startYear = (c) => { const m = /^(\d{4})/.exec(String(c.term || '')); return m ? +m[1] : 0; };
  const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
  // The most recent verified committee carries a neutral heading: no "current" badge and no ordinal number,
  // because neither the current year's committee nor the historical sequence has been verified yet.
  if (cur) h += `<div class="term current"><div class="cur-head"><h2 class="disp">${s.termTitle(cur.term)}</h2></div>${committeeGrid(cur, lang)}</div>`;
  // every academic year since the founding year is listed; a year whose committee is not documented yet says so and asks for help
  const founded = parseInt(settings.founded, 10) || 0;
  let decade = null; const missing = [];
  committees.filter((c) => c !== cur && (!founded || startYear(c) >= founded)).forEach((c) => {
    const n = (c.members || []).length, dec = Math.floor(startYear(c) / 10) * 10;
    if (!n) { missing.push(c.term); return; }
    if (dec !== decade) { decade = dec; h += `<p class="lbl decade">${esc(lang === 'ar' ? arDigits(dec) + '–' + arDigits(dec + 9) : dec + 's')}</p>`; }
    h += `<div class="term"><details><summary><span class="yrs">${esc(c.term)}</span><span class="n">${esc(n ? s.nMembers(n) : s.tracing)}</span></summary>${n ? committeeGrid(c, lang) : `<p class="trace">${s.trace(emailHtml(lang))}</p>`}</details></div>`;
  });
  // every year since the founding year stays listed; the ones without names share a single call for help
  if (missing.length) h += `<div class="trace-panel"><div><h2>${esc(s.helpH)}</h2><p>${s.trace(emailHtml(lang))}</p></div><ul aria-label="${esc(s.tracing)}">${missing.map((t) => `<li dir="ltr">${esc(t)}</li>`).join('')}</ul></div>`;
  return h;
}
/* ── page assembly ─────────────────────────────────────────────── */
const template = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8');

function renderLang(lang) {
  const $ = cheerio.load(template);
  const s = S[lang];
  // language first, so settings placeholders inside Arabic strings are filled too
  if (lang === 'ar') {
    $('[data-ar]').each((i, el) => { $(el).html($(el).attr('data-ar')); $(el).removeAttr('data-ar'); });
    $('[data-ar-ph]').each((i, el) => { $(el).attr('placeholder', $(el).attr('data-ar-ph')); $(el).removeAttr('data-ar-ph'); });
    $('[data-ar-aria]').each((i, el) => { $(el).attr('aria-label', $(el).attr('data-ar-aria')); $(el).removeAttr('data-ar-aria'); });
    $('[data-ar-alt]').each((i, el) => { $(el).attr('alt', $(el).attr('data-ar-alt')); $(el).removeAttr('data-ar-alt'); });
    $('[data-en-only]').remove();
    $('html').attr({ lang: 'ar', dir: 'rtl' });
  } else {
    $('[data-en-only]').removeAttr('data-en-only');
    $('[data-ar]').removeAttr('data-ar'); $('[data-ar-ph]').removeAttr('data-ar-ph'); $('[data-ar-aria]').removeAttr('data-ar-aria'); $('[data-ar-alt]').removeAttr('data-ar-alt');
  }
  // data-driven regions
  $('#ev-index').html(EV.indexHtml(events, lang, urlFor, settings));
  $('#faq-page').html(FAQ.pageHtml(faq, lang, urlFor, settings));
  // Only the home page keeps this strip. Give it a local fallback between deployments.
  const schedule = events.filter((e) => e.start > new Date()).map((e) => ({ art: e.image.web,
    slug: e.slug, href: urlFor('event:' + e.slug, lang), title: L(e.title, lang),
    startUtc: e.start, endUtc: e.end, eventStatus: e.eventStatus, venueKey: e.venueKey,
    venue: e.venue ? L(e.venue.name, lang) : ''
  }));
  $('#next-title').attr('data-schedule', JSON.stringify(schedule));
  const ne = EV.nextEvent(events, lang);
  if (ne) { $('#next-title').html(`<a href="${urlFor('event:' + ne.e.slug, lang)}">${esc(ne.title)}</a>`); $('#next-sub').text(ne.sub); }
  else { $('#next-title').text(lang === 'ar' ? 'سنعلن عن الفعالية القادمة قريبًا' : 'Next event to be announced'); $('#next-sub').empty(); }
  const cur = currentTerm();
  $('#committees-list').html(committeesHtml(lang));
  // home, about, gallery, partners: blocks filled from the content files, with labelled placeholders until then
  $('#up-list').html(SEC.upcoming(events, lang, urlFor));
  const answers = faq.sections.reduce((n, x) => n + x.items.length, 0);
  $('#fig-guide').text(SEC.num(answers, lang));
  $('#fig-events').text(SEC.num(EV.listed(events).length, lang));
  if (lang === 'ar') $('.hero-name').attr({ lang: 'en', dir: 'ltr' });
  $('#about-people').html(SEC.team(cur, lang, roleOf, partnerList));
  $('#gallery-grid').html(SEC.gallery(photos, lang));
  $('#past-lead').html(SEC.pastLead(past.lead, lang)); $('#past-cards').html(SEC.pastCards(past.events, lang)); $('#past-talks').html(SEC.pastTalks(past.talks, lang));
  if (newsLive) { $('#news-list').html(NEWS.listHtml(news, lang, urlFor)); $('#home-news').html(NEWS.homeHtml(news, lang, urlFor)); }
  else $('a[href="#news"]').each((i, el) => { const li = $(el).closest('li'); (li.length ? li : $(el)).remove(); });
  $('#partners-grid').html(SEC.partners(partnerList, lang));
  $('#credit-list').html(SEC.photoCredits(photoCredits, lang));
  $('#welcome').html(SEC.welcome(welcomeNote, lang));
  // a block with nothing to show leaves the page, heading and all; the photos page is only linked once it holds a photo
  $('[data-block]').each((i, el) => { if (!$('#' + $(el).attr('data-block')).children().length) $(el).remove(); else $(el).removeAttr('data-block'); });
  if (!hasPhotos) $('a[href="#gallery"]').each((i, el) => { const li = $(el).closest('li'); (li.length ? li : $(el)).remove(); });
  $('a[href="#join"][data-type]').each((i, el) => { $(el).attr('href', urlFor('join', lang) + '?type=' + $(el).attr('data-type')).removeAttr('data-type'); });
  $('[data-mail]').each((i, el) => { if (settings.email) $(el).attr('href', 'mailto:' + settings.email); $(el).removeAttr('data-mail'); });
  SEC.GROUPS.forEach((g) => { $('#dir-' + g).html(SEC.directory(people, g, lang, linkedinUrl)); });
  if (people.length > 12) $('#dir-tools').removeAttr('hidden'); // a search box is only worth its space once the list is long
  // settings-driven placeholders
  $('[data-price]').each((i, el) => {
    const k = $(el).attr('data-price'); const v = settings.fees && settings.fees[k];
    if (settings.fees && settings.fees.confirmed && v != null) $(el).removeClass('ph').text('£' + v); else $(el).text('[£' + (v == null ? '' : v) + ']');
  });
  $('[data-social="list"]').replaceWith(socialHtml(lang));
  $('[data-setting="email-link"]').each((i, el) => { if (settings.email) $(el).removeClass('ph').attr('href', 'mailto:' + settings.email).text(settings.email); });
  $('[data-setting="treasurer-link"]').each((i, el) => { const v = settings.treasurerEmail || settings.email; if (v) $(el).removeClass('ph').attr('href', 'mailto:' + v).text(v); });
  $('[data-setting="membership-link"]').each((i, el) => { const v = settings.membershipEmail || settings.email; if (v) $(el).removeClass('ph').attr('href', 'mailto:' + v).text(v); });
  $('[data-setting="founded"]').each((i, el) => { if (settings.founded) $(el).removeClass('ph').text(lang === 'ar' ? SEC.num(settings.founded, 'ar').replace(/٬/g, '') : settings.founded); });
  $('[data-setting="subtitle"]').each((i, el) => { const v = settings.subtitle && settings.subtitle[lang]; if (v) $(el).text(v); });
  if (settings.paymentsOpen === true) $('#pay-closed').remove(); // the note on the join page, shown while payments are frozen
  // settings for the script
  const site = { lang, email: settings.email || '', treasurerEmail: settings.treasurerEmail || '', membershipEmail: settings.membershipEmail || settings.email || '', fees: settings.fees || {}, paymentsOpen: settings.paymentsOpen === true, payLinks: (settings.paymentsOpen === true && settings.payLinks) || {}, bank: (settings.paymentsOpen === true && settings.bank) || {}, ideas: settings.ideas || {}, privacyVersion: (settings.privacy && settings.privacy.version) || '2026-11', apiBase: settings.apiBase || '/api', memberPictures: safeHttp(settings.memberPictures).replace(/\/$/, ''), committee: ((currentTerm() || {}).members || []).map((m) => [m.name, m.nameAr, m.formName].filter(Boolean)), frames: optional('portrait-frames.json', {}) };
  $('#site-settings').text(JSON.stringify(site).replace(/</g, '\\u003c').replace(/[^\x00-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')));
  // Cloudflare Web Analytics (cookie-free) — only when a token is set in settings
  if (settings.analytics && settings.analytics.cloudflareToken) {
    $('body').append(`<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: settings.analytics.cloudflareToken })}'></script>\n`);
  }
  return $.html();
}

function renderPage(langHtml, route, lang) {
  const $ = cheerio.load(langHtml);
  const s = S[lang];
  // keep one view
  const keep = route.view || route.id;
  $('.view').each((i, el) => { const id = $(el).attr('id').replace('v-', ''); if (id === keep) $(el).removeClass('view on').addClass('page'); else $(el).remove(); });
  if (route.event) $('#event-detail').html(EV.detailHtml(route.event, lang, urlFor, settings));
  if (route.story) $('#story-detail').html(NEWS.storyHtml(route.story, lang, urlFor, news));
  if (!['home', 'events', 'event'].includes(keep)) $('script[src="/js/events.js"]').remove();
  // link rewriting: #route → /route/, in-page anchors of other views → that page
  const viewIds = {}; // not needed after removal; map known ids
  const idToRoute = { 'join-form-band': 'join', 'join-form': 'join', profile: 'community', 'join-member': 'join', 'join-volunteer': 'join' };
  $('a[href^="#"]').each((i, el) => {
    const h = $(el).attr('href').slice(1);
    const r = ROUTES.find((x) => x.id === h);
    if (r) { $(el).attr('href', urlFor(r.id, lang)); return; }
    if (h === 'main') return;
    if (idToRoute[h] && idToRoute[h] !== route.id) $(el).attr('href', urlFor(idToRoute[h], lang) + '#' + h);
  });
  $('nav.main a[data-r], nav.tabbar a[data-r]').each((i, el) => {
    const on = $(el).attr('data-r') === (route.nav || route.id);
    $(el).toggleClass('on', on);
    if (on) $(el).attr('aria-current', 'page'); else $(el).removeAttr('aria-current');
  });
  // language switch
  $('#en').attr('href', urlFor(route.id, 'en')).toggleClass('on', lang === 'en');
  $('#ar').attr('href', urlFor(route.id, 'ar')).toggleClass('on', lang === 'ar');
  // head
  const siteName = settings.siteName[lang] || settings.siteName.en;
  const title = route.id === 'home' ? siteName : `${route.title[lang]} · ${siteName}`;
  $('title').text(title);
  $('meta[name="description"]').attr('content', route.desc[lang]);
  const canonical = BASE + urlFor(route.id, lang);
  const meta = [
    `<link rel="canonical" href="${canonical}">`,
    ...(ARABIC ? [['en', 'en'], ['ar', 'ar'], ['x-default', 'en']].map(([h, l]) => `<link rel="alternate" hreflang="${h}" href="${BASE + urlFor(route.id, l)}">`) : []),
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(siteName)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(route.desc[lang])}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:image" content="${BASE}${route.og || '/assets/og.jpg'}">`,
    route.event ? `<meta property="og:image:alt" content="${esc(L(route.event.image.alt, lang))}">` : '',
    `<meta property="og:locale" content="${lang === 'ar' ? 'ar_SA' : 'en_GB'}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="theme-color" content="#002147">`,
    ...(route.id === 'home' ? (settings.googleVerification || []).map((code) => `<meta name="google-site-verification" content="${esc(code)}">`) : []), // proves to Google Search Console that the site is ours; one code per owner and address (the second is for stemmania.ai, which forwards here)
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: settings.siteName.en, alternateName: ARABIC ? settings.siteName.ar : undefined, url: BASE + '/', logo: BASE + '/assets/seal-880.webp', email: settings.email || undefined, sameAs: socialLinks().map((x) => x.href) }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n');
  $('head').html($('head').html().replace('<!--PAGEMETA-->', meta.replace(/\n\n+/g, '\n') + (route.event ? '\n' + EV.jsonLd(route.event, lang, BASE, urlFor) : '') + (route.story ? '\n' + NEWS.jsonLd(route.story, lang, BASE, urlFor) : '')));
  $('body').attr('data-page', route.id);
  if (!ARABIC) englishOnly($);
  return '<!DOCTYPE html>\n' + $.html().replace(/^<!DOCTYPE html>\s*/i, '');
}

/* ── write ─────────────────────────────────────────────────────── */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const copyDir = (from, to) => { if (!fs.existsSync(from)) return; fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) { const a = path.join(from, f), b = path.join(to, f); if (fs.statSync(a).isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b); } };
copyDir(path.join(SRC, 'css'), path.join(DIST, 'css'));
copyDir(path.join(SRC, 'js'), path.join(DIST, 'js'));
copyDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'));
copyDir(path.join(ROOT, 'admin'), path.join(DIST, 'admin'));
copyDir(path.join(SRC, 'apps'), path.join(DIST, ''));
// RFC 8461 needs a direct 200 at this exact path. Keep a rewrite for hosts that skip dot directories.
fs.mkdirSync(path.join(DIST, '.well-known'), { recursive: true });
fs.copyFileSync(path.join(DIST, 'mta-sts.txt'), path.join(DIST, '.well-known/mta-sts.txt'));
for (const e of events) { const dir = path.join(DIST, 'events', e.slug); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'event.ics'), EV.icsFor(e, BASE)); }
if (fs.existsSync(path.join(SRC, 'assets/favicon.ico'))) fs.copyFileSync(path.join(SRC, 'assets/favicon.ico'), path.join(DIST, 'favicon.ico'));
if (!ARABIC) for (const f of ['account', 't', 'admin/events']) { const p = path.join(DIST, f, 'index.html'), $ = cheerio.load(fs.readFileSync(p, 'utf8')); englishOnly($); fs.writeFileSync(p, $.html()); }
const urls = [];
for (const lang of LANGS) {
  const langHtml = renderLang(lang);
  for (const route of ROUTES) {
    const html = renderPage(langHtml, route, lang);
    const out = path.join(DIST, urlFor(route.id, lang).replace(/^\//, ''), 'index.html');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    if (!route.event || EV.listed([route.event]).length) urls.push(BASE + urlFor(route.id, lang));
  }
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
/* The old addresses Google still listed on 30 December 2026, for Search Console only (not in robots.txt): it visits each one, sees that it
   forwards here and drops it. Delete this list and its file once "site:stemmania.ai" finds nothing. */
{
  const pages = ['', 'about/', 'join/', 'faq/', 'privacy/', 'ideas/', 'community/', 'terms/', 'committees/', 'events/', ...['hilary-term-welcome-gathering', 'eid-al-adha-celebration', 'annual-gathering-and-dinner', 'eid-al-fitr-celebration', 'summer-sports-games-gathering', 'saudi-founding-day-ramadan-iftar', 'saudi-futures-research-ai-careers', 'winter-welcome-first-society-meeting'].map((e) => `events/${e}/`)];
  const old = ['https://www.stemmania.ai/', ...pages.flatMap((p) => [`https://stemmania.ai/${p}`, `https://stemmania.ai/ar/${p}`])];
  fs.writeFileSync(path.join(DIST, 'old-addresses.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + old.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
}
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${BASE}/sitemap.xml\n`);
/* Other society domains forward to the primary domain, keeping the path (oxsss.org/join/ → www.saudi-oxford.org/join/). Host rules go first. */
const PRIMARY = (settings.domain || '').replace(/\/$/, '');
const OLD_HOSTS = ['stemmania.ai', 'www.stemmania.ai', 'oxsss.org', 'www.oxsss.org', 'oxsss.com', 'www.oxsss.com', 'oxsss.co.uk', 'www.oxsss.co.uk', 'ousss.org', 'www.ousss.org'];
fs.writeFileSync(path.join(DIST, '_redirects'), [
  ...(PRIMARY ? OLD_HOSTS.flatMap((h) => [`https://${h}/*  ${PRIMARY}/:splat  301!`, `http://${h}/*  ${PRIMARY}/:splat  301!`]) : []),
  '/.well-known/mta-sts.txt  /mta-sts.txt  200',
  '/committee  /admin/  302',
  // without the Arabic version its old addresses open the same page in English (302: it may come back)
  ...(ARABIC ? ['/ar  /ar/  301', '/ar/ideas/*  /ar/ideas/index.html  200', '/ar/account/*  /account/index.html  200', '/ar/t/*  /t/index.html  200', '/ar/admin/events/*  /admin/events/index.html  200'] : ['/ar  /  302', '/ar/*  /:splat  302']),
  '/ideas/*  /ideas/index.html  200', '/account/*  /account/index.html  200', '/t/*  /t/index.html  200', '/admin/events/*  /admin/events/index.html  200', '',
].join('\n'));
/* 404: the site's own header and footer around one bilingual message (Netlify serves this file for any unknown address) */
{
  const $ = cheerio.load(fs.readFileSync(path.join(DIST, 'contact/index.html'), 'utf8'));
  $('title').text('Page not found · Oxford Saudi Society'); $('meta[name="description"]').attr('content', 'This page could not be found on the Oxford Saudi Society website.'); $('link[rel="canonical"],link[rel="alternate"],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]').remove();
  $('meta[name="robots"]').remove(); $('head').append('<meta name="robots" content="noindex">');
  $('[aria-current]').removeAttr('aria-current');
  $('.lang a').each((i, el) => { $(el).attr('href', $(el).attr('lang') === 'ar' || /^\/ar\//.test($(el).attr('href') || '') ? '/ar/' : '/'); });
  $('main').html(`<div class="page"><section class="band head on-green"><div class="head-img"><img src="/assets/photos/oxford-skyline.webp" srcset="/assets/photos/oxford-skyline-960.webp 960w, /assets/photos/oxford-skyline.webp 1920w" sizes="100vw" width="1920" height="915" alt="" style="object-position:20% 60%"></div><div class="wrap"><div class="sec-head"><h1>This page has wandered off</h1><p class="lede">The address may have changed, or the link may be old.</p><p class="lede" lang="ar" dir="rtl">هذه الصفحة غير موجودة. ربما تغيّر العنوان أو أن الرابط قديم.</p><p class="cta-row"><a class="btn btn-w" href="/">Back to the home page</a><a class="btn btn-s" href="/ar/" lang="ar">الصفحة الرئيسية</a></p></div></div></section></div>`);
  if (!ARABIC) englishOnly($);
  fs.writeFileSync(path.join(DIST, '404.html'), $.html());
}
/* Cache-busting: every page asks for /js/x.js?v=<content hash> and /css/x.css?v=<hash>, so a new deploy
   always reaches browsers that visited before (a stale script against new markup breaks forms). */
{
  const crypto = require('crypto');
  const hashes = {};
  const hashOf = (rel) => {
    if (!(rel in hashes)) { const f = path.join(DIST, rel); hashes[rel] = fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 10) : null; }
    return hashes[rel];
  };
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir)) {
      const a = path.join(dir, f);
      if (fs.statSync(a).isDirectory()) { walk(a); continue; }
      if (!f.endsWith('.html')) continue;
      const html = fs.readFileSync(a, 'utf8');
      const out = html.replace(/(\s(?:src|href)=")\/((?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=[\w]+)?"/g, (m, attr, rel) => { const h = hashOf(rel); return h ? `${attr}/${rel}?v=${h}"` : m; });
      if (out !== html) fs.writeFileSync(a, out);
    }
  };
  walk(DIST);
}
fs.writeFileSync(path.join(DIST, '_headers'), [
  '/*', '  X-Frame-Options: DENY', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(self), microphone=(), geolocation=()',
  '/.well-known/mta-sts.txt', '  Content-Type: text/plain; charset=utf-8', '  Cache-Control: public, max-age=300',
  // pictures keep their file names when they are replaced, so browsers may hold them for a day, not a year
  '/assets/*', '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
  // scripts and styles: browsers re-check with the server on every visit (cheap 304 when unchanged)
  '/css/*', '  Cache-Control: public, max-age=0, must-revalidate', '/js/*', '  Cache-Control: public, max-age=0, must-revalidate', '',
].join('\n'));
require('./gen-content').generate();
console.log(`built ${urls.length} pages → dist/  (people: ${people.length}, events: ${events.length}, committees: ${committees.length})`);
