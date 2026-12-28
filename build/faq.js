'use strict';
/* FAQ: renders src/content/faq.json as one page per language — topic navigation, search box,
   accordion questions with official references, deep links (#question-id). */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = (o, lang) => (o && typeof o === 'object') ? (o[lang] || o.en || '') : (o || '');

const PAY_CLOSED = {
  en: 'Payments are not open yet, so there is nothing to pay now. You can still apply and get your membership number, and we will email you when payments open. Until then, please do not send money to anyone who asks for it in the Society’s name. If the committee gave you a discount or exemption code, enter it on the form before you send it.',
  ar: 'لم يُفتح باب الدفع بعد، فلا يلزمك دفع شيء الآن. يمكنك التقديم والحصول على رقم عضويتك، وسنراسلك عند فتح باب الدفع. وحتى ذلك الحين يرجى عدم إرسال أي مبلغ لمن يطلبه باسم الجمعية. إن زوّدتك اللجنة برمز خصم أو إعفاء فأدخله في النموذج قبل الإرسال.',
};
function load() {
  const p = path.join(SRC, 'content/faq.json');
  if (!fs.existsSync(p)) return { sections: [] };
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  d.sections = (d.sections || []).filter((s) => s && s.items && s.items.length);
  // while payments are frozen, the answer in faq.json waits and this one is shown
  if (JSON.parse(fs.readFileSync(path.join(SRC, 'content/settings.json'), 'utf8')).paymentsOpen !== true) d.sections.forEach((s) => s.items.forEach((it) => { if (it.id === 'pay-fee') it.a = PAY_CLOSED; }));
  return d;
}

