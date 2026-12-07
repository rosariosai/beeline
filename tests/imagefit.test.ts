import { describe, expect, it } from 'vitest';
import { centreCrop, visibleBounds } from '../src/core/imagefit';

const px = (w: number, h: number, on: [number, number, number, number][]) => {
  const a = new Uint8ClampedArray(w * h * 4);
  for (const [x, y, x2, y2] of on) for (let j = y; j <= y2; j++) for (let i = x; i <= x2; i++) a[(j * w + i) * 4 + 3] = 255;
  return a;
};

describe('auto-centre', () => {
  it('finds the visible part', () => {
    expect(visibleBounds(px(10, 10, [[2, 3, 4, 6]]), 10, 10)).toEqual({ x: 2, y: 3, w: 3, h: 4 });
  });
  it('ignores nearly transparent pixels and reports an empty image', () => {
    const a = new Uint8ClampedArray(4 * 4 * 4); a[3] = 5;
    expect(visibleBounds(a, 4, 4)).toBeNull();
  });
  it('an already centred, full image stays as it is (zoom limited by the fill)', () => {
    const c = centreCrop(10, 10, { x: 0, y: 0, w: 10, h: 10 }, 1);
    expect(c.zoom).toBeCloseTo(1); expect(c.ox).toBeCloseTo(0); expect(c.oy).toBeCloseTo(0);
  });
  it('moves an off-centre logo to the middle and zooms in', () => {
    // logo in the top-left quarter of a 100x100 image
    const c = centreCrop(100, 100, { x: 0, y: 0, w: 40, h: 40 }, 0.8);
    expect(c.zoom).toBeCloseTo(2); // 0.8 / 0.4
    // the logo centre (20,20 -> -0.3 from the middle) must land on the middle: shift = +0.3 * 100 * s(=0.02) = 0.6
    expect(c.ox).toBeCloseTo(0.6); expect(c.oy).toBeCloseTo(0.6);
  });
  it('never zooms past the limits', () => {
    expect(centreCrop(100, 100, { x: 50, y: 50, w: 1, h: 1 }).zoom).toBe(5);
    expect(centreCrop(100, 100, { x: 0, y: 0, w: 100, h: 100 }, 0.5).zoom).toBe(1);
  });
});
