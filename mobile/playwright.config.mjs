import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '../tests',
  testMatch: 'mobile.spec.ts',
  timeout: 90000,
  outputDir: '../build/mobile-tests',
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --config mobile/vite.config.mjs --host 127.0.0.1 --port 4612 --strictPort',
    cwd: process.cwd(),
    url: 'http://127.0.0.1:4612',
  },
  use: {
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
});
