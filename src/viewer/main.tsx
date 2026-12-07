// The phone page: the same dashboard, read-only, with its bookmarks written into the file itself.
// Nothing is stored and nothing is sent anywhere; opening a bookmark is the only network use.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { parseExportFile, stateFromExport } from '../core/exporting';
import { emptyState } from '../core/types';
import { setCurrentBrowser } from '../core/hidden';
import { App } from '../ui/App';
import { initImagesInMemory } from '../ui/images';
import { StoreProvider } from '../ui/store';
import { setLogoSrc } from '../ui/components/BeeLogo';
import logo from '../../public/icons/128.png';
import '../ui/styles/app.css';

declare global { interface Window { __BEELINE_DATA__?: unknown } }

function boot() {
  const root = createRoot(document.getElementById('root')!);
  const raw = window.__BEELINE_DATA__;
  const parsed = raw ? parseExportFile(JSON.stringify(raw)) : null;
  if (!parsed || !parsed.ok) {
    root.render(<p style={{ padding: 24 }}>This is the empty Beeline phone page. Make your own from Beeline on your computer: Import / Export, then “Phone page”.</p>);
    return;
  }
  const { file } = parsed;
  setCurrentBrowser('chrome');
  setLogoSrc(logo);
  initImagesInMemory(file.images);
  const settings = { ...file.settings, showHidden: false, sidebar: true, lastGroupId: null, startView: 'all' as const };
  root.render(
    <StrictMode>
      <StoreProvider db={null as never} browser="chrome" initialData={file.bookmarks.length ? stateFromExport(file) : emptyState()} initialSettings={settings} readOnly>
        <App />
      </StoreProvider>
    </StrictMode>,
  );
}
boot();
