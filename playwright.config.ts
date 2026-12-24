import { defineConfig } from '@playwright/test';
import { ADDRESS } from './tools/serve-dist.ts';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: ADDRESS, trace: 'retain-on-failure' },
  webServer: { command: 'node tools/serve-dist.ts', url: ADDRESS },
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
      name: 'mouse',
      testMatch: 'mouse/**',
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
});
