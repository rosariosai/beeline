// Text that another Android app shares to Beeline ("Share" > Beeline). Browsers send "Page title\nhttps://address",
// some apps send only the address, some put the address in the middle of a sentence.
import { hostnameOf } from './url';

export interface SharedBookmark { url: string; title: string }

const URL_RE = /https?:\/\/[^\s<>"']+/i;
const TRAILING = /[.,;:!?)\]}»”’]+$/;

/** Picks the first web address in the shared text and a title (the subject, or the rest of the text). Null when there is no web address. */
export function parseSharedText(text: string | null | undefined, subject?: string | null): SharedBookmark | null {
  const t = (text ?? '').trim();
  const m = URL_RE.exec(t);
  if (!m) return null;
  const url = m[0].replace(TRAILING, '');
  const rest = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
  const subj = (subject ?? '').replace(/\s+/g, ' ').trim();
  const clean = (s: string) => (s === url ? '' : s);
  const title = clean(subj) || clean(rest) || hostnameOf(url) || '';
  return { url, title: title.slice(0, 200) };
}
