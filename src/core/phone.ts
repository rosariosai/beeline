// Export for phone: cut a full export down to the chosen groups, and put it into the viewer page template.
import type { ExportFile } from './exporting';
import { isGroupHiddenForReal, isHiddenFlag } from './hidden';

/** Id used in `PhoneSelection.groupIds` for bookmarks that are in no group. */
export const UNGROUPED = '__ungrouped__';

export interface PhoneSelection { groupIds: string[] }

/** The part of an export file that goes to the phone: selected, visible groups and their visible bookmarks. */
export function buildPhoneSubset(file: ExportFile, sel: PhoneSelection, now: Date): ExportFile {
  const t = now.getTime();
  const chosen = new Set(sel.groupIds);
  const groups = file.groups.filter((g) => chosen.has(g.id) && !isGroupHiddenForReal(g, t));
  const groupIds = new Set(groups.map((g) => g.id));
  const bookmarks = file.bookmarks.filter((b) =>
    !isHiddenFlag({ hidden: b.hidden, hiddenUntil: b.hiddenUntil }, t) && (b.groupId ? groupIds.has(b.groupId) : chosen.has(UNGROUPED)));
  const tagIds = new Set(bookmarks.flatMap((b) => b.tagIds));
  const imageIds = new Set(bookmarks.flatMap((b) => (b.icon.kind === 'image' ? [b.icon.imageId] : [])));
  const tabs = file.settings.tabs
    .map((tab) => ({ ...tab, groupIds: tab.groupIds.filter((id) => groupIds.has(id)) }))
    .filter((tab) => tab.groupIds.length > 0);
  return {
    ...file,
    exportedAt: now.toISOString(),
    settings: { ...file.settings, tabs, activeTabId: null },
    groups: groups.map((g) => ({ ...g, promoted: g.promoted })),
    tags: file.tags.filter((tag) => tagIds.has(tag.id)),
    bookmarks,
    images: file.images.filter((i) => imageIds.has(i.id)),
  };
}

/** The place in `public/phone-template.html` where the data goes. Must appear exactly once. */
// Written in two pieces on purpose: the viewer bundle contains this file too, and must not contain the marker itself.
export const PHONE_DATA_MARKER = ['/*__BEELINE', '_DATA__*/null'].join('');

/** Insert the data into the template as a JSON literal that cannot end the script or break the page. */
export function fillPhoneTemplate(template: string, file: ExportFile): string {
  const count = template.split(PHONE_DATA_MARKER).length - 1;
  if (count !== 1) throw new Error(`The phone page template is damaged (data marker found ${count} times).`);
  const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
  const json = JSON.stringify(file)
    .replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
  return template.replace(PHONE_DATA_MARKER, () => json);
}

/** If `html` is a Beeline phone page, return the export JSON embedded in it (as text), else null. */
export function extractPhoneData(html: string): string | null {
  const m = /<script>\s*window\.__BEELINE_DATA__\s*=\s*/.exec(html);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (html[start] !== '{') return null;
  const end = html.indexOf(';</script>', start);
  if (end < 0) return null;
  return html.slice(start, end).trim();
}
