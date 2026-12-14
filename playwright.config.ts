import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e/.results",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://localhost:5174", locale: "en-GB" },
  webServer: { command: "pnpm dev", url: "http://localhost:5174", reuseExistingServer: true },
});
