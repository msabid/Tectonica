// Browser tests. Run: npm test   (starts a local static server on port 8765)
const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:8765/',
    viewport: { width: 1280, height: 900 },
    trace: 'off',
    // Use a preinstalled Chromium when one is provided (e.g. PW_CHROMIUM=/opt/pw-browsers/chromium)
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  webServer: { command: 'python3 -m http.server 8765', stdout: 'ignore', stderr: 'ignore', url: 'http://localhost:8765/', reuseExistingServer: !process.env.CI },
});
