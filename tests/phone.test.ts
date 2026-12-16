import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, emptyState } from '../src/core/types';
import { addBookmark, addGroup } from '../src/core/ops';
import { buildExportFile, parseExportFile } from '../src/core/exporting';
import { PHONE_DATA_MARKER, UNGROUPED, buildPhoneSubset, extractPhoneData, fillPhoneTemplate } from '../src/core/phone';

const NOW = new Date('2026-12-07T10:00:00Z');
const T = NOW.getTime();
const IMG = (id: string) => ({ id, mime: 'image/png', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' });

function sample() {
  let s = emptyState();
  s = addGroup(addGroup(addGroup(s, 'Lab', 'g1', 1), 'Reading', 'g2', 2), 'Free', 'g3', 3);
  s = { ...s, tags: { t1: { id: 't1', name: 'server', createdAt: 1 }, t2: { id: 't2', name: 'paper', createdAt: 1 } } };
  s = addBookmark(s, { url: 'https://a.example.com/', title: 'A', groupId: 'g1', tagIds: ['t1'], icon: { kind: 'image', imageId: 'i1' } }, 'b1', T);
  s = addBookmark(s, { url: 'https://b.example.com/', title: 'B', groupId: 'g2', tagIds: ['t2'], icon: { kind: 'image', imageId: 'i2' } }, 'b2', T);
  s = addBookmark(s, { url: 'https://c.example.com/', title: 'C', groupId: 'g1', tagIds: [], icon: { kind: 'auto' } }, 'b3', T);
  s = addBookmark(s, { url: 'https://d.example.com/', title: 'Loose', groupId: null, tagIds: [], icon: { kind: 'auto' } }, 'b4', T);
  s = { ...s, bookmarks: { ...s.bookmarks, b3: { ...s.bookmarks.b3, hidden: true } } };
  return s;
}
const settings = { ...DEFAULT_SETTINGS, tabs: [{ id: 'tabA', name: 'Lab', groupIds: ['g1', 'g2'] }, { id: 'tabB', name: 'Free', groupIds: ['g3'] }], activeTabId: 'tabB' };
const full = () => buildExportFile(sample(), settings, [IMG('i1'), IMG('i2')], NOW);

describe('buildPhoneSubset', () => {
  it('keeps only bookmarks of the selected groups, in order, and drops hidden ones', () => {
    const f = buildPhoneSubset(full(), { groupIds: ['g1'] }, NOW);
    expect(f.bookmarks.map((b) => b.id)).toEqual(['b1']);
    expect(f.groups.map((g) => g.id)).toEqual(['g1']);
  });
  it('drops hidden groups even when selected', () => {
    const file = full();
    file.groups = file.groups.map((g) => (g.id === 'g2' ? { ...g, hidden: true } : g));
    expect(buildPhoneSubset(file, { groupIds: ['g1', 'g2'] }, NOW).groups.map((g) => g.id)).toEqual(['g1']);
  });
  it('reduces tabs to the selected groups and removes empty tabs; no active tab', () => {
    const f = buildPhoneSubset(full(), { groupIds: ['g2'] }, NOW);
    expect(f.settings.tabs).toEqual([{ id: 'tabA', name: 'Lab', groupIds: ['g2'] }]);
    expect(f.settings.activeTabId).toBeNull();
  });
  it('drops tags and images no kept bookmark uses', () => {
    const f = buildPhoneSubset(full(), { groupIds: ['g1'] }, NOW);
    expect(f.tags.map((t) => t.id)).toEqual(['t1']);
    expect(f.images.map((i) => i.id)).toEqual(['i1']);
  });
  it('keeps ungrouped bookmarks only when asked', () => {
    expect(buildPhoneSubset(full(), { groupIds: ['g1'] }, NOW).bookmarks.some((b) => b.id === 'b4')).toBe(false);
    expect(buildPhoneSubset(full(), { groupIds: ['g1', UNGROUPED] }, NOW).bookmarks.some((b) => b.id === 'b4')).toBe(true);
  });
  it('selecting nothing gives no bookmarks, and the result is a valid export file', () => {
    const none = buildPhoneSubset(full(), { groupIds: [] }, NOW);
    expect(none.bookmarks).toEqual([]);
    expect(parseExportFile(JSON.stringify(buildPhoneSubset(full(), { groupIds: ['g1', 'g2'] }, NOW))).ok).toBe(true);
  });
});

describe('fillPhoneTemplate', () => {
  const tpl = `<script>const DATA = ${PHONE_DATA_MARKER};</script>`;
  const withTitle = (title: string) => {
    const f = buildPhoneSubset(full(), { groupIds: ['g1'] }, NOW);
    f.bookmarks[0] = { ...f.bookmarks[0], title };
    return f;
  };
  const dataOf = (html: string) => {
    const m = /const DATA = (.*);<\/script>$/s.exec(html);
    return JSON.parse(m![1]);
  };
  it('puts the data in and round-trips awkward titles', () => {
    for (const title of ['</script><script>alert(1)</script>', 'a$&b', 'x' + String.fromCharCode(0x2028) + 'y', '<!-- z']) {
      const html = fillPhoneTemplate(tpl, withTitle(title));
      expect(html.match(/<\/script>/g)!.length).toBe(1);
      expect(dataOf(html).bookmarks[0].title).toBe(title);
    }
  });
  it('throws when the marker is missing or appears twice', () => {
    const f = withTitle('x');
    expect(() => fillPhoneTemplate('<p></p>', f)).toThrow();
    expect(() => fillPhoneTemplate(tpl + tpl, f)).toThrow();
  });
});

describe('extractPhoneData', () => {
  const tpl = `<html><script>window.__BEELINE_DATA__ = ${PHONE_DATA_MARKER};</script><script>var x=1;</script></html>`;
  it('gets back the export from a filled phone page', () => {
    const f = buildPhoneSubset(full(), { groupIds: ['g1'] }, NOW);
    f.bookmarks[0] = { ...f.bookmarks[0], title: '</script><b>x</b>' };
    const text = extractPhoneData(fillPhoneTemplate(tpl, f));
    expect(text).not.toBeNull();
    const r = parseExportFile(text!);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.file.bookmarks[0].title).toBe('</script><b>x</b>');
  });
  it('returns null for other html and for an unfilled template', () => {
    expect(extractPhoneData('<!DOCTYPE NETSCAPE-Bookmark-file-1><DL></DL>')).toBeNull();
    expect(extractPhoneData(tpl)).toBeNull();
  });
});
