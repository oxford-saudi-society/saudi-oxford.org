/* The English-only site (settings.arabic off): no Arabic on any page, no language buttons, old /ar/ addresses still work,
   the committee cards and the two community sections are there. Run against qa/dev-server.mjs on a build without ARABIC=1. */
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pages = ['/', '/about/', '/events/', '/past-events/', '/gallery/', '/news/', '/news/ten-years-of-gatherings/', '/events/eid-al-fitr-celebration/', '/community/', '/committees/', '/ideas/', '/join/', '/partners/', '/contact/', '/faq/', '/photo-credits/', '/privacy/', '/terms/', '/account/', '/t/not-a-ticket', '/admin/events/', '/404.html'];
  for (const [w, h] of [[1280, 800], [360, 740]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    for (const u of pages) {
      await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForTimeout(250);
      const m = await p.evaluate(() => { document.querySelectorAll('.faq-a').forEach((x) => x.remove()); return { ar: (/.{0,20}[\u0600-\u06FF].{0,20}/.exec(document.body.innerText) || [''])[0], btn: document.querySelectorAll('.lang, #ar').length, lang: document.documentElement.lang, wide: document.documentElement.scrollWidth - innerWidth }; });
      ok(!m.ar, `${w}${u} shows Arabic: ${m.ar}`); ok(!m.btn, `${w}${u} still has language buttons`); ok(m.lang === 'en', `${w}${u} lang`); ok(m.wide <= 1, `${w}${u} is ${m.wide}px too wide`);
    }
    ok(!errs.length, `${w} script errors: ${errs.join(' | ')}`);
    const menu = await p.goto(BASE + '/').then(() => p.evaluate(() => { const r = document.querySelector(innerWidth < 1000 ? 'header .menu' : 'header nav.main').getBoundingClientRect(); return innerWidth - r.right; }));
    ok(menu < 80, `${w} the menu should sit at the right edge, ${menu}px away`);
  }
  const p = await b.newPage();
  for (const [from, to] of [['/ar', '/'], ['/ar/', '/'], ['/ar/events/eid-al-fitr-celebration/', '/events/eid-al-fitr-celebration/'], ['/ar/join/?type=mailing', '/join/?type=mailing']]) { await p.goto(BASE + from); ok(p.url() === BASE + to, `${from} opens ${p.url()}`); }
  await p.goto(BASE + '/'); ok(await p.locator('.mate').count() === 11 && await p.locator('.mate .face').count() === 11, 'eleven committee cards, each with a portrait space');
  const az = await p.locator('.mates:not(.leads) .mate b').allInnerTexts(); ok(az.length > 1 && az.join() === [...az].sort((a, b) => a.localeCompare(b, 'en')).join(), 'committee members from A to Z: ' + az.join());
  ok(await p.locator('.flags img').count() === 2 && await p.evaluate(() => [...document.querySelectorAll('.flags')].every((f) => f.children.length === 1 && f.firstChild.naturalWidth)), 'one joined flag in each place');
  ok(await p.locator('#home-gallery .shot img').count() === 6, 'six event photos on the home page');
  await p.goto(BASE + '/past-events/'); ok(await p.locator('.pe').count() === 15 && await p.locator('.pe-talks li').count() === 5, 'past events: fifteen cards, five talks');
  for (const u of ['/past-events/', '/gallery/']) { await p.goto(BASE + u); const lost = await p.evaluate(async () => { const all = [...document.images]; all.forEach((i) => { i.loading = 'eager'; }); await Promise.all(all.map((i) => i.decode().catch(() => {}))); return all.filter((i) => !i.naturalWidth).map((i) => i.src); }); ok(!lost.length, u + ' photos missing: ' + lost); }
  await p.goto(BASE + '/'); ok(await p.locator('.nw-lead a').count() === 1 && await p.locator('.nw-strip li').count() === 3 && await p.locator('.nw-strip').isVisible(), 'home: one large story and three more');
  ok((await p.locator('nav.main a').allInnerTexts()).join() === 'Home,About,Events,News,Community,Student guide,Join', 'News is in the top menu, Ideas is not');
  await p.goto(BASE + '/news/'); const kinds = () => p.locator('.nw-list > li:visible').evaluateAll((l) => l.map((x) => x.dataset.kind)); const every = await kinds();
  for (const k of ['society', 'achievement', 'opportunity']) { await p.locator(`.chip[data-kind="${k}"]`).click(); const got = await kinds(); ok(got.length > 0 && got.length < every.length && got.every((x) => x === k), `news filter ${k}: ${got}`); ok(await p.locator('.nw-chips [aria-pressed="true"]').count() === 1, 'one news filter is on'); }
  await p.locator('.chip[data-kind=""]').click(); ok((await kinds()).length === every.length, 'All shows every story again');
  await p.locator('.nw-list a').first().click(); ok(/\/news\/[a-z0-9-]+\/$/.test(p.url()) && await p.locator('.nw-text p').count() > 0 && await p.locator('nav.main a.on').innerText() === 'News', 'a headline opens its story');
  { const later = await b.newPage(); await later.clock.setFixedTime(new Date('2028-01-01')); await later.goto(BASE + '/'); ok(!await later.locator('.nw-strip').isVisible(), 'old news leaves the home page'); await later.close(); }
  await p.goto(BASE + '/community/'); ok((await p.locator('.dir-band h2').allInnerTexts()).join() === 'Current students,Alumni', 'community sections');
  await p.goto(BASE + '/join/'); ok(await p.locator('#f-name-ar').count() === 0, 'no Arabic name field'); ok(await p.locator('[data-f="name"]').count() === 1, 'name field stays');
  console.log(`${n} checks, ${bad} failures`); await b.close(); process.exit(bad ? 1 : 0);
})();
