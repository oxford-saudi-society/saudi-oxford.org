// The measurable part of the photo standards in CLAUDE.md: format, size, name, hidden data and words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const { webp } = createRequire(import.meta.url)('../build/pictures.js');
const src = path.join(import.meta.dirname, '../src');
const read = (f) => JSON.parse(fs.readFileSync(path.join(src, 'content', f), 'utf8'));
const past = read('past-events.json'), gallery = read('gallery.json').photos.filter((p) => p.photo);
const files = fs.readdirSync(path.join(src, 'assets/photos'), { recursive: true }).filter((f) => /\.\w+$/.test(f) && !path.basename(f).startsWith('.'));

test('every website photo is a WebP of a sensible size', () => {
  for (const f of files) {
    const full = path.join(src, 'assets/photos', f), kb = fs.statSync(full).size / 1024, size = webp(full);
    assert.match(path.basename(f), /^[a-z0-9]+(-[a-z0-9]+)*\.webp$/, `${f}: lower-case words joined by hyphens, .webp`);
    assert.ok(size, `${f}: not a WebP photo`);
    assert.ok(size.width <= 1920, `${f}: ${size.width}px wide, 1920 is the most`);
    assert.ok(kb <= (size.width > 1200 ? 600 : 350), `${f}: ${Math.round(kb)} KB is too large`);
  }
});

test('event photos keep the shared shapes, carry a smaller copy and no hidden data', () => {
  const recipes = JSON.parse(fs.readFileSync(path.join(src, '../tools/photos.json'), 'utf8'));
  const shapes = { banner: [4 / 3, 1920, 960], card: [4 / 3, 1200, 640], tall: [3 / 4, 960, 480], square: [1, 1080, 440] };
  assert.equal(files.filter((f) => f.startsWith('past')).length, recipes.length * 2, 'tools/photos.json lists every photo in photos/past');
  for (const r of recipes) for (const [i, end] of [[1, ''], [2, `-${shapes[r.shape][2]}`]]) {
    const s = webp(path.join(src, `assets/photos/past/${r.name}${end}.webp`));
    assert.ok(Math.abs(s.width / s.height - shapes[r.shape][0]) < .01, `${r.name}${end}: wrong shape`);
    const want = shapes[r.shape][i]; // the large copy may be a little under when the original is small
    assert.ok(s.width <= want && s.width >= want * (i === 1 ? .8 : 1), `${r.name}${end}: ${s.width}px wide, expected ${want}`);
    assert.equal(s.hidden, false, `${r.name}${end}: hidden data left in the file`);
    assert.match(r.name, /^20\d\d-\d\d-/, `${r.name}: starts with the year and month`);
  }
});

test('every event photo exists, is described, and appears once', () => {
  const shown = [...past.lead.photos, ...past.events];
  for (const p of [...shown, ...gallery]) assert.ok(fs.existsSync(path.join(src, p.photo)), `${p.photo} is missing`);
  for (const p of shown) for (const l of ['en', 'ar']) assert.ok(p.alt?.[l]?.length > 10 && !/^(photo|picture|image) of/i.test(p.alt[l]), `${p.photo}: needs a plain ${l} description`);
  for (const p of gallery) assert.ok(p.caption.en, `${p.photo}: needs a caption`);
  for (const list of [shown, gallery]) assert.equal(new Set(list.map((p) => p.photo)).size, list.length, 'the same photo appears twice on one page');
});

test('portraits are square, small and carry no hidden data, and every frame stays inside its picture', () => {
  const dir = path.join(src, 'assets/people');
  for (const f of fs.readdirSync(dir).filter((x) => !x.startsWith('.'))) {
    const full = path.join(dir, f), size = webp(full), raw = fs.readFileSync(full).toString('latin1');
    assert.match(f, /^[a-z]+(-[a-z]+)*-\d{4}-\d{2}\.webp$/, `${f}: named by role and year, without the person's name`);
    assert.ok(size && size.width === size.height, `${f}: must be square`);
    assert.ok(fs.statSync(full).size <= 350 * 1024 && !raw.includes('EXIF') && !raw.includes('XMP '), `${f}: too large, or has hidden data`);
  }
  for (const [code, [left, top, side]] of Object.entries(read('portrait-frames.json'))) {
    assert.match(code, /^[0-9a-f]{8}$/); assert.ok(left >= 0 && top >= 0 && side > 0 && left + side <= 1.002, `${code}: the frame leaves the picture`);
  }
});
