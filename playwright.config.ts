import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "network-play.spec.ts",
  timeout: 30_000,
  fullyParallel: false,
  use: {
    baseURL: "http://127.0.0.1:3000",
    // The development Macs already ship Chrome. Using that channel avoids a
    // second, large browser download while retaining Playwright's mobile APIs.
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "dune-desktop", testMatch: /dune-(layout|imperium)\.spec\.ts/, use: { viewport: { width: 1920, height: 1080 } } },
    { name: "android-compact", use: { viewport: { width: 360, height: 640 } } },
    { name: "phone-portrait", use: { viewport: { width: 390, height: 844 } } },
    { name: "phone-landscape", use: { viewport: { width: 844, height: 390 } } },
  ],
  webServer: {
    command: "npx next dev --webpack --hostname 127.0.0.1",
    url: "http://127.0.0.1:3000/boardgames/zh/",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
