import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

test.use({ channel: "msedge", viewport: { width: 1440, height: 1000 } });

test("System Centre groups hardware and supports explicit model setup with recovery", async ({ page }) => {
  const output = resolve(process.cwd(), "../../.impeccable/review/system");
  await mkdir(output, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.MOCKUP_SMOKE_URL!);
  await page.getByRole("link", { name: "System Centre", exact: true }).click();
  await page.getByLabel("Appearance").selectOption("light");
  await expect(page.getByRole("heading", { name: "Your studio is ready" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Graphics & GPU" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Storage", exact: true })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Stable Diffusion 1.5/ })).toBeChecked();
  await page.getByRole("radio", { name: /Stable Diffusion 1.5/ }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: /SDXL/ })).toBeChecked();
  await expect(page.getByText("1024 × 1024 px", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Install SDXL", exact: true }).click();
  await expect(page.getByRole("region", { name: "Review model download" })).toBeVisible();
  let requested = false;
  const capability = await page.evaluate(() => sessionStorage.getItem("studio-capability"));
  const result = await page.request.get(new URL("/api/model-install", page.url()).href,
    { headers: { Authorization: "Bearer " + capability } });
  const initial = await result.json();
  let state = initial;
  await page.route("**/api/model-install", async route => {
    if (route.request().method() === "POST") {
      expect(route.request().postDataJSON()).toEqual({ model: "sdxl", acceptDownload: true });
      requested = true;
      state = { ...initial, installation: { state: "downloading", model: "sdxl", downloaded: 123456, total: 6970732324 } };
      await route.fulfill({ status: 202, json: state.installation });
    } else await route.fulfill({ json: state });
  });
  expect(requested).toBe(false);
  await page.screenshot({ path: resolve(output, "review-light.png"), fullPage: true });
  await page.getByRole("button", { name: "Download & install", exact: true }).click();
  await expect(page.getByRole("progressbar", { name: "Model download" })).toBeVisible();
  expect(requested).toBe(true);
  await page.route("**/api/model-install/cancel", async route => {
    state = { ...initial, installation: { state: "cancelled", model: "sdxl", error: "Partial downloads are kept for resume." } };
    await route.fulfill({ json: state.installation });
  });
  await page.getByRole("button", { name: "Cancel installation" }).click();
  await expect(page.getByRole("button", { name: "Review & resume" })).toBeVisible();
  await page.getByRole("button", { name: "Review & resume" }).click();
  await expect(page.getByRole("button", { name: "Download & install" })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  state = initial;
  await page.getByRole("button", { name: "Refresh status" }).click();
  await page.getByRole("radio", { name: /Stable Diffusion 1.5/ }).check();
  await page.screenshot({ path: resolve(output, "desktop-light.png"), fullPage: true });
  await page.getByLabel("Appearance").selectOption("dark");
  await page.screenshot({ path: resolve(output, "desktop-dark.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 850 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: resolve(output, "mobile-dark.png"), fullPage: true });
  await page.getByLabel("Appearance").selectOption("light");
  await page.screenshot({ path: resolve(output, "mobile-light.png"), fullPage: true });
  state = { ...initial, models: { ...initial.models, sd15: { ...initial.models.sd15, present: true } } };
  await page.getByRole("button", { name: "Refresh status" }).click();
  await page.getByRole("link", { name: "Use in Scene Studio" }).click();
  await expect(page.getByRole("combobox", { name: "Provider", exact: true })).toHaveValue("sd15");
  await page.getByRole("link", { name: "System Centre", exact: true }).click();
  await page.getByRole("link", { name: "Try the illustrated fixture in Scene Studio" }).click();
  await expect(page.getByRole("combobox", { name: "Provider", exact: true })).toHaveValue("fixture");
  await page.getByRole("link", { name: "System Centre", exact: true }).click();
  await page.route("**/api/model-install", route => route.fulfill({ status: 503, json: { message: "Test setup unavailable" } }));
  await page.getByRole("button", { name: "Refresh status" }).click();
  await expect(page.getByRole("button", { name: "Retry model check" })).toBeVisible({ timeout: 15000 });
  await page.route("**/api/readiness", route => route.fulfill({ status: 503, json: { message: "Test service offline" } }));
  await page.getByRole("button", { name: "Refresh status" }).click();
  await expect(page.getByRole("heading", { name: "Local service disconnected" })).toBeVisible({ timeout: 15000 });
  expect(errors).toEqual([]);
});
