// Builds the phone page template: one self-contained HTML file with all code and styles inlined and a single
// data marker. Output: public/phone-template.html (bundled into the extension; the export dialog fills it in).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = process.env.VIEWER_OUT ? process.env.VIEWER_OUT : join(root, 'dist', 'viewer');
const MARKER = '/*__BEELINE_DATA__*/null';
execFileSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--mode', 'viewer', '--outDir', out, '--emptyOutDir'], { cwd: root, stdio: 'inherit' });

const assets = join(out, 'assets');
const files = readdirSync(assets);
const js = files.filter((f) => f.endsWith('.js'));
const css = files.filter((f) => f.endsWith('.css'));
if (js.length !== 1 || css.length > 1 || files.length !== js.length + css.length) throw new Error(`Unexpected viewer build output: ${files.join(', ')}`);
// "</script" and "<!--" inside inlined code would end or confuse the script element.
const safe = (code) => code.replace(/<\/(script|style)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
let html = readFileSync(join(out, 'viewer.html'), 'utf8');
html = html.replace(/\s*<script type="module"[^>]*><\/script>/g, '').replace(/\s*<link rel="stylesheet"[^>]*>/g, '').replace(/\s*<link rel="modulepreload"[^>]*>/g, '');
const styles = css.length ? `<style>${safe(readFileSync(join(assets, css[0]), 'utf8'))}</style>` : '';
html = html.replace('</head>', () => `${styles}\n  </head>`);
const code = safe(readFileSync(join(assets, js[0]), 'utf8'));
html = html.replace('</body>', () => `<script type="module">${code}</script>\n  </body>`);

const count = html.split(MARKER).length - 1;
if (count !== 1) throw new Error(`The data marker must appear exactly once, found ${count}.`);
if (/(src|href)\s*=\s*["']?https?:/i.test(html)) throw new Error('The phone page must not load anything from the web.');
mkdirSync(join(root, 'public'), { recursive: true });
writeFileSync(join(root, 'public', 'phone-template.html'), html);
console.log(`phone template: ${(html.length / 1024).toFixed(0)} KB`);
