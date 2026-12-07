import { useEffect, useMemo, useRef, useState } from 'react';
import { buildExportFile, type ExportFile } from '../../core/exporting';
import { buildPhoneSubset, fillPhoneTemplate, UNGROUPED } from '../../core/phone';
import { isGroupHiddenForReal, isHiddenFlag } from '../../core/hidden';
import { sortedGroups } from '../../core/ops';
import { downloadText, today } from '../files';
import { exportAllImages } from '../images';
import { useStore } from '../store';

const WARN_BYTES = 5 * 1024 * 1024;
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Pick tabs and groups, then download one HTML file that opens on a phone. Nothing leaves this computer. */
export function PhoneExportDialog(props: { onClose(): void }) {
  const { allData: data, rawSettings } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [images, setImages] = useState<Awaited<ReturnType<typeof exportAllImages>> | null>(null);
  const [template, setTemplate] = useState<string | null>(null);
  const [error, setError] = useState('');
  const now = Date.now();

  const groups = sortedGroups(data).filter((g) => !isGroupHiddenForReal(g, now));
  const countIn = (gid: string | null) => Object.values(data.bookmarks).filter((b) => (b.groupId && data.groups[b.groupId] ? b.groupId : null) === gid && !isHiddenFlag(b, now)).length;
  const ungrouped = countIn(null);
  const [chosen, setChosen] = useState<Set<string>>(() => new Set([...sortedGroups(data).filter((g) => !isGroupHiddenForReal(g, now)).map((g) => g.id), ...(countIn(null) ? [UNGROUPED] : [])]));

  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => {
    let live = true;
    void exportAllImages().then((i) => live && setImages(i)).catch(() => live && setError('Could not read your icons.'));
    void fetch('phone-template.html').then((r) => { if (!r.ok) throw new Error(); return r.text(); })
      .then((t) => live && setTemplate(t)).catch(() => live && setError('The phone page template is missing from this build of Beeline.'));
    return () => { live = false; };
  }, []);

  const subset = useMemo<ExportFile | null>(
    () => (images ? buildPhoneSubset(buildExportFile(data, rawSettings, images, new Date()), { groupIds: [...chosen] }, new Date()) : null),
    [data, rawSettings, images, chosen],
  );
  const size = subset && template ? template.length + JSON.stringify(subset).length : 0;
  const tabs = rawSettings.tabs;
  const toggle = (id: string) => setChosen((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const setMany = (ids: string[], on: boolean) => setChosen((c) => { const n = new Set(c); for (const id of ids) { if (on) n.add(id); else n.delete(id); } return n; });
  const empty = !subset || subset.bookmarks.length === 0;

  const download = () => {
    if (!subset || !template) return;
    try { downloadText(`beeline-phone-${today()}.html`, fillPhoneTemplate(template, subset), 'text/html'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not make the phone page.'); }
  };

  return (
    <dialog ref={ref} className="dialog dialog--wide" onClose={props.onClose} aria-labelledby="phone-dlg-title">
      <div className="dialog-body">
        <h2 id="phone-dlg-title">Phone page</h2>
        <p className="hint">Makes one file with the groups you pick. Send it to your phone (WhatsApp, email, a shared folder) and open it there: your tabs, groups, tags and search, one tap to launch. It is a copy: changes you make later are not in it until you make a new one.</p>

        {tabs.length > 0 && (
          <div className="data-actions">
            <span className="field-label" style={{ margin: 0 }}>Pick a whole tab</span>
            {tabs.map((t) => <button key={t.id} type="button" className="btn btn--sm" onClick={() => setMany(t.groupIds, true)}>{t.name}</button>)}
          </div>
        )}
        <div className="data-actions">
          <span className="field-label" style={{ margin: 0 }}>Groups to include</span>
          <button type="button" className="btn btn--sm" onClick={() => setMany([...groups.map((g) => g.id), ...(ungrouped ? [UNGROUPED] : [])], true)}>All</button>
          <button type="button" className="btn btn--sm" onClick={() => setChosen(new Set())}>None</button>
        </div>
        <ul className="foldertree" aria-label="Groups to include">
          {groups.map((g) => (
            <li key={g.id}><label>
              <input type="checkbox" checked={chosen.has(g.id)} onChange={() => toggle(g.id)} />
              <span className="truncate">{g.name}</span><span className="count">{countIn(g.id)}</span>
            </label></li>
          ))}
          {ungrouped > 0 && (
            <li><label>
              <input type="checkbox" checked={chosen.has(UNGROUPED)} onChange={() => toggle(UNGROUPED)} />
              <span className="truncate">Ungrouped</span><span className="count">{ungrouped}</span>
            </label></li>
          )}
        </ul>

        <p className="summary" role="status" aria-live="polite">
          {subset ? <><strong>{subset.bookmarks.length}</strong> {subset.bookmarks.length === 1 ? 'bookmark' : 'bookmarks'} in <strong>{subset.groups.length}</strong> {subset.groups.length === 1 ? 'group' : 'groups'}{size > 0 && <> · about {kb(size)}</>}</> : 'Preparing…'}
        </p>
        {size > WARN_BYTES && <p className="field-error" role="status">This file is large ({kb(size)}). Some chat apps and phones may struggle with it; pick fewer groups.</p>}
        <p className="hint">Anyone who gets this file can read the web addresses in it, so share it only with yourself. Hidden groups and hidden bookmarks are left out.</p>

        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button className="btn" onClick={() => ref.current?.close()}>Close</button>
          <button className="btn btn--primary" disabled={empty || !template} onClick={download}>Download phone page</button>
        </div>
      </div>
    </dialog>
  );
}
