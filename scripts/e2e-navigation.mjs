// 2.11 navigation test in real Chromium: coloured tabs, tag chips, Preferred zoom buttons.
// NODE_PATH=$(npm root -g) TN_DIST=<built chrome dir> node scripts/e2e-navigation.mjs <shots-dir>
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const ext = resolve(process.env.TN_DIST ?? 'dist/chrome');
const shots = process.argv[2] ?? '.';
const now = Date.now();
const groups = ['Instruments', 'Papers', 'Home', 'Alpha', 'Beta', 'Gamma'].map((name, i) => ({ id: `g${i}`, name, order: i, createdAt: now }));
const tags = Array.from({ length: 12 }, (_, i) => ({ id: `t${i}`, name: `tag${String(i).padStart(2, '0')}`, createdAt: now }));
const bookmarks = [];
let n = 0;
tags.forEach((t, i) => { for (let k = 0; k < 12 - i; k++, n++) bookmarks.push({ id: `b${n}`, url: `https://site${n}.example.com/`, title: `Link ${n}`, groupId: groups[n % 3].id, order: n, tagIds: [t.id], icon: { kind: 'auto' }, createdAt: now, updatedAt: now, ...(n < 3 ? { preferred: true, preferredOrder: n } : {}) }); });
const settings = { mode: 'advanced', tabs: [{ id: 'w', name: 'Work', groupIds: ['g0', 'g1'], color: '#4f8cf6' }, { id: 'h', name: 'Home', groupIds: ['g2'] }], showAllTab: true, preferredScale: 1.75 };
const backup = join(mkdtempSync(join(tmpdir(), 'nav-')), 'backup.json');
writeFileSync(backup, JSON.stringify({ app: 'tilenest', schemaVersion: 1, exportedAt: '', settings, groups, tags, bookmarks, images: [] }));

const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tn-')), {
  channel: 'chromium', headless: true, viewport: { width: 1280, height: 800 },
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const assert = (c, m) => { if (!c) { console.error('FAIL:', m); process.exitCode = 1; } else console.log('ok  -', m); };

// Headless Chromium does not redirect chrome://newtab to the extension, so open the page by its id.
await page.goto('chrome://extensions');
await page.waitForTimeout(1200);
const id = await page.evaluate(() => document.querySelector('extensions-manager').shadowRoot.querySelector('extensions-item-list').shadowRoot.querySelector('extensions-item').id);
await page.goto(`chrome-extension://${id}/newtab.html`);
await page.waitForSelector('.topbar');
// A fresh profile already has a few built-in links, so replace everything with the test backup.
await page.getByRole('button', { name: 'Import / Export' }).first().click();
await page.getByLabel('Choose a bookmarks file').setInputFiles(backup);
await page.waitForTimeout(600);
await page.getByLabel(/Replace everything with this backup/).check();
await page.getByRole('button', { name: 'Replace everything' }).click();
await page.waitForTimeout(900);
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'View', exact: true }).click();
await page.locator('.view-pop').getByText('Advanced', { exact: true }).first().click();
await page.keyboard.press('Escape');
await page.waitForSelector('.tabbar');

// coloured tabs
assert((await page.locator('.tab .tab-dot').count()) === 1, 'only the coloured tab (Work) has a dot');
await page.locator('.tab', { hasText: 'Work' }).click();
assert(await page.locator('main.main--tinted').count() === 1, 'area under the coloured tab is tinted');
await page.screenshot({ path: join(shots, 'nav-1-tab-work.png') });
await page.locator('.tab', { hasText: 'Home' }).click();
assert(await page.locator('main.main--tinted').count() === 0, 'an uncoloured tab has no tint');

// tag chips
await page.locator('.tab', { hasText: 'All' }).first().click();
assert((await page.locator('.tagbar-chip').count()) === 8, '8 tag chips shown of 12');
assert((await page.locator('.tagbar-more').first().innerText()).includes('4'), '"More… 4" button');
await page.locator('.tagbar-more').first().click();
assert((await page.locator('.tagbar-chip').count()) === 12, 'More shows all 12');
await page.locator('.tagbar-chip', { hasText: 'tag11' }).click();
assert(await page.getByRole('region', { name: 'Active tag filters' }).isVisible(), 'chip click filters (filter bar shown)');
assert((await page.locator('.tagbar-chip[aria-pressed=true]').count()) === 1, 'chip is pressed');
await page.screenshot({ path: join(shots, 'nav-2-tag-filter.png') });
await page.getByRole('button', { name: 'Clear filters' }).click();

// group finder (shown with more than 4 groups)
const groupRows = () => page.locator('.side-block--groups .side-row');
assert((await groupRows().count()) === 6, 'six groups listed on All');
await page.getByLabel('Find a group').fill('PAP');
assert((await groupRows().count()) === 1 && (await groupRows().first().innerText()).includes('Papers'), 'Find a group narrows the list (case-insensitive)');
await page.getByLabel('Find a group').fill('zzz');
assert((await groupRows().count()) === 0 && await page.getByText('No group matches.').isVisible(), 'no match shows a hint');
await page.getByLabel('Find a group').fill('');
assert((await groupRows().count()) === 6, 'clearing the finder shows all groups again');

// Preferred zoom
const val = () => page.locator('.zoom-val').innerText();
assert((await val()) === '1.75×', 'zoom starts at 1.75×');
await page.getByRole('button', { name: 'Make Preferred bigger' }).click();
assert((await val()) === '2×', '+ gives 2×');
assert((await page.evaluate(() => document.documentElement.style.getPropertyValue('--pref-scale'))) === '2', 'the page uses the new size');
const bigger = page.getByRole('button', { name: 'Make Preferred bigger' });
while (await bigger.isEnabled()) await bigger.click();
assert(await page.getByRole('button', { name: 'Make Preferred bigger' }).isDisabled(), '+ stops at 4×');
assert((await val()) === '4×', 'shows 4×');
await page.screenshot({ path: join(shots, 'nav-3-zoom-max.png') });
const smaller = page.getByRole('button', { name: 'Make Preferred smaller' });
while (await smaller.isEnabled()) await smaller.click();
assert(await page.getByRole('button', { name: 'Make Preferred smaller' }).isDisabled(), '− stops at 1×');

// tab editor swatches
await page.getByRole('button', { name: 'Edit tabs' }).click();
assert((await page.locator('.tabs-swatches').first().locator('.swatch').count()) === 8, 'eight colours per tab in the editor');
await page.getByRole('button', { name: 'Colour all tabs' }).click();
await page.getByRole('button', { name: 'Save' }).click();
assert((await page.locator('.tab .tab-dot').count()) === 2, 'Colour all tabs coloured the Home tab too');

// sidebar fold
await page.getByRole('button', { name: /Tags/ }).first().click();
assert((await page.locator('.side-tag').count()) === 0, 'Tags section folds');
assert(await page.getByLabel('Find a tag').count() === 0, 'no tag search while folded');

// narrow screen: no horizontal scroll
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no horizontal scroll at 390 px');
await page.screenshot({ path: join(shots, 'nav-4-phone.png') });
await page.setViewportSize({ width: 1280, height: 800 });

// Simple mode hides the new controls
await page.getByRole('button', { name: 'View', exact: true }).click();
await page.locator('.view-pop').getByText('Simple', { exact: true }).first().click();
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
assert((await page.locator('.tagbar, .launch-zoom, .tab-dot').count()) === 0, 'Simple mode: no tag row, no zoom buttons, no tab dots');

assert(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await ctx.close();
