import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { buildManifest } from './scripts/manifest.mjs';
import { pwaFiles } from './scripts/pwa-plugin.mjs';
import { readFileSync } from 'node:fs';

const version = JSON.parse(readFileSync('./package.json', 'utf8')).version as string;

export default defineConfig(({ mode }) => {
  const target = mode === 'firefox' ? 'firefox' : 'chrome';
  if (mode === 'web') {
    // The installable phone app (PWA): the same dashboard in a web page, with its own storage and an offline copy.
    return {
      base: './',
      publicDir: false,
      define: { __TARGET__: JSON.stringify('web'), __APP_VERSION__: JSON.stringify(version) },
      plugins: [react(), pwaFiles()],
      build: {
        outDir: 'dist/web', emptyOutDir: true, target: 'es2022', sourcemap: false,
        rollupOptions: { input: { index: resolve('index.html') } as Record<string, string>, output: { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } },
      },
    };
  }
  if (mode === 'viewer') {
    // The phone page: one HTML file, built separately and inlined by scripts/build-viewer.mjs.
    return {
      base: './',
      publicDir: false,
      define: { __TARGET__: JSON.stringify('chrome'), __APP_VERSION__: JSON.stringify(version) },
      plugins: [react()],
      build: {
        outDir: 'dist/viewer', emptyOutDir: true, target: 'es2022', sourcemap: false, cssCodeSplit: false, assetsInlineLimit: 1_000_000,
        rollupOptions: { input: { viewer: resolve('viewer.html') } as Record<string, string>, output: { inlineDynamicImports: true, entryFileNames: 'assets/viewer.js', assetFileNames: 'assets/viewer[extname]' } },
      },
    };
  }
  const test = process.env.TN_TEST === '1'; // dist/chrome-test: extra permission for e2e only
  return {
    base: './',
    publicDir: 'public',
    define: { __TARGET__: JSON.stringify(target), __APP_VERSION__: JSON.stringify(version) },
    plugins: [
      react(),
      {
        name: 'emit-manifest',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'manifest.json',
            source: JSON.stringify(buildManifest(target, { test }), null, 2),
          });
        },
      },
    ],
    build: {
      outDir: test ? 'dist/chrome-test' : `dist/${target}`,
      emptyOutDir: true,
      target: 'es2022',
      sourcemap: false,
      rollupOptions: {
        input: { newtab: resolve('newtab.html') },
        // Stable names: reloading/updating an unpacked extension overwrites files instead of piling up hashed copies.
        output: { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' },
      },
    },
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
      define: { __TARGET__: JSON.stringify('chrome'), __APP_VERSION__: JSON.stringify(version) },
    },
  };
});