/* Minimal inline markup in answers: [text](url) links and paragraph breaks. Everything else is escaped. */
function inline(text) {
  const parts = String(text || '').split(/\n{2,}/);
  return parts.map((p) => '<p>' + esc(p).replace(/\[([^\]]+)\]\((#[a-z0-9-]+|https?:\/\/[^\s)]+)\)/g, (m, t, u) => `<a href="${u}"${u.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`) + '</p>').join('');
}
const searchText = (it) => (L(it.q, 'en') + ' ' + L(it.q, 'ar') + ' ' + L(it.a, 'en') + ' ' + L(it.a, 'ar')).toLowerCase();

const UI = {
  en: { eyebrow: 'Help & guidance', h1: 'The student guide to Oxford', alt: 'الأسئلة الشائعة', search: 'Search the questions', ph: 'Search, e.g. Safir, housing, GP…', topics: 'Topics', expand: 'Expand all', collapse: 'Collapse all', count: (n) => `${n} question${n === 1 ? '' : 's'}`, refs: 'Official references', none: 'No questions match your search.', clear: 'Clear search', reviewed: 'Last reviewed', note: 'Procedures change; the linked providers are the authority. Tell us if something is out of date.', askH: 'Still have a question?', askP: 'Email the committee or raise it on the ideas board; useful answers are added here.', email: 'Email the committee', ideas: 'Ideas board', copy: 'Copy link', copied: 'Copied' },
  ar: { eyebrow: 'المساعدة والإرشاد', h1: 'دليل الطالب في أكسفورد', search: 'ابحث في الأسئلة', ph: 'ابحث مثلًا: سفير، السكن، طبيب الأسرة…', topics: 'الموضوعات', expand: 'فتح الكل', collapse: 'طيّ الكل', count: (n) => `${new Intl.NumberFormat('ar-SA-u-nu-arab').format(n)} ${n === 1 ? 'سؤال' : n === 2 ? 'سؤالان' : n <= 10 ? 'أسئلة' : 'سؤالًا'}`, refs: 'مراجع رسمية', none: 'لا توجد أسئلة مطابقة لبحثك.', clear: 'مسح البحث', reviewed: 'آخر مراجعة', note: 'تتغيّر الإجراءات؛ والمرجع هو المواقع الرسمية المرتبطة. أخبرنا إن وجدت معلومة قديمة.', askH: 'لديك سؤال آخر؟', askP: 'راسل اللجنة أو اطرحه في لوحة الأفكار، وتُضاف الإجابات المفيدة هنا.', email: 'راسل اللجنة', ideas: 'لوحة الأفكار', copy: 'نسخ الرابط', copied: 'تم النسخ' },
};

function pageHtml(data, lang, urlFor, settings) {
  const u = UI[lang];
  const secs = data.sections;
  const total = secs.reduce((n, s) => n + s.items.length, 0);
  const reviewed = data.updated ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }).format(new Date(data.updated + 'T12:00:00Z')) : '';
  const hero = `
  <section class="band head on-navy faq-head">
    <div class="head-img"><img src="/assets/photos/parks-autumn.webp" srcset="/assets/photos/parks-autumn-960.webp 960w, /assets/photos/parks-autumn.webp 1920w" sizes="100vw" width="1920" height="1440" alt="" style="object-position:50% 45%"></div>
    <div class="wrap">
      <div class="sec-head">
        <h1>${esc(u.h1)}</h1>
        <p class="lede">${esc(L(data.intro, lang))}</p>
      </div>
      <div class="faq-tools" role="search">
        <div class="f faq-q"><label class="lbl" for="faq-q">${esc(u.search)}</label><input id="faq-q" type="search" autocomplete="off" placeholder="${esc(u.ph)}"></div>
        <p class="faq-count" id="faq-count" aria-live="polite">${esc(u.count(total))}</p>
        <button type="button" class="lnk faq-toggle" id="faq-toggle" data-expand="${esc(u.expand)}" data-collapse="${esc(u.collapse)}" aria-pressed="false">${esc(u.expand)}</button>
      </div>
      <nav class="faq-nav" aria-label="${esc(u.topics)}"><ul>${secs.map((s) => `<li><a class="chip" href="#faq-${esc(s.id)}" data-sec="${esc(s.id)}">${esc(L(s.title, lang))}<span class="n">${esc(new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en-GB').format(s.items.length))}</span></a></li>`).join('')}</ul></nav>
    </div>
  </section>`;
  const body = `
  <section class="band faq-body">
    <div class="wrap">
      ${secs.map((s) => `
      <section class="faq-sec" id="faq-${esc(s.id)}" data-sec="${esc(s.id)}">
        <h2 class="faq-sec-title"><span>${esc(L(s.title, lang))}</span><small class="faq-sec-n" data-n="${s.items.length}">${esc(u.count(s.items.length))}</small></h2>
        <div class="faq-list">
          ${s.items.map((it) => `
          <details class="faq-item" id="${esc(it.id)}" data-search="${esc(searchText(it))}">
            <summary><span class="faq-qt">${esc(L(it.q, lang))}</span></summary>
            <div class="faq-a">${inline(L(it.a, lang))}${it.refs && it.refs.length ? `<p class="faq-refs"><span class="faq-refs-l">${esc(u.refs)}:</span> ${it.refs.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener" dir="${lang === 'ar' && r.labelAr ? 'rtl' : 'ltr'}">${esc(lang === 'ar' && r.labelAr ? r.labelAr : r.label)}</a>`).join(' <span class="dot">·</span> ')}</p>` : ''}<button type="button" class="lnk faq-copy" data-copied="${esc(u.copied)}">${esc(u.copy)}</button></div>
          </details>`).join('')}
        </div>
      </section>`).join('')}
      <div class="dir-empty" id="faq-empty" hidden><p>${esc(u.none)}</p><button type="button" class="btn btn-s" id="faq-clear">${esc(u.clear)}</button></div>
      <div class="faq-foot">
        <div class="card tinted faq-ask"><h2>${esc(u.askH)}</h2><p>${esc(u.askP)}</p><div class="rowc">${settings.email ? `<a class="btn btn-p" href="mailto:${esc(settings.email)}">${esc(u.email)}</a>` : ''}<a class="btn btn-s" href="${urlFor('ideas', lang)}">${esc(u.ideas)}</a></div></div>
        <p class="faq-note">${reviewed ? `<b>${esc(u.reviewed)}:</b> ${esc(reviewed)}. ` : ''}${esc(u.note)}</p>
      </div>
    </div>
  </section>`;
  return hero + body;
}

module.exports = { load, pageHtml, inline, UI };
