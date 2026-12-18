import { defineConfig, devices } from "@playwright/test";

const portWeb = Number(process.env.WEB_PORT || 3000);
const portApi = Number(process.env.API_PORT || 4000);
const webUrl = `http://localhost:${portWeb}`;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: webUrl,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: [
    { command: "node ../api/dist/main.js", url: `http://localhost:${portApi}/api/services`, reuseExistingServer: !process.env.CI, timeout: 120_000 },
    { command: "node node_modules/next/dist/bin/next start", url: webUrl, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});
