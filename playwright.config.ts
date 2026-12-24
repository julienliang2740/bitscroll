import { defineConfig } from '@playwright/test';
import { SHIPPED, WITH_KIT_BOOKS } from './tools/plain-host.ts';

/** Chromium unless asked otherwise. iPhones and iPads run WebKit, so CI goes through everything in both. */
const browserName = process.env['BROWSER'] === 'webkit' ? 'webkit' : 'chromium';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { browserName, baseURL: WITH_KIT_BOOKS, trace: 'retain-on-failure' },
  webServer: { command: 'node tools/plain-host.ts', url: SHIPPED },
  projects: [
    {
      name: 'phone',
      testMatch: ['both/**', 'phone/**'],
      use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
    {
      name: 'ipad',
      testMatch: ['both/**', 'ipad/**'],
      use: { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true },
    },
    {
      name: 'shipped',
      testMatch: 'shipped/**',
      use: { baseURL: SHIPPED, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
    {
      name: 'mouse',
      testMatch: 'mouse/**',
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
});
