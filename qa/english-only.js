/* The English-only site (settings.arabic off): no Arabic on any page, no language buttons, old /ar/ addresses still work,
   the committee cards and the two community sections are there. Run against qa/dev-server.mjs on a build without ARABIC=1. */
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8788';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const stories = require('../build/news.js').load(), rows = stories.length + 2; // two labelled examples follow the real stories
  const pages = ['/', '/about/', '/events/', '/past-events/', '/gallery/', '/news/', ...stories.map((s) => `/news/${s.slug}/`), '/events/eid-al-fitr-celebration/', '/community/', '/committees/', '/ideas/', '/join/', '/partners/', '/contact/', '/faq/', '/photo-credits/', '/privacy/', '/terms/', '/account/', '/t/not-a-ticket', '/admin/events/', '/404.html'];
  for (const [w, h] of [[1280, 800], [360, 740]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    for (const u of pages) {
      await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForTimeout(250);
      const m = await p.evaluate(() => { document.querySelectorAll('.faq-a').forEach((x) => x.remove()); return { ar: (/.{0,20}[\u0600-\u06FF].{0,20}/.exec(document.body.innerText) || [''])[0], btn: document.querySelectorAll('.lang, #ar').length, lang: document.documentElement.lang, wide: document.documentElement.scrollWidth - innerWidth }; });
      ok(!m.ar, `${w}${u} shows Arabic: ${m.ar}`); ok(!m.btn, `${w}${u} still has language buttons`); ok(m.lang === 'en', `${w}${u} lang`); ok(m.wide <= 1, `${w}${u} is ${m.wide}px too wide`);
    }
    ok(!errs.length, `${w} script errors: ${errs.join(' | ')}`);
    const menu = await p.goto(BASE + '/').then(() => p.evaluate(() => { const r = document.querySelector(innerWidth <= 760 ? 'header .menu' : 'header nav.main').getBoundingClientRect(); return innerWidth - r.right; }));
    ok(menu < 80, `${w} the menu should sit at the right edge, ${menu}px away`);
  }
  const p = await b.newPage();
  for (const w of [1280, 1101, 1100, 978, 820, 768, 390]) { // the tabs stay in one row on everything wider than a phone
    await p.setViewportSize({ width: w, height: 800 }); await p.goto(BASE + '/');
    const t = await p.evaluate(() => { const on = (s) => getComputedStyle(document.querySelector(s)).display !== 'none', all = [...document.querySelectorAll('nav.main a')], a = all.map((x) => x.getBoundingClientRect()).filter((r) => r.width), gone = all.filter((x) => !x.getBoundingClientRect().width).map((x) => x.innerText.trim() || x.textContent.trim()).join(); return { row: on('nav.main'), menu: on('.menu'), bottom: on('.tabbar'), one: a.every((r) => r.top === a[0].top || Math.abs(r.top - a[0].top) < 2), clear: !!a.length && a[0].left >= document.querySelector('.brand').getBoundingClientRect().right, gone }; });
    ok(w > 760 ? t.row && !t.menu && !t.bottom && t.one && t.clear && t.gone === (w > 1100 ? '' : 'Ideas') : !t.row && t.menu && t.bottom, `${w} tabs: ${JSON.stringify(t)}`);
  }
  await p.setViewportSize({ width: 1280, height: 720 });
  for (const [from, to] of [['/ar', '/'], ['/ar/', '/'], ['/ar/events/eid-al-fitr-celebration/', '/events/eid-al-fitr-celebration/'], ['/ar/join/?type=mailing', '/join/?type=mailing']]) { await p.goto(BASE + from); ok(p.url() === BASE + to, `${from} opens ${p.url()}`); }
  // the sitting committee: the management committee, then everyone who supports it; volunteers are on About only
  for (const [u, h, card, nm, rl, more] of [['/about/', '#about-people h3', '#about-people .mates', '.mate b', '.mate > span', ['Volunteers']], ['/committees/', '.term.current .cat > .lbl', '.term.current .cat', '.nm', '.rl', []]]) {
    await p.goto(BASE + u); ok((await p.locator(h).allInnerTexts()).join() === ['Management Committee', 'Supporting Committee', ...more].join(), u + ' groups: Management Committee, Supporting Committee ' + more);
    const [lead, rest] = [p.locator(card).nth(0), p.locator(card).nth(1)];
    ok((await lead.locator(rl).allInnerTexts()).join() === 'President,Secretary,Treasurer,Senior Member', u + ' management: ' + (await lead.locator(nm).allInnerTexts()).join());
    const az = await rest.locator(nm).allInnerTexts(); ok(az.length === 7 && az.join() === [...az].sort((a, b) => a.localeCompare(b, 'en')).join() && (await rest.locator(rl).allInnerTexts()).filter(Boolean).length === 7, u + ' supporting, from A to Z, each with a title: ' + az.join());
  }
  await p.goto(BASE + '/about/'); ok((await p.locator('.mates').nth(2).locator('.mate b').allInnerTexts()).join() === 'Abdulaziz Alyousef,Meshari Alhumayyd' && await p.locator('.mates').nth(2).locator('img').count() === 2, 'the volunteers, with their photos'); ok(await p.locator('.mate').count() === await p.locator('.mate .face').count() && await p.locator('.mate b .ph').count() === 0, 'no empty positions, each with a portrait space');
  await p.goto(BASE + '/contact/'); for (const l of ['.fsocial', '.social-list']) ok(await p.locator(l + ' a').allInnerTexts().then((t) => t.join()) === 'Instagram,X', l + ' lists the two accounts the Society has');
  await p.goto(BASE + '/about/'); ok(await p.locator('.welcome-by b').innerText() === 'Hassan Bucklain' && await p.locator('.welcome .portrait img').count() === 1, 'the President’s statement is signed, with a portrait');
  await p.goto(BASE + '/events/'); ok(await p.locator('.evc[data-slug="winter-welcome-first-society-meeting"]').count() === 0, 'a proposal whose date passed unconfirmed is not listed');
  for (const u of ['/', '/about/']) { await p.goto(BASE + u); ok(await p.evaluate(() => [...document.querySelectorAll('.face,.av,.portrait')].every((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && Math.abs(r.width - r.height) < 1 && getComputedStyle(e).borderRadius === '50%'; })), u + ' personal photos are circles'); }
  await p.goto(BASE + '/'); ok(await p.locator('.mate').count() === 0, 'the committee is on the About page, not the home page');
  ok(await p.locator('.home-news .nw-list > li').count() === Math.min(3, rows) && await p.locator('.home-news a.more').getAttribute('href') === '/news/', 'home: the newest stories, with a link to all of them');
  await p.locator('.home-news .nw-list a').first().click(); ok(p.url().includes('/news/' + stories[0].slug + '/'), 'the first headline on the home page is the newest story'); await p.goto(BASE + '/');
  ok(await p.locator('.flags img').count() === 1 && await p.evaluate(() => [...document.querySelectorAll('.flags')].every((f) => f.children.length === 1 && f.firstChild.naturalWidth)), 'one joined flag in each place');
  ok((await p.locator('main h2').allInnerTexts()).filter((x) => /Become a member|New to Oxford|Moments together/.test(x)).length === 0, 'home: membership, guide and photos have their own pages');
  await p.goto(BASE + '/past-events/'); ok(await p.locator('.pe').count() === 15 && await p.locator('.pe-talks li').count() === 5, 'past events: fifteen cards, five talks');
  for (const u of ['/past-events/', '/gallery/']) { await p.goto(BASE + u); const lost = await p.evaluate(async () => { const all = [...document.images]; all.forEach((i) => { i.loading = 'eager'; }); await Promise.all(all.map((i) => i.decode().catch(() => {}))); return all.filter((i) => !i.naturalWidth).map((i) => i.src); }); ok(!lost.length, u + ' photos missing: ' + lost); }
  await p.goto(BASE + '/');
  ok((await p.locator('nav.main a').allInnerTexts()).join() === 'Home,About,Events,News,Community,Student guide,Ideas,Join', 'News and Ideas are both in the top menu');
  await p.goto(BASE + '/news/'); ok(await p.locator('.nw-list > li').count() === rows && await p.locator('.nw-list a').count() === stories.length && await p.locator('.chip').count() === 0, 'news: one plain list, every story and two examples');
  await p.locator('.nw-list a').first().click(); ok(/\/news\/[a-z0-9-]+\/$/.test(p.url()) && await p.locator('.nw-text p').count() > 0 && await p.locator('nav.main a.on').innerText() === 'News', 'a headline opens its story');
  await p.goto(BASE + '/community/'); ok((await p.locator('.dir-band h2').allInnerTexts()).join() === 'Current students,Alumni', 'community sections');
  await p.goto(BASE + '/join/'); ok(await p.locator('#f-name-ar').count() === 0, 'no Arabic name field'); ok(await p.locator('[data-f="name"]').count() === 1, 'name field stays');
  console.log(`${n} checks, ${bad} failures`); await b.close(); process.exit(bad ? 1 : 0);
})();
