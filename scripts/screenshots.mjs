import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
const server = spawn(process.execPath, ["scripts/preview.mjs"], {
  env: { ...process.env, PORT: "3118" },
  stdio: "ignore",
});
let browser;
try {
  for (let i = 0; i < 50; i++) {
    try {
      await fetch("http://localhost:3118");
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    headless: true,
  });
  await mkdir("docs/screenshots", { recursive: true });
  for (const [name, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto("http://localhost:3118");
    await page.getByRole("button", { name: "Explore sample profile" }).click();
    await page.getByText("AVAILABLE BALANCE").waitFor();
    await page.screenshot({
      path: "docs/screenshots/" + name + ".png",
      fullPage: true,
    });
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
