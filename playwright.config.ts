import { defineConfig } from '@playwright/test'

/** Only what needs a real browser: cookies, and what leaves the page. Everything else is in Vitest. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  globalSetup: './e2e/build.ts',
  use: { channel: process.env.CI ? undefined : 'chrome', reducedMotion: 'reduce' },
})
