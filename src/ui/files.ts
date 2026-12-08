import { IS_NATIVE } from '../browser/api';

/** Save text as a file download. In the Android app the file is written to cache and handed to the share sheet (Save to Drive, Files, email...). */
export function downloadText(filename: string, text: string, mime: string): void {
  if (IS_NATIVE) { void shareNative(filename, text); return; }
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function shareNative(filename: string, text: string): Promise<void> {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: filename, files: [uri], dialogTitle: 'Save or send your file' }).catch(() => undefined); // closing the sheet is not an error
}

export const today = (): string => new Date().toISOString().slice(0, 10);

export const readFileText = (f: File): Promise<string> => f.text();
