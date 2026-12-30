// News: every story is complete, a broken one cannot take the site down, and the tab waits for enough stories.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const NEWS = createRequire(import.meta.url)('../build/news.js');
const src = path.join(import.meta.dirname, '../src');
const urlFor = (id) => '/' + id.replace(':', '/') + '/';
const story = (o) => ({ slug: 'a-story', date: '2027-01-02', title: { en: 'A story' }, summary: { en: 'What happened.' }, text: { en: 'One.\n\nTwo.' }, ...o });

test('every story file is complete, named after its link and has its photo', () => {
  for (const f of fs.readdirSync(path.join(src, 'content/news')).filter((x) => x.endsWith('.json'))) {
    const s = JSON.parse(fs.readFileSync(path.join(src, 'content/news', f), 'utf8'));
    assert.equal(NEWS.problem(s), '', f);
    assert.equal(f, s.slug + '.json');
    if (s.photo) assert.ok(fs.existsSync(path.join(src, s.photo)), `${f}: ${s.photo} is missing`);
  }
});

// the measurable part of the news standards in CLAUDE.md
function style(s) {
  const out = [], words = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length, { title, summary, caption, alt, photo, link, film } = s;
  const links = [...s.text.en.matchAll(/\[([^\[\]]+)\]\(([^()]*)\)/g)], text = { en: s.text.en.replace(/\[([^\[\]]+)\]\([^()]*\)/g, '$1') }; // the words a reader sees
  const need = (ok, what) => { if (!ok) out.push(what); };
  need(words(title.en) >= 5 && words(title.en) <= 10, `the headline has ${words(title.en)} words, not 5 to 10`);
  need(!/[.!]$/.test(title.en.trim()), 'the headline ends with a full stop or exclamation mark');
  need(words(summary.en) <= 30 && /[^.]\.$/.test(summary.en.trim()), `the summary has ${words(summary.en)} words, not one sentence of 30 at most`);
  const paras = text.en.split(/\n\s*\n/).filter((p) => p.trim());
  need(paras.length === 3, `the text has ${paras.length} paragraphs, not three`);
  need(words(text.en) >= 60 && words(text.en) <= 150, `the text has ${words(text.en)} words, not 60 to 150`);
  need(links.length <= 3 && links.every((l) => /^(https:\/\/[^/\s]+\/[^\s]+|\/[a-z].*)$/.test(l[2]) && !/^(click )?here$/i.test(l[1])), 'at most three links, each to an exact page');
  need(!/[[\]]|https?:/.test(text.en), 'a link in the text is not written as [words](https://address)');
  if (photo) { need(/\. Photo: \S/.test(caption?.en || ''), 'the caption needs a sentence and then "Photo: name"'); need(!/^(photo|picture|image) of/i.test(alt.en), 'the alt text starts with "Photo of"'); }
  const all = [title.en, summary.en, text.en, caption?.en, link?.label?.en, film?.label?.en].join(' ');
  need(!/!|#\w|\p{Extended_Pictographic}/u.test(all), 'an exclamation mark, hashtag or emoji');
  const hype = all.match(/\b(amazing|incredible|prestigious|world-class|proud|delighted|thrilled)\b/i); need(!hype, `a praise word: ${hype?.[0]}`);
  const loose = all.match(/\b(yesterday|recently|last (week|month))\b/i); need(!loose, `a date that goes stale: ${loose?.[0]}`);
  return out;
}
test('every story follows the news standards in CLAUDE.md', () => {
  const dir = path.join(src, 'content/news'), all = fs.readdirSync(dir).filter((x) => x.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  for (const s of all) assert.deepEqual(style(s), [], s.slug);
  const good = all.find((s) => s.slug === 'iet-hudswell-scholarship'); assert.ok(good, 'CLAUDE.md names this story as the model');
  const spoiled = { title: { en: 'Amazing news!' }, summary: { en: 'word '.repeat(31) }, text: { en: good.text.en + ' [here](https://example.org/)' }, caption: { en: 'A room' } };
  for (const [k, v] of Object.entries(spoiled)) assert.ok(style({ ...good, [k]: v }).length, `a bad ${k} is noticed`);
});

test('incomplete, repeated and unpublished stories are left out; the rest come newest first', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'news-')), warn = console.warn, said = [];
  const put = (f, o) => fs.writeFileSync(path.join(dir, f), typeof o === 'string' ? o : JSON.stringify(o));
  put('1.json', story({ slug: 'older', date: '2026-01-01' })); put('2.json', story({ slug: 'newer', date: '2027-03-01T00:00:00.000Z' }));
  put('3.json', story({ slug: 'newer' })); put('4.json', '{ not json'); put('5.json', story({ slug: 'no-date', date: '' }));
  put('6.json', story({ slug: 'draft', published: false })); put('7.json', story({ slug: 'no-alt', photo: '/assets/x.webp' })); put('8.json', story({ slug: 'Bad Link' }));
  console.warn = (m) => said.push(m);
  try { assert.deepEqual(NEWS.load(dir).map((s) => s.slug), ['newer', 'older']); } finally { console.warn = warn; fs.rmSync(dir, { recursive: true }); }
  assert.equal(said.length, 5);
});

test('the published site shows News as soon as there is a story', () => {
  assert.equal(NEWS.isLive([], false), false);
  assert.equal(NEWS.isLive([story({})], false), true);
  assert.equal(NEWS.isLive([], true), true);
});

test('story text is escaped and only safe links become buttons', () => {
  const html = (o) => NEWS.storyHtml(story(o), 'en', urlFor, []);
  assert.ok(!html({ title: { en: '<img onerror=x>' }, text: { en: '<script>x</script>' } }).match(/<script|<img/));
  assert.equal((html({}).match(/<p>/g) || []).length, 2);
  const inText = (t) => html({ text: { en: t } }).match(/<div class="nw-text">(.*)<\/div><\/article>/s)[1];
  assert.equal(inText('See [the page](https://example.org/a?b=1&c=2).'), '<p>See <a href="https://example.org/a?b=1&amp;c=2" target="_blank" rel="noopener">the page</a>.</p>');
  assert.equal(inText('See [events](/events/).'), '<p>See <a href="/events/">events</a>.</p>');
  for (const t of ['[x](javascript:alert(1))', '[x](//evil.example)', '[x](http://plain.example)', '[x](https://e.example/"onclick=y)', '[<img>](https://e.example/)']) assert.ok(!/<a [^>]*(javascript|evil|plain|" ?onclick)|<img/.test(inText(t)), t);
  for (const url of ['javascript:alert(1)', '//evil.example', 'http://plain.example']) assert.ok(!html({ link: { url, label: { en: 'Go' } } }).includes('nw-link'), url);
  assert.equal((html({ link: { url: 'https://example.org/', label: { en: 'Read' } }, film: { url: 'https://example.org/film', label: { en: 'Watch' } } }).match(/class="btn /g) || []).length, 2);
  assert.match(html({ link: { url: 'https://example.org/', label: { en: 'Go' } } }), /target="_blank" rel="noopener"/);
});
