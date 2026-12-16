import { describe, expect, it } from 'vitest';
import { parseSharedText } from '../src/core/share';

describe('parseSharedText', () => {
  it('takes the title from a browser share (title, newline, address)', () => {
    expect(parseSharedText('Example Domain\nhttps://example.com/page')).toEqual({ url: 'https://example.com/page', title: 'Example Domain' });
  });
  it('uses the subject when the app sends one', () => {
    expect(parseSharedText('https://example.com/a', 'My page')).toEqual({ url: 'https://example.com/a', title: 'My page' });
  });
  it('falls back to the site name when there is only an address', () => {
    expect(parseSharedText('https://www.example.com/a/b?x=1')).toEqual({ url: 'https://www.example.com/a/b?x=1', title: 'example.com' });
  });
  it('finds an address inside a sentence and drops trailing punctuation', () => {
    expect(parseSharedText('Look at this: https://example.com/x, it is good.')).toEqual({ url: 'https://example.com/x', title: 'Look at this: it is good.' });
  });
  it('keeps the first address only', () => {
    expect(parseSharedText('https://example.com/one https://example.org/two')?.url).toBe('https://example.com/one');
  });
  it('returns null when there is no web address', () => {
    expect(parseSharedText('just some words')).toBeNull();
    expect(parseSharedText('')).toBeNull();
    expect(parseSharedText(null)).toBeNull();
    expect(parseSharedText('javascript:alert(1)')).toBeNull();
    expect(parseSharedText('ftp://example.com/file')).toBeNull();
  });
  it('limits very long titles', () => {
    expect(parseSharedText('x'.repeat(500) + '\nhttps://example.com/')?.title.length).toBe(200);
  });
});
