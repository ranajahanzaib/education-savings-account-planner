import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("dashboard and navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("AVAILABLE BALANCE")).toBeVisible();
  await page.getByRole("link", { name: "Spend planner" }).click();
  await expect(
    page.getByRole("heading", { name: "Spend plan builder" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Duplicate scenario" }).click();
  await expect(page.getByRole("combobox", { name: "Scenario" })).toContainText(
    "Copy",
  );
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Scenario" })).toContainText(
    "Copy",
  );
});
test("themes and accessibility", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Theme" }).selectOption("light");
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});
test("mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "Checklists" }).click();
  await expect(page.getByRole("heading", { name: "Checklists" })).toBeVisible();
});
test("create a profile and record an expense", async ({ page }) => {
  await page.goto("/onboarding/");
  await page.getByRole("button", { name: "Start setup" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Nickname (optional)").fill("Test student");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Confirmed annual award").fill("10474");
  await page.getByLabel("Received this year").fill("10474");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Save profile" }).click();
  await page.getByRole("link", { name: "Expense checker" }).click();
  await page.getByRole("button", { name: "Check a purchase" }).click();
  await page.getByLabel("Description").fill("Textbook");
  await page.getByLabel("Category").selectOption("Materials");
  await page.getByLabel("Amount in dollars").fill("50");
  await page.getByLabel("Provider").fill("Test vendor");
  await page.getByLabel("Provider is preapproved").check();
  await page.getByLabel("Applicable category conditions are confirmed").check();
  await page.getByRole("button", { name: "Add to plan" }).click();
  await page.getByRole("link", { name: "Expense ledger" }).click();
  await expect(page.getByText("Textbook", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Record paid" }).click();
  await expect(page.getByText(/Paid externally/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Paid externally/)).toBeVisible();
});
