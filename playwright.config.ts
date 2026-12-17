import { defineConfig } from '@playwright/test'
const priv = process.env.FLIP04_TEST === 'private'
const port = priv ? 4185 : 4184
const url = 'http://localhost:' + port + '/Flip04/'
export default defineConfig({
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 60000,
  use: { baseURL: url, channel: 'chrome', hasTouch: true },
  webServer: {
    command: priv
      ? 'npm run preview:private -- --strictPort'
      : 'npm run preview -- --port 4184 --strictPort',
    url: url,
    reuseExistingServer: true,
  },
})
