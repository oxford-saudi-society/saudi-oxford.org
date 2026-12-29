'use strict';
/* Data-driven blocks of the public pages: placeholders, portraits, photo grid, partners, the guide index and the year ahead.
   Every placeholder disappears by itself once the committee fills in the matching field in the website editor. */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PIC = require('./pictures.js');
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
  return `<figure class="shot ${p.shape === 'wide' || p.shape === 'tall' ? p.shape : ''}">${p.photo ? `${PIC.img(p.photo, L(p.alt, lang) || cap, p.shape === 'wide' ? '(max-width:860px) 100vw, 50vw' : '(max-width:860px) 50vw, 25vw', /^\d+% \d+%$/.test(p.focus || '') ? `loading="lazy" decoding="async" style="object-position:${p.focus}"` : '')}<figcaption>${esc(cap)}</figcaption>` : slot(cap, lang)}</figure>`;
}
const shots = (list) => list.filter((p) => p.photo || SHOW);
const gallery = (list, lang) => shots(list).map((p) => photo(p, lang)).join('');

/* past events: one told at length, the rest as cards, then the talks and courses as a list */
const KINDS = { talk: { en: 'Talk', ar: 'لقاء' }, celebration: { en: 'Celebration', ar: 'احتفال' }, culture: { en: 'Culture', ar: 'ثقافة' }, workshop: { en: 'Workshop', ar: 'ورشة' }, social: { en: 'Social', ar: 'لقاء اجتماعي' } };
const whenWhere = (e, lang) => `<p class="pe-when">${esc(L(e.when, lang))}${e.place ? ` · ${esc(L(e.place, lang))}` : ''}</p>`;
const kind = (e, lang) => `<p class="pe-kind">${esc(L(KINDS[e.kind], lang))}</p>`;
const pastLead = (e, lang) => `<div class="pe-copy">${kind(e, lang)}<h2 class="big-h">${esc(L(e.title, lang))}</h2><p class="lede">${esc(L(e.text, lang))}</p>${whenWhere(e, lang)}</div>
      <div class="pe-mosaic">${e.photos.map((p, i) => PIC.img(p.photo, L(p.alt, lang), i ? '(max-width:860px) 40vw, 22vw' : '(max-width:860px) 60vw, 33vw')).join('')}</div>`;
const pastCards = (list, lang) => list.map((e) => `<li class="pe"><div class="pe-img">${PIC.img(e.photo, L(e.alt, lang), '(max-width:640px) 100vw, (max-width:1000px) 50vw, 33vw')}</div>${kind(e, lang)}<h3>${esc(L(e.title, lang))}</h3>${whenWhere(e, lang)}<p>${esc(L(e.text, lang))}</p></li>`).join('');
const pastTalks = (list, lang) => list.map((e) => `<li><b>${esc(L(e.title, lang))}</b><span>${esc(L(e.detail, lang))}</span><span class="pe-date">${esc(L(e.when, lang))}</span></li>`).join('');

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


/* home: the year ahead as a strip of frames; the script opens the frame you point at */
const upcoming = (events, lang, urlFor) => events.filter((e) => e.start > new Date() && ['proposed', 'confirmed'].includes(e.eventStatus)).map((e, i) => {
  const f = (o) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', Object.assign({ timeZone: 'Europe/London' }, o)).format(e.start);
  const place = [f({ hour: '2-digit', minute: '2-digit', hour12: false }), e.venue ? L(e.venue.name, lang) : ''].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');
  return `<li class="up-item${i ? '' : ' on'}" data-slug="${esc(e.slug)}"><a href="${urlFor('event:' + e.slug, lang)}"><img src="${esc(e.image.thumb)}" srcset="${esc(e.image.thumb)} 440w, ${esc(e.image.web)} 1080w" sizes="(max-width:860px) 76vw, 480px" width="1080" height="1080" loading="lazy" alt=""><span class="cap"><b>${esc(L(e.title, lang))}</b><span><time datetime="${e.start.toISOString()}">${esc(f({ weekday: 'long', day: 'numeric', month: 'long' }))}</time><small>${esc(place)}</small></span><span class="go btn btn-s" aria-hidden="true">${lang === 'ar' ? 'التفاصيل' : 'Event details'}</span></span></a></li>`;
}).join('');

/* whose portrait space this is, for a picture sent through the members' form; see memberPictures in site.js */
const who = (m) => ` data-who="${esc(m.name)}"`;

