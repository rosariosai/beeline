import { useState } from 'react';
import { tagCounts, topTags } from '../../core/tags';
import { useStore } from '../store';

const LIMIT = 8;

/** A row of tag chips under the tabs: the most-used tags, "More" for the rest. Clicking a chip filters the dashboard. */
export function TagBar() {
  const { data, tagFilter, toggleTag, clearTags } = useStore();
  const [more, setMore] = useState(false);
  const { top, rest } = topTags(data, tagFilter, LIMIT);
  if (top.length + rest.length === 0) return null;
  const counts = tagCounts(data);
  const shown = more ? [...top, ...rest] : top;
  return (
    <div className={`tagbar${more ? ' tagbar--open' : ''}`} role="group" aria-label="Filter by tag">
      {shown.map((t) => {
        const on = tagFilter.includes(t.id);
        return (
          <button key={t.id} type="button" className={`tagbar-chip${on ? ' tagbar-chip--on' : ''}`} aria-pressed={on} onClick={() => toggleTag(t.id)}>
            <span className="truncate"># {t.name}</span><span className="count">{counts[t.id]}</span>
          </button>
        );
      })}
      {rest.length > 0 && (
        <button type="button" className="tagbar-more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Fewer' : `More… ${rest.length}`}</button>
      )}
      {tagFilter.length > 0 && <button type="button" className="tagbar-more" onClick={clearTags}>Clear</button>}
    </div>
  );
}
