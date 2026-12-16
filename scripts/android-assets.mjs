// Copies the Android build of the web app (dist/android) into the Android project assets: android/app/src/main/assets/app
// Run after `npm run build:android`. Files are overwritten; nothing is deleted.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
const src = 'dist/android', dst = 'android/app/src/main/assets/app';
if (!existsSync(src)) { console.error('dist/android not found: run "npm run build:android" first'); process.exit(1); }
mkdirSync(dst, { recursive: true });
cpSync(src, dst, { recursive: true, force: true });
console.log('copied', src, '->', dst);
