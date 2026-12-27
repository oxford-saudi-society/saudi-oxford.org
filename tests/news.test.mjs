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
const story = (o) => ({ slug: 'a-story', date: '2027-01-02', kind: 'society', title: { en: 'A story' }, summary: { en: 'What happened.' }, text: { en: 'One.\n\nTwo.' }, ...o });

test('every story file is complete, named after its link and has its photo', () => {
  for (const f of fs.readdirSync(path.join(src, 'content/news')).filter((x) => x.endsWith('.json'))) {
    const s = JSON.parse(fs.readFileSync(path.join(src, 'content/news', f), 'utf8'));
    assert.equal(NEWS.problem(s), '', f);
    assert.equal(f, s.slug + '.json');
    if (s.photo) assert.ok(fs.existsSync(path.join(src, s.photo)), `${f}: ${s.photo} is missing`);
  }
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

test('the published site shows News only once there are enough stories', () => {
  assert.equal(NEWS.isLive(Array(NEWS.MIN - 1), false), false);
  assert.equal(NEWS.isLive(Array(NEWS.MIN), false), true);
  assert.equal(NEWS.isLive([], true), true);
});

test('story text is escaped and only safe links become buttons', () => {
  const html = (o) => NEWS.storyHtml(story(o), 'en', urlFor, []);
  assert.ok(!html({ title: { en: '<img onerror=x>' }, text: { en: '<script>x</script>' } }).match(/<script|<img/));
  assert.equal((html({}).match(/<p>/g) || []).length, 2);
  for (const url of ['javascript:alert(1)', '//evil.example', 'http://plain.example']) assert.ok(!html({ link: { url, label: { en: 'Go' } } }).includes('nw-link'), url);
  assert.match(html({ link: { url: 'https://example.org/', label: { en: 'Go' } } }), /target="_blank" rel="noopener"/);
});
