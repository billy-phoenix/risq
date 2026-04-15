const { test, expect } = require("@playwright/test");

test("should navigate to the map page", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Data Map")).toBeVisible();

  await page.locator('a[href="/map"]').click();

  await page.waitForTimeout(1000);

  await expect(page.getByText("Data Displayed")).toBeVisible();
});

test("should navigate to the data table page", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Data Tables")).toBeVisible();

  await page.locator('a[href="/data"]').click();

  await page.waitForTimeout(1000);

  await expect(page.getByRole("button", { name: "Add Data" })).toBeVisible(); // button with add data text
});

test("should add a position using the map", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Data Map")).toBeVisible();

  await page.locator('a[href="/map"]').click();

  await page.waitForTimeout(1000);

  const mapCanvas = page.locator(".maplibregl-canvas").first();

  await expect(mapCanvas).toBeVisible();

  await mapCanvas.click({ position: { x: 400, y: 400 } });

  await page.getByRole("button", { name: "Add Data" }).click();

  // Fill in the new data modal
  await expect(page.getByText("New Data")).toBeVisible();
  await page.getByRole("button", { name: "Friendly" }).click();

  // Locate the input field for "Unit Size" using the <legend> text ("Unit Size")
  const unitSizeInput = page.locator(
    'fieldset:has(legend:has-text("Unit Size")) input:not([disabled])',
  );
  await unitSizeInput.fill("10");

  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add Data" })
    .click();

  // The modal should close
  await expect(page.getByText("New Data")).not.toBeVisible();
});