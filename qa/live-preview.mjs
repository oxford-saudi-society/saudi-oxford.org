/* Live preview: the whole site on http://localhost:3000, rebuilt and refreshed whenever a file is saved.
   Usage: npm run preview            (PORT=4000 npm run preview for another port)
   - builds src/ into dist/ with the real build, starting from the live site's event state (read-only)
   - runs qa/dev-server.mjs behind it, so forms and /api/* work against a throwaway in-memory database;
     nothing here reaches the real database, and emails are written to a temporary file, never sent
   - blocks still waiting for content (photos, partner logos, the President's welcome) appear as labelled
     placeholders; `npm run preview:launch` leaves them out, exactly as the published site does
   - if a build fails, the error is shown on the page and clears once the file is fixed */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 3000);
const API_PORT = PORT + 1;
const SITE = `http://localhost:${PORT}`;
const GENERATED = path.join(ROOT, 'netlify/lib/content.generated.mjs');
const IGNORE = new Set(['netlify/lib/content.generated.mjs', 'src/content/_live-events.json']); // written by the build itself
const MAIL_FILE = path.join(os.tmpdir(), 'saudi-oxford-preview-mail.jsonl');

/* Real credentials in the shell must never reach the preview. */
const env = { ...process.env };
for (const k of Object.keys(env)) if (/^(DATABASE_|NETLIFY_|RESEND_|GMAIL_|MAIL_|PG)/.test(k)) delete env[k];
Object.assign(env, { DB_DRIVER: 'pglite', AUTH_SECRET: 'preview-only-preview-only-preview-only-01', MAIL_PROVIDER: 'file', MAIL_FILE, ADMIN_BOOTSTRAP_EMAILS: 'admin@example.org', SITE_URL: SITE, PLACEHOLDERS: process.argv.includes('--launch') ? '0' : '1', PORT: String(API_PORT) });

const clients = new Set();
let lastError = null;
const send = (event, data = '') => { for (const c of clients) c.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };

const run = (script, extra = {}) => new Promise((resolve) => {
  let out = '';
  const p = spawn(process.execPath, [script], { cwd: ROOT, env: { ...env, ...extra } });
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => resolve({ ok: code === 0, out: out.replace(/\x1b\[\d+m/g, '').trim() }));
});

/* ── the site + API server behind the preview ── */
let child = null;
async function startServer() {
  if (child) { const old = child; child = null; await new Promise((r) => { old.once('exit', r); old.kill(); }); }
  const p = spawn(process.execPath, ['qa/dev-server.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'ignore', 'pipe'] });
  child = p;
  let err = '';
  p.stderr.on('data', (d) => { err = (err + d).slice(-4000); process.stderr.write(d); });
  let exited = false; p.once('exit', () => { exited = true; });
  for (let i = 0; i < 100 && !exited; i++) {
    if (await fetch(`http://127.0.0.1:${API_PORT}/robots.txt`).then((r) => r.body?.cancel().then(() => true), () => false) && !exited) return null;
    await new Promise((r) => setTimeout(r, 100));
  }
  return err || 'the local server did not start';
}

/* ── build, then refresh open pages ── */
const read = () => fs.readFileSync(GENERATED, 'utf8');
const content = (s) => s.replace(/GENERATED_AT = "[^"]+"/, '');
let served = ''; // the programme content the running server has loaded
let busy = Promise.resolve();
const rebuild = (files, first = false) => { busy = busy.then(async () => {
  const t = Date.now(); const tracked = read();
  if (first) { const r = await run('build/fetch-live.js', { SITE_API_URL: 'https://www.saudi-oxford.org' }); if (r.out) console.log(r.out); }
  const b = await run('build/build.js');
  lastError = b.ok ? null : b.out;
  const now = content(read());
  if (b.ok && (first || !child || child.exitCode !== null || now !== served || files.some((f) => /^(netlify|shared)\//.test(f)))) { lastError = await startServer(); served = now; }
  if (read() !== tracked) fs.writeFileSync(GENERATED, tracked); // the build rewrites this tracked file; the server has it in memory, so leave git clean
  if (lastError) { console.error(`\n✗ ${files.join(', ')}\n${lastError}\n`); send('failed', lastError); return; }
  console.log(`✓ ${first ? 'ready' : files.join(', ')} (${Date.now() - t} ms)`);
  if (!first) send('reload');
}); return busy; };

const pending = new Set(); let timer = null;
for (const dir of ['src', 'admin', 'build', 'shared', 'netlify']) {
  fs.watch(path.join(ROOT, dir), { recursive: true }, (_, name) => {
    if (!name) return;
    const rel = path.posix.join(dir, String(name).split(path.sep).join('/'));
    if (IGNORE.has(rel) || /(^|\/)(\.[^/]*|[^/]*~)$/.test(rel)) return;
    pending.add(rel); clearTimeout(timer);
    timer = setTimeout(() => { const files = [...pending]; pending.clear(); rebuild(files); }, 120);
  });
}

/* ── what the browser runs ── */
const CLIENT = `<script>(() => {
  const es = new EventSource('/__live'); let lost = false;
  const show = (t) => { let b = document.getElementById('__live'); if (!b) { b = document.createElement('pre'); b.id = '__live'; b.dir = 'ltr'; b.style.cssText = 'position:fixed;inset:auto 0 0 0;max-height:50vh;overflow:auto;margin:0;padding:16px;background:#7a1020;color:#fff;font:13px/1.5 monospace;white-space:pre-wrap;z-index:2147483647'; document.body.append(b); } b.textContent = 'Preview build failed\\n\\n' + t; };
  es.addEventListener('reload', () => location.reload());
  es.addEventListener('failed', (e) => show(JSON.parse(e.data)));
  es.onerror = () => { lost = true; };
  es.onopen = () => { if (lost) location.reload(); };
})()</script>`;

const server = http.createServer(async (req, res) => {
  if (req.url === '/__live') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write('retry: 1000\n\n'); clients.add(res); req.on('close', () => clients.delete(res));
    if (lastError) res.write(`event: failed\ndata: ${JSON.stringify(lastError)}\n\n`);
    return;
  }
  await busy; // never serve a half-written dist/
  const up = http.request({ host: '127.0.0.1', port: API_PORT, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity' } }, (r) => {
    const headers = { ...r.headers, 'cache-control': 'no-store' };
    if (!/^text\/html/.test(headers['content-type'] || '')) { res.writeHead(r.statusCode, headers); r.pipe(res); return; }
    const chunks = []; r.on('data', (c) => chunks.push(c));
    r.on('end', () => {
      delete headers['content-length']; delete headers['transfer-encoding'];
      const html = Buffer.concat(chunks).toString('utf8'); const i = html.lastIndexOf('</body>');
      res.writeHead(r.statusCode, headers); res.end(i < 0 ? html + CLIENT : html.slice(0, i) + CLIENT + html.slice(i));
    });
  });
  up.on('error', () => {
    if (res.headersSent) { res.destroy(); return; }
    res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(`<!doctype html><body>The preview is not running yet.${CLIENT}</body>`);
  });
  req.pipe(up);
});

const stop = () => { child?.kill(); process.exit(0); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, stop);
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the preview already running?` : e.message); child?.kill(); process.exit(1); });
server.listen(PORT, '127.0.0.1', async () => { await rebuild(['first build'], true); console.log(`live preview → ${SITE}`); });
