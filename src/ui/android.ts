// The Android app (a thin native shell around this web app) offers a small bridge object, window.BeelineAndroid.
// In a browser or the extension it does not exist, so every function here quietly does nothing.
import { parseSharedText, type SharedBookmark } from '../core/share';

interface Bridge {
  /** Opens the system "Save as" screen and writes the text to the file the person picks. */
  saveText(filename: string, mime: string, text: string): void;
  /** Text shared to Beeline from another app, as JSON {text, subject}, or '' when nothing is waiting. Returns it once. */
  takeShared(): string;
  /** Tells the shell whether the page is dark and which colour it has, so the status and navigation bars match. */
  setBars(dark: boolean, argb: number): void;
}
type Win = Window & { BeelineAndroid?: Bridge; __beelineBack?: () => boolean };

const bridge = (): Bridge | undefined => (window as Win).BeelineAndroid;

export const isAndroidApp = (): boolean => !!bridge();

/** True when the file was handed to the Android "Save as" screen. */
export function androidSave(filename: string, mime: string, text: string): boolean {
  const b = bridge();
  if (!b) return false;
  b.saveText(filename, mime, text);
  return true;
}

/** A bookmark shared from another app that has not been handled yet (null when none). */
export function takeSharedBookmark(): SharedBookmark | null {
  const raw = bridge()?.takeShared();
  if (!raw) return null;
  try {
    const { text, subject } = JSON.parse(raw) as { text?: string; subject?: string };
    return parseSharedText(text, subject);
  } catch { return null; }
}

/** Matches the Android bars to the page. Reads the real background colour, so every theme works. */
export function syncAndroidBars(): void {
  const b = bridge();
  if (!b) return;
  // The page background lives in a CSS variable (the body itself is transparent): read it through a probe element.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;background:var(--bg)';
  document.body.appendChild(probe);
  const css = getComputedStyle(probe).backgroundColor; // "rgb(14, 15, 18)"
  probe.remove();
  const m = /(\d+)[^\d]+(\d+)[^\d]+(\d+)/.exec(css);
  const [r, g, bl] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [255, 255, 255];
  const dark = (0.299 * r + 0.587 * g + 0.114 * bl) < 128;
  b.setBars(dark, (0xff << 24) | (r << 16) | (g << 8) | bl);
}

/** The Android Back button asks the page first. The handler returns true when it used the press (closed a dialog, a menu…). */
export function setAndroidBackHandler(handler: (() => boolean) | null): void {
  (window as Win).__beelineBack = handler ?? undefined;
}
