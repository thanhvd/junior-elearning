import { defineConfig, devices } from '@playwright/test'

// chromium and webkit run on the Vite dev server (no service worker). offline runs on a production build served by
// `vite preview` on :4173, where the service worker registers (p5-device-offline D5).
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:5173' },
  webServer: [
    { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true },
    {
      // The offline project runs a VITE_COACH=1 build (p6-local-inference 8.2) in its own folder: dist/ stays the deploy build.
      // VITE_MOCK_DRAFTS=1: it also carries the unreleased Mock Test 3–7 packs, for E12 (mt37-release 1.4).
      command: 'node scripts/fetch-models.mjs && VITE_COACH=1 VITE_MOCK_DRAFTS=1 npx vite build --outDir dist-e2e && node scripts/build-offline.mjs dist-e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort --bypass-lock',
      url: 'http://localhost:4173',
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // The flag-off deploy build in dist/ (what the live site serves), for its own offline walk (offline-prod.spec).
      command: 'node scripts/fetch-models.mjs && npx vite build && node scripts/build-offline.mjs && npx vite preview --port 4175 --strictPort --bypass-lock',
      url: 'http://localhost:4175',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      testIgnore: /offline(-prod)?\.spec/,
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
    },
    { name: 'webkit', testIgnore: /offline(-prod)?\.spec/, use: { ...devices['iPad (gen 7)'] } },
    {
      name: 'offline',
      testMatch: /offline\.spec/,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4173', launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
    },
    {
      name: 'offline-prod',
      testMatch: /offline-prod\.spec/,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4175', launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
    },
  ],
})
