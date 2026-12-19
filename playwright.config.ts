import { defineConfig, devices } from '@playwright/test'

// chromium and webkit run on the Vite dev server (no service worker). offline runs on a production build served by
// `vite preview` on :4173, where the service worker registers (p5-device-offline D5).
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:5173' },
  webServer: [
    { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true },
    {
      command: 'node scripts/fetch-models.mjs && npx vite build && node scripts/build-offline.mjs && npx vite preview --port 4173 --strictPort --bypass-lock',
      url: 'http://localhost:4173',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      testIgnore: /offline\.spec/,
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
    },
    { name: 'webkit', testIgnore: /offline\.spec/, use: { ...devices['iPad (gen 7)'] } },
    {
      name: 'offline',
      testMatch: /offline\.spec/,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4173', launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
    },
  ],
})
