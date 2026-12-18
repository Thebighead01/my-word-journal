import { defineConfig } from "@playwright/test";

// Tests run against the static export in ./out (pnpm build first).
// Set PW_CHROME=/path/to/chrome to use a locally installed browser.
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  fullyParallel: false,
  use: {
    baseURL: "http://127.0.0.1:4321",
    launchOptions: process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {},
  },
  webServer: {
    command: "python3 -m http.server 4321 --bind 127.0.0.1 --directory out",
    url: "http://127.0.0.1:4321",
    reuseExistingServer: true,
  },
});
