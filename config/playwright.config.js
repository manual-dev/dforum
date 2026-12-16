import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '../src',
  testMatch: '**/*.e2e.jsx',
  workers: 4,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3030',
    channel: 'chrome',
    launchOptions: { executablePath: process.env.CHROME_BIN }
  },
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:3030',
    reuseExistingServer: !process.env.CI
  }
})
