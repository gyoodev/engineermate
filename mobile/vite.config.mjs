import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'mobile',
  base: './',
  envDir: false,
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@/firebase': resolve('mobile/local-profile.ts'),
      'firebase/firestore': resolve('mobile/local-profile.ts'),
      '@': resolve('src'),
    },
  },
  css: { postcss: process.cwd() },
  build: {
    target: ['safari15', 'chrome93'],
    reportCompressedSize: false,
    rollupOptions: {
      input: [resolve('mobile/index.html'), resolve('mobile/offline.html')],
      onwarn(warning, warn) {
        // All of this bundle runs on the client; Next's boundary is redundant.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client')) return;
        warn(warning);
      },
    },
  },
});
