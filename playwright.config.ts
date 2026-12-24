import { defineConfig } from '@playwright/test';
import { MOUNT, PORT } from './tools/serve-dist.ts';

const address = `http://localhost:${PORT}${MOUNT}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: address, trace: 'retain-on-failure' },
  webServer: { command: 'node tools/serve-dist.ts', url: address },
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
  ],
});
