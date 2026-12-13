import { setTheme } from "./theme";
import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

test.use({ channel: "msedge", viewport: { width: 1440, height: 900 } });

test("all studio pages share the persistent animated theme toggle", async ({ page }) => {
  const output = resolve(process.cwd(), "../../.impeccable/review/appearance");
  await mkdir(output, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(process.env.MOCKUP_SMOKE_URL!);
  await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
  const sample = page.getByRole("button", { name: "Try a sample", exact: true });
  if (await sample.isVisible()) await sample.click();
  const canvas = page.locator(".canvas-stage canvas").first();
  await expect(canvas).toBeVisible();
  await expect(page.getByText("Mockup preview", { exact: true })).toBeVisible();
  // Before a manual choice, the icon follows Windows appearance.
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const toggle = page.locator(".theme-toggle");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const routes = ["Layout Designer", "Assets", "Templates", "Batch Studio", "Scene Studio", "System Centre"];
  for (const theme of ["light", "dark"] as const) {
    await setTheme(page, theme);
    for (const [index, name] of routes.entries()) {
      await page.getByRole("link", { name, exact: true }).click();
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.getByRole("button", { name: `Switch to ${theme === "light" ? "dark" : "light"} theme` })).toBeVisible();
      const palette = await page.locator(".workspace").evaluate(element => ({
        background: getComputedStyle(element).backgroundColor,
        foreground: getComputedStyle(element).color,
      }));
      expect(palette.background).toBe(theme === "light" ? "oklch(0.98 0.006 85)" : "oklch(0.17 0.008 250)");
      expect(palette.foreground).toBe(theme === "light" ? "oklch(0.19 0.01 60)" : "oklch(0.95 0.005 250)");
      if (index === 0) await expect(page.getByText("Mockup preview", { exact: true })).toBeVisible();
      if (index === 1) {
        await expect(page.locator(".asset-thumbnail img")).toHaveCount(2);
        await expect.poll(() => page.locator(".asset-thumbnail img").evaluateAll(images =>
          images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      }
      if (index === 2) {
        const placeholder = await page.getByPlaceholder("Search title or tag").evaluate(element =>
          getComputedStyle(element, "::placeholder").color);
        expect(placeholder).toBe(theme === "light" ? "oklch(0.45 0.012 65)" : "oklch(0.71 0.01 250)");
      }
      await page.screenshot({ path: resolve(output, `${index}-${theme}-desktop.png`), fullPage: true });
      await page.setViewportSize({ width: 390, height: 850 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await page.screenshot({ path: resolve(output, `${index}-${theme}-mobile.png`), fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.reload();
    await expect(page.getByRole("button", { name: `Switch to ${theme === "light" ? "dark" : "light"} theme` })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    // Explicit choices override the opposite Windows preference.
    await page.emulateMedia({ colorScheme: theme === "light" ? "dark" : "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  }
  await page.getByRole("link", { name: "Layout Designer", exact: true }).click();
  await expect(canvas).toBeVisible();
  await expect(page.getByText("Mockup preview", { exact: true })).toBeVisible();
  await setTheme(page, "light");
  const pixels = await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  await setTheme(page, "dark");
  expect(await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())).toBe(pixels);
  await expect(toggle).toBeFocused();
  // Repeated activation remains usable and reduced motion removes rotation.
  await expect(toggle.locator("svg").first()).toHaveCSS("transform", "none");
  await expect(toggle.locator("svg").first()).toHaveCSS("transition-duration", "0.08s");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await toggle.click();
  await expect(toggle.locator("svg").first()).toHaveCSS("transition-duration", "0.24s, 0.16s");
  expect(errors).toEqual([]);
});
