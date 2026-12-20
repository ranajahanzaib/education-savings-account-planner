import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "apps/**/*.test.tsx"],
    setupFiles: ["fake-indexeddb/auto"],
  },
});
