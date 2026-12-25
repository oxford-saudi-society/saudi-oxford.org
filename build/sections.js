'use strict';
/* Data-driven blocks of the public pages: placeholders, portraits, photo grid, partners, the guide index and the year ahead.
   Every placeholder disappears by itself once the committee fills in the matching field in the website editor. */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = (o, lang) => (o && typeof o === 'object') ? (o[lang] || o.en || '') : (o || '');
const num = (n, lang) => new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en-GB').format(n);

/* Placeholders are for the committee's eyes: the local preview shows them (PLACEHOLDERS=1), the published site leaves the whole block out. */
const SHOW = process.env.PLACEHOLDERS === '1';

const U = {
  en: { photo: 'Photo', logo: '[Partner logo]', draft: 'Draft for the President to approve or rewrite. It stays off the public site until then.', president: 'President, Oxford Saudi Society', name: '[Name]', provisional: 'Provisional' },
  ar: { photo: 'صورة', logo: '[شعار الشريك]', draft: 'مسودة يعتمدها الرئيس أو يعيد كتابتها، ولا تظهر في الموقع المنشور قبل ذلك.', president: 'رئيس الجمعية السعودية في أكسفورد', name: '[الاسم]', provisional: 'موعد مبدئي' },
};
const BUST = '<svg class="bust" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="46" r="22"/><path d="M14 120c0-28 20-44 46-44s46 16 46 44z"/></svg>';

/* a labelled photo slot, drawn in brand colours until a real photo is supplied */
const slot = (caption, lang) => `<div class="slot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2.5h6L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg><span>[${esc(U[lang].photo)}: ${esc(caption)}]</span></div>`;

function photo(p, lang) {
  const cap = L(p.caption, lang);
  return `<figure class="shot ${p.shape === 'wide' || p.shape === 'tall' ? p.shape : ''}">${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(cap)}" loading="lazy" decoding="async"><figcaption>${esc(cap)}</figcaption>` : slot(cap, lang)}</figure>`;
}
const shots = (list) => list.filter((p) => p.photo || SHOW);
const gallery = (list, lang) => shots(list).map((p) => photo(p, lang)).join('');
const SHAPES = ['wide', 'tall', '', '', '', '']; // six photos that fill the home mosaic exactly
const galleryHome = (list, lang) => { const six = shots(list).slice(0, 6); return six.length < 6 ? '' : six.map((p, i) => photo(Object.assign({}, p, { shape: SHAPES[i] }), lang)).join(''); };

const partners = (list, lang) => list.filter((p) => p.name || SHOW).map((p) => {
  const inner = p.logo ? `<img src="${esc(p.logo)}" alt="${esc(p.name)}" loading="lazy">` : (p.name ? `<b>${esc(p.name)}</b>` : `<span class="ph">${esc(U[lang].logo)}</span>`);
  return `<li>${/^https:\/\//.test(p.url || '') ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${inner}</a>` : inner}</li>`;
}).join('');

function welcome(w, lang) {
  if (!L(w.text, lang) || !((w.approved && w.name) || SHOW)) return ''; // published only once the President has approved it and signed it
  const text = L(w.text, lang), name = (lang === 'ar' && w.nameAr) || w.name;
  return `<div class="portrait">${w.photo ? `<img src="${esc(w.photo)}" alt="${esc(name)}">` : BUST}</div>
      <div>${w.approved ? '' : `<p class="todo">${esc(U[lang].draft)}</p>`}<p class="welcome-text">${esc(text)}</p>
      <p class="welcome-by"><b>${name ? esc(name) : `<span class="ph">${esc(U[lang].name)}</span>`}</b><br>${esc(U[lang].president)}</p></div>`;
}

const guide = (faq, lang, href) => faq.sections.map((s) => `<li><a href="${href}#faq-${esc(s.id)}"><span>${esc(L(s.title, lang))}</span><b>${num(s.items.length, lang)}</b></a></li>`).join('');

/* home: the year ahead as a strip of frames; the script opens the frame you point at */
const upcoming = (events, lang, urlFor) => events.filter((e) => e.start > new Date() && ['proposed', 'confirmed'].includes(e.eventStatus)).map((e, i) => {
  const f = (o) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', Object.assign({ timeZone: 'Europe/London' }, o)).format(e.start);
  const place = [f({ hour: '2-digit', minute: '2-digit', hour12: false }), e.venue ? L(e.venue.name, lang) : ''].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');
  return `<li class="up-item${i ? '' : ' on'}" data-slug="${esc(e.slug)}"><a href="${urlFor('event:' + e.slug, lang)}"><img src="${esc(e.image.thumb)}" srcset="${esc(e.image.thumb)} 440w, ${esc(e.image.web)} 1080w" sizes="(max-width:860px) 76vw, 480px" width="1080" height="1080" loading="lazy" alt=""><span class="cap"><b>${esc(L(e.title, lang))}</b><span><time datetime="${e.start.toISOString()}">${esc(f({ weekday: 'long', day: 'numeric', month: 'long' }))}</time><small>${esc(place)}</small></span><span class="go btn btn-s" aria-hidden="true">${lang === 'ar' ? 'التفاصيل' : 'Event details'}</span></span></a></li>`;
}).join('');

/* home: the committee as end credits, each name in both languages; partners join the roll once they are named */
function credits(term, lang, roleOf, partnerList) {
  const other = lang === 'ar' ? 'en' : 'ar', attr = (l) => `lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"`;
  const row = (label, name, alt) => `<dt>${esc(label)}</dt><dd class="lead-name">${name}</dd><dd class="other-name" ${attr(other)}>${alt}</dd>`;
  let last = null, h = '';
  ((term && term.members) || []).filter((m) => m.name).forEach((m) => {
    const r = roleOf(m.role), label = r ? L(r, lang) : (m.role || ''), en = esc(m.name), ar = esc(m.nameAr || '');
    if (last !== null && label !== last && r && r.cat !== 'exec') h += '<div class="gap"></div>';
    h += row(label === last ? '' : label, lang === 'ar' ? (ar || en) : en, lang === 'ar' ? (ar ? en : '') : ar);
    last = label;
  });
  const by = lang === 'ar' ? 'بالشراكة مع' : 'In partnership with', named = partnerList.filter((p) => p.name);
  if (named.length) h += '<div class="gap"></div>' + named.map((p, i) => row(i ? '' : by, esc(p.name), '')).join('');
  else if (SHOW) h += '<div class="gap"></div>' + row(by, `<span class="ph">${lang === 'ar' ? '[اسم الشريك]' : '[Partner name]'}</span>`, '');
  return h;
}

/* who took each photograph and under which licence */
const photoCredits = (list, lang) => list.map((p) => `<li><b>${esc(L(p.title, lang))}</b><span><bdi>${esc(p.by)}</bdi> · ${p.licenceUrl ? `<a href="${esc(p.licenceUrl)}" target="_blank" rel="license noopener"><bdi>${esc(p.licence)}</bdi></a>` : (lang === 'ar' ? 'ملكية عامة' : esc(p.licence))} · <a href="${esc(p.source)}" target="_blank" rel="noopener">${lang === 'ar' ? 'المصدر' : 'Source'}</a></span></li>`).join('');

module.exports = { SHOW, galleryHome, shots, BUST, slot, gallery, partners, welcome, guide, upcoming, credits, photoCredits, num };
