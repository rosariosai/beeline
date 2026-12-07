// Auto-centre for icon images: find the visible (not transparent) part and fit it in the icon square.
export interface Bounds { x: number; y: number; w: number; h: number }
export interface FitCrop { zoom: number; ox: number; oy: number }

/** Bounding box of the pixels that are not (nearly) transparent. Null when nothing is visible. */
export function visibleBounds(rgba: ArrayLike<number>, w: number, h: number, minAlpha = 16): Bounds | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] >= minAlpha) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * The crop (same meaning as images.ts `Crop`: zoom 1 = whole image visible, ox/oy = shift as a fraction of the square)
 * that puts `b` (in image pixels) in the middle of the square, filling `fill` of it. Zoom stays within [minZoom, maxZoom].
 */
export function centreCrop(imgW: number, imgH: number, b: Bounds, fill = 0.9, minZoom = 1, maxZoom = 5): FitCrop {
  const base = 1 / Math.max(imgW, imgH); // scale at zoom 1
  const zoom = Math.min(maxZoom, Math.max(minZoom, fill / (Math.max(b.w, b.h) * base)));
  const s = base * zoom;
  const cx = (b.x + b.w / 2) / imgW - 0.5, cy = (b.y + b.h / 2) / imgH - 0.5;
  return { zoom, ox: -cx * imgW * s, oy: -cy * imgH * s };
}
