// Real-browser check of the phone app: node scripts/e2e-pwa.mjs <dir with the web build> [backup.json]
// Serves the build, opens it as a Pixel 7, imports a backup, then reloads offline and checks the data is still there.
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const dir = resolve(process.argv[2] ?? 'dist/web');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = createServer((req, res) => {
  let p = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (p.endsWith('/') || p === dir) p = join(dir, 'index.html');
  if (!p.startsWith(dir) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
let backup = process.argv[3];
if (!backup) {
  const now = Date.now(); backup = join(mkdtempSync(join(tmpdir(), 'pwa-')), 'backup.json');
  const groups = ['Instruments', 'Papers'].map((name, i) => ({ id: `g${i}`, name, order: i, createdAt: now }));
  const bookmarks = [1, 2, 3, 4].map((k) => ({ id: `b${k}`, url: `https://site${k}.example.com/`, title: `${groups[k % 2].name} link ${k}`, groupId: groups[k % 2].id, order: k, tagIds: [], icon: { kind: 'auto' }, createdAt: now, updatedAt: now }));
  writeFileSync(backup, JSON.stringify({ app: 'tilenest', schemaVersion: 1, exportedAt: '', settings: { mode: 'advanced', tabs: [] }, groups, tags: [], bookmarks, images: [] }));
}
let failed = 0; const check = (n, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}`); if (!ok) failed++; };
const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'allow' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(url); await p.waitForSelector('.topbar');
check('manifest linked', (await p.locator('link[rel=manifest]').count()) === 1);
await p.evaluate(() => navigator.serviceWorker.ready); check('service worker ready', true);
check('first-run screen offers Import', (await p.getByRole('button', { name: 'Import bookmarks' }).count()) === 1);
check('no extension-only buttons', (await p.getByText('Import my browser bookmarks').count()) === 0);
await p.getByRole('button', { name: 'Import bookmarks' }).click();
await p.getByLabel('Choose a bookmarks file').setInputFiles(backup); await p.waitForTimeout(500);
await p.getByRole('button', { name: /^Import/ }).last().click(); await p.waitForTimeout(800);
check('imported', (await p.locator('body').innerText()).includes('link'));
await ctx.setOffline(true); await p.reload(); await p.waitForSelector('.topbar', { timeout: 8000 });
check('offline reload keeps the data', (await p.locator('body').innerText()).includes('link'));
check('no page errors', errs.length === 0);
await b.close(); server.close(); process.exit(failed ? 1 : 0);
