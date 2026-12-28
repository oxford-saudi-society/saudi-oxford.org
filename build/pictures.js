'use strict';
/* Reads a WebP photo's size from its first bytes, and writes an <img> that offers the smaller copy saved beside it (name-640.webp). */
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function webp(file) {
  const b = fs.readFileSync(file), kind = b.toString('latin1', 12, 16);
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1, hidden: (b[20] & 12) > 0 };
  if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, hidden: false };
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1, hidden: false }; }
  return null;
}

function img(url, alt, sizes, extra) {
  const file = path.join(SRC, String(url).replace(/^\//, '')), size = /\.webp$/.test(url) && fs.existsSync(file) ? webp(file) : null;
  const small = size ? [440, 480, 640, 960].map((w) => [w, url.replace(/\.webp$/, `-${w}.webp`)]).filter(([, u]) => fs.existsSync(path.join(SRC, u.slice(1)))) : [];
  const set = small.length ? ` srcset="${[...small.map(([w, u]) => `${esc(u)} ${w}w`), `${esc(url)} ${size.width}w`].join(', ')}" sizes="${esc(sizes)}"` : '';
  return `<img src="${esc(url)}"${set}${size ? ` width="${size.width}" height="${size.height}"` : ''} alt="${esc(alt)}" ${extra || 'loading="lazy" decoding="async"'}>`;
}
module.exports = { webp, img };
