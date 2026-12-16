import { useEffect, useState } from 'react';

type Prompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
const stored = () => (window as unknown as { __installPrompt?: Prompt }).__installPrompt;
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

/** Phone app only: how to put Beeline on the home screen (a real Install button when the browser offers one). */
export function InstallCard({ num }: { num: string | number }) {
  const [canPrompt, setCanPrompt] = useState(!!stored());
  useEffect(() => {
    const on = () => setCanPrompt(!!stored());
    window.addEventListener('beeline-installable', on);
    return () => window.removeEventListener('beeline-installable', on);
  }, []);
  const secure = window.isSecureContext;
  return (
    <section className="data-section settings-card" style={{ '--sc': '#2563eb' } as React.CSSProperties}>
      <h3><span className="sc-icon" aria-hidden>📲</span><span className="sc-num">{num}</span>Install on your phone</h3>
      {standalone() ? <p className="summary">Beeline is installed: you are using it from the home screen.</p> : (
        <>
          <p className="hint">Opens full screen from your home screen like a normal app, and keeps working without a connection. Your bookmarks stay on this phone. This web version is meant mainly for iPhone and iPad.</p>
          {canPrompt && (
            <div className="data-actions">
              <button type="button" className="btn btn--primary" onClick={() => { const p = stored(); if (p) void p.prompt().then(() => setCanPrompt(false)); }}>Install Beeline</button>
            </div>
          )}
          <ol className="steps">
            <li><strong>Android (Chrome):</strong> open the browser menu (⋮), then choose <em>Install app</em> or <em>Add to Home screen</em>.</li>
            <li><strong>iPhone and iPad (Safari):</strong> tap the Share button, then <em>Add to Home Screen</em>.</li>
          </ol>
          {!secure && <p className="hint">This address is not secure (plain http), so the browser will only add a shortcut and Beeline will not work offline. Open the secure (https) address to install it properly.</p>}
        </>
      )}
    </section>
  );
}
