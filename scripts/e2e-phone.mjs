// Real-browser check of the phone page: node scripts/e2e-phone.mjs <built-chrome-extension-dir>
// Makes a phone page from the extension's own dialog, opens the downloaded file at phone size and checks it.
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ext = resolve(process.argv[2] ?? 'dist/chrome');
const out = mkdtempSync(join(tmpdir(), 'phone-e2e-')); mkdirSync(out, { recursive: true });
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };

const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tn-')), {
  channel: 'chromium', headless: true, viewport: { width: 1280, height: 800 }, acceptDownloads: true,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
const page = await ctx.newPage();
await page.goto('chrome://newtab'); await page.waitForSelector('.topbar');
const group = async (n) => { await page.getByRole('button', { name: /New group/ }).click(); await page.keyboard.type(n); await page.keyboard.press('Enter'); };
const add = async (url, title, g) => {
  await page.getByRole('button', { name: 'Add bookmark', exact: true }).first().click();
  await page.getByLabel('Web address').fill(url); await page.getByLabel('Title').fill(title);
  await page.locator('dialog label', { hasText: 'Group' }).locator('select').selectOption({ label: g });
  await page.getByRole('button', { name: 'Add', exact: true }).click();
};
await group('Lab'); await group('Fun');
await add('https://one.example.com', 'Spectrometer', 'Lab');
await add('https://two.example.com', 'Plate reader', 'Lab');
await add('https://three.example.com', 'Playlists', 'Fun');

await page.getByRole('button', { name: 'Import / Export' }).click();
await page.getByRole('button', { name: 'Phone page…' }).click();
await page.getByRole('button', { name: 'None', exact: true }).click();
await page.getByRole('checkbox', { name: /^Lab/ }).check();
await page.waitForFunction(() => /2 bookmarks/.test(document.body.innerText));
check('summary counts the chosen groups', true);
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download phone page' }).click()]);
const file = join(out, dl.suggestedFilename()); await dl.saveAs(file);
check('file name', /^beeline-phone-\d{4}-\d{2}-\d{2}\.html$/.test(dl.suggestedFilename()), dl.suggestedFilename());
const html = readFileSync(file, 'utf8');
check('no marker left', !html.includes('/*__BEELINE_DATA__*/null'));
check('under 1 MB', html.length < 1_000_000, `${Math.round(html.length / 1024)} KB`);

const phone = await ctx.newPage(); await phone.setViewportSize({ width: 390, height: 844 });
const external = []; phone.on('request', (r) => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:')) external.push(u); });
const errors = []; phone.on('pageerror', (e) => errors.push(String(e)));
await phone.goto(`file://${file}`); await phone.waitForSelector('.topbar');
const text = await phone.locator('body').innerText();
check('chosen bookmarks shown', /Spectrometer/.test(text) && /Plate reader/.test(text));
check('unchosen group left out', !/Playlists/.test(text) && !/Fun/.test(text));
check('no editing buttons', (await phone.getByRole('button', { name: /Add bookmark|Import|Settings/ }).count()) === 0);
await phone.getByRole('combobox').fill('plate'); await phone.waitForTimeout(300);
check('search works', /Plate reader/.test(await phone.locator('body').innerText()));
check('nothing requested from the web', external.length === 0, external.join(', '));
check('no page errors', errors.length === 0, errors.join(' | '));
await phone.screenshot({ path: join(out, 'phone.png') });
console.log('files in', out);
await ctx.close();
process.exit(failed ? 1 : 0);
