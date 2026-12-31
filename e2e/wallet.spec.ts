import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
test("dashboard and navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample profile" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("AVAILABLE BALANCE")).toBeVisible();
  await page.getByRole("link", { name: "Spend planner" }).click();
  await expect(
    page.getByRole("heading", { name: "Spend plan builder" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Duplicate scenario" }).click();
  await expect(
    page.getByRole("combobox", { name: "Scenario", exact: true }),
  ).toContainText("Copy");
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Scenario", exact: true }),
  ).toContainText("Copy");
});
test("themes and accessibility", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample profile" }).click();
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
  await page.getByRole("button", { name: "Explore sample profile" }).click();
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
  await page.getByLabel("Category", { exact: true }).selectOption("Materials");
  await page
    .getByLabel("Subcategory", { exact: true })
    .selectOption("Textbooks");
  await page.getByLabel("Amount in dollars").fill("50");
  await page.getByLabel("Provider", { exact: true }).fill("Test vendor");
  await page
    .getByLabel("Relationship to participant", { exact: true })
    .selectOption("none");
  await page.getByLabel("Provider is preapproved").check();
  await page.getByLabel("Applicable category conditions are confirmed").check();
  await expect(
    page.getByText("Passes configured checks", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to plan" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Expense saved locally.",
  );
  await page.getByRole("link", { name: "Expense ledger" }).click();
  await expect(page.getByText("Textbook", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Record paid" }).click();
  await expect(page.getByText(/Materials · Paid externally/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Materials · Paid externally/)).toBeVisible();
});
test("cap checks, profile switching and checklist persistence", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample profile" }).click();
  await page
    .getByLabel("Student profile")
    .selectOption({ label: "Demo · Homeschool" });
  await page.getByRole("link", { name: "Expense checker" }).click();
  await page.getByRole("button", { name: "Check a purchase" }).click();
  await page.getByLabel("Description").fill("Test device");
  await page.getByLabel("Category", { exact: true }).selectOption("Technology");
  await page
    .getByLabel("Subcategory", { exact: true })
    .selectOption("Hardware");
  await page.getByLabel("Amount in dollars").fill("201");
  await expect(
    page.getByText("Exceeds spending cap", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Checklists" }).click();
  await page.getByLabel("Verify program eligibility").check();
  await page.reload();
  await expect(page.getByLabel("Verify program eligibility")).toBeChecked();
  await page
    .getByLabel("Student profile")
    .selectOption({ label: "Demo · Private school" });
  await expect(page.getByLabel("Verify program eligibility")).not.toBeChecked();
});
test("export, reset and restore a backup", async ({ page }) => {
  const { readFile } = await import("node:fs/promises");
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample profile" }).click();
  await page.getByRole("link", { name: "Reports" }).click();
  const csvEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await csvEvent).suggestedFilename()).toContain(".csv");
  await page.getByRole("link", { name: "Settings" }).click();
  const backupEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const backup = await backupEvent;
  const path = await backup.path();
  if (!path) throw Error("Missing backup");
  const data = await readFile(path);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete all local data" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  page.once("dialog", (d) => d.accept());
  const restoredPageLoad = page.waitForEvent("load");
  await page.getByLabel("Restore backup").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: data,
  });
  await restoredPageLoad;
  await expect(page.getByLabel("Student profile")).toContainText(
    "Demo · Private school",
  );
});
