// Vite plugin for the installable phone app (mode "web"): writes the web manifest, the offline service worker,
// the icons and the theme script next to the built files.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url));

export function pwaFiles() {
  return {
    name: 'beeline-pwa-files',
    generateBundle(_o, bundle) {
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      emit('.htaccess', `# Beeline phone app on an Apache server
AddType application/manifest+json .webmanifest
AddType text/javascript .js
<IfModule mod_headers.c>
  # the offline script and the page must always be checked for a new version
  <FilesMatch "^(sw\\.js|index\\.html|manifest\\.webmanifest)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
DirectoryIndex index.html
`);
      emit('theme-boot.js', file('public/theme-boot.js'));
      for (const n of ['16', '32', '48', '128']) emit(`icons/${n}.png`, file(`public/icons/${n}.png`));
      emit('icons/192.png', file('design/pwa/192.png'));
      emit('icons/512.png', file('design/pwa/512.png'));
      emit('manifest.webmanifest', JSON.stringify({
        name: 'Beeline', short_name: 'Beeline', description: 'Your bookmarks as one-tap tiles. Private: everything stays on this phone.',
        start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
        background_color: '#0b1020', theme_color: '#0b1020',
        icons: [{ src: 'icons/192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
      }, null, 2));
      const shell = ['./', 'index.html', 'manifest.webmanifest', 'theme-boot.js', 'icons/32.png', 'icons/192.png', 'icons/512.png', ...Object.keys(bundle).filter((f) => f.startsWith('assets/'))];
      // Any change in the files changes this stamp, so installed phones notice the new version (the file names stay the same).
      const stamp = createHash('sha256').update(Object.keys(bundle).sort().map((f) => { const c = bundle[f]; return f + (c.type === 'chunk' ? c.code : c.source); }).join('\n')).digest('hex').slice(0, 10);
      emit('sw.js', `// Offline copy of the app (generated). Bookmarks live in IndexedDB, not here.
const CACHE = 'beeline-${pkg.version}-${stamp}';
const FILES = ${JSON.stringify(shell)};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // other sites are never touched
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r)));
});
`);
    },
  };
}