/* the sitting committee: who manages the Society, who supports them, and the volunteers */
const MANAGEMENT = ['president', 'vice-president', 'secretary', 'treasurer', 'senior-member'];
const manages = (m) => MANAGEMENT.includes(m.role);
const committeeGroups = (members, lang) => [[lang === 'ar' ? 'اللجنة الإدارية' : 'Management Committee', members.filter(manages)], [lang === 'ar' ? 'اللجنة المساندة' : 'Supporting Committee', members.filter((m) => !manages(m) && m.role !== 'volunteer')], [lang === 'ar' ? 'المتطوعون' : 'Volunteers', members.filter((m) => m.role === 'volunteer')]];

/* about: the committee, each with a portrait (a silhouette until there is a photo); partners are named underneath once there are any */
function team(term, lang, roleOf, partnerList) {
  const members = ((term && term.members) || []).filter((m) => m.name || SHOW);
  const card = (m) => {
    const name = (lang === 'ar' && m.nameAr) || m.name;
    return `<li class="mate"${m.photo ? '' : who(m)}><div class="face">${m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy">` : BUST + (SHOW ? `<span class="ph">[${esc(U[lang].photo)}]</span>` : '')}</div><b>${name ? esc(name) : `<span class="ph">${esc(U[lang].name)}</span>`}</b>${m.role === 'volunteer' ? '' : `<span>${esc(L(roleOf(m.role), lang) || m.role)}</span>`}</li>`;
  };
  const named = partnerList.filter((p) => p.name).map((p) => esc(p.name));
  const by = named.length ? named.join(' · ') : SHOW ? `<span class="ph">${lang === 'ar' ? '[اسم الشريك]' : '[Partner name]'}</span>` : '';
  return committeeGroups(members, lang).map(([title, list]) => (list.length ? `<h3>${title}</h3><ul class="mates${list.length % 5 === 1 || list.length === 4 ? ' four' : ''}">${list.map(card).join('')}</ul>` : '')).join('') + (by ? `<p class="with">${lang === 'ar' ? 'بالشراكة مع' : 'In partnership with'} <b>${by}</b></p>` : '');
}

/* community: one section for current students, one for alumni; name, degree, LinkedIn */
const GROUPS = ['student', 'alumni'];
function directory(people, group, lang, linkedinUrl) {
  const D = { en: { degree: '[Degree]', li: 'LinkedIn', liPh: '[LinkedIn link]', on: 'on LinkedIn', none: 'Nobody is listed here yet. You could be the first.' }, ar: { degree: '[الدرجة العلمية]', li: 'لينكدإن', liPh: '[رابط لينكدإن]', on: 'على لينكدإن', none: 'لا أحد في هذا القسم بعد. كن أول اسم فيه.' } }[lang];
  const list = people.filter((p) => p.group === group);
  if (!list.length && SHOW) return Array(3).fill(`<li class="pcard blank"><b class="nm"><span class="ph">${esc(U[lang].name)}</span></b><span class="deg"><span class="ph">${esc(D.degree)}</span></span><span class="li"><span class="ph">${esc(D.liPh)}</span></span></li>`).join('');
  if (!list.length) return `<li class="none">${esc(D.none)}</li>`;
  return list.map((p) => {
    const deg = L(p.degree, lang), url = linkedinUrl(p.linkedin);
    return `<li class="pcard" data-search="${esc([p.name, deg].join(' ').toLowerCase())}"><b class="nm" dir="auto">${esc(p.name)}</b>${deg ? `<span class="deg" dir="auto">${esc(deg)}</span>` : ''}${url ? `<a class="li" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(p.name + ' ' + D.on)}">${esc(D.li)}</a>` : ''}</li>`;
  }).join('');
}

/* who took each photograph and under which licence */
const photoCredits = (list, lang) => list.map((p) => `<li><b>${esc(L(p.title, lang))}</b><span><bdi>${esc(p.by)}</bdi> · ${p.licenceUrl ? `<a href="${esc(p.licenceUrl)}" target="_blank" rel="license noopener"><bdi>${esc(p.licence)}</bdi></a>` : esc(lang === 'ar' && p.licence === 'Public domain' ? 'ملكية عامة' : L(p.licence, lang))} · <a href="${esc(p.source)}" target="_blank" rel="noopener">${lang === 'ar' ? 'المصدر' : 'Source'}</a></span></li>`).join('');

module.exports = { SHOW, pastLead, pastCards, pastTalks, shots, BUST, slot, gallery, partners, welcome, upcoming, manages, committeeGroups, team, who, GROUPS, directory, photoCredits, num };
