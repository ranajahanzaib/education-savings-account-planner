import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3107" },
  webServer: {
    command: "pnpm dev --port 3107",
    url: "http://localhost:3107",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
