import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

test.use({ channel: "msedge", viewport: { width: 1440, height: 900 } });
const root = resolve(process.cwd(), "../..");
const folder = resolve(root, "runtime/smoke-review");

test("the local workflow imports, edits, persists, and exports in both themes", async ({ page }) => {
  const url = process.env.MOCKUP_SMOKE_URL;
  if (!url) throw new Error("Supply MOCKUP_SMOKE_URL from the test launcher.");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  const origin = new URL(url).origin;
  await page.route("**/*", (route) => {
    const target = new URL(route.request().url());
    return target.origin === origin ? route.continue() : route.abort();
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url);
  await expect(page.getByText("Local service ready")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Start with a room" })).toBeVisible();
  await page.screenshot({ path: resolve(folder, "empty-light.png") });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to workspace" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  for (const name of ["Assets", "Templates", "Batch Studio", "System Centre", "Layout Designer"]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    if (name === "System Centre") await expect(page.getByText("Optional · not configured")).toBeVisible();
  }

  const appearance = page.getByRole("combobox", { name: "Appearance" });
  await expect(appearance).toHaveValue("system");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await appearance.selectOption("light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  for (const { button, file } of [
    { button: "Replace room", file: "sample-room.png" },
    { button: "Replace poster", file: "sample-poster.png" },
  ]) {
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: button, exact: true }).first().click();
    await (await chooser).setFiles(resolve(root, "fixtures", file));
  }
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  const topLeft = page.getByRole("spinbutton", { name: "Top left X percent" });
  await expect(topLeft).toBeEnabled();
  await topLeft.fill("42");
  await topLeft.press("Enter");
  await page.getByRole("button", { name: "Reset placement" }).press("Enter");
  await expect(topLeft).toHaveValue("40.7");
  const clear = page.getByRole("button", { name: "Clear artwork" });
  await topLeft.press("Delete");
  await expect(clear).toBeEnabled();
  await clear.press("Delete");
  await expect(clear).toBeFocused();
  await expect(clear).toBeDisabled();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeDisabled();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  const canvas = page.locator(".canvas-panel canvas").first();
  await expect(canvas).toBeVisible();
  const shortcuts = page.getByText("Shortcuts", { exact: true });
  await shortcuts.press("Enter");
  await expect(page.getByText("With the canvas or its tools focused")).toBeVisible();
  await page.screenshot({ path: resolve(folder, "editor-shortcuts-light.png") });
  await shortcuts.press("Enter");
  const stage = page.locator(".canvas-stage");
  await stage.press("Shift+Equal");
  await expect(page.getByText("125%", { exact: true })).toBeVisible();
  await stage.press("Minus");
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  await stage.press("Equal");
  await stage.press("Digit0");
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  await stage.press("p");
  await expect(page.getByRole("button", { name: "Pan canvas" })).toHaveAttribute("aria-pressed", "false");
  await stage.press("Space");
  await expect(page.getByRole("button", { name: "Pan canvas" })).toHaveAttribute("aria-pressed", "true");
  await stage.press("Space");
  await expect(page.getByRole("button", { name: "Pan canvas" })).toHaveAttribute("aria-pressed", "false");
  const box = (await canvas.boundingBox())!;
  const imageWidth = Math.min(box.width - 32, (box.height - 32) * 1.5);
  const imageHeight = imageWidth / 1.5;
  const centerX = box.x + (box.width - imageWidth) / 2 + .506 * imageWidth;
  const centerY = box.y + (box.height - imageHeight) / 2 + .428 * imageHeight;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX + imageWidth * .04, centerY + 6, { steps: 5 });
  await page.mouse.up();
  const leftField = page.getByRole("spinbutton", { name: "Top left X percent" });
  await expect.poll(async () => Number(await leftField.inputValue())).toBeGreaterThan(44);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(leftField).toHaveValue("40.7");
  const topRightX = box.x + (box.width - imageWidth) / 2 + .605 * imageWidth;
  const topRightY = box.y + (box.height - imageHeight) / 2 + .205 * imageHeight;
  await page.mouse.move(topRightX, topRightY);
  await page.mouse.down();
  await page.mouse.move(topRightX - 16, topRightY + 8, { steps: 5 });
  await page.mouse.up();
  const topRightField = page.getByRole("spinbutton", { name: "Top right X percent" });
  await expect(topRightField).not.toHaveValue("60.5");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(topRightField).toHaveValue("60.5");
  await topLeft.fill("42");
  await topLeft.press("Enter");
  await expect(topLeft).toHaveValue("42");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(topLeft).toHaveValue("40.7");
  await page.keyboard.press("Control+Shift+z");
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(topLeft).toHaveValue("42");
  await expect(canvas).toBeVisible();
  await page.screenshot({ path: resolve(folder, "editor-light.png") });
  const canvasPixels = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  const withEdges = await canvasPixels();
  await canvas.click({ position: { x: 5, y: 5 } });
  const editEdges = page.getByRole("button", { name: "Edit edges", exact: true });
  await expect(editEdges).toBeVisible();
  await expect.poll(canvasPixels).not.toBe(withEdges);
  await editEdges.press("Enter");
  await expect.poll(canvasPixels).toBe(withEdges);
  await page.getByRole("button", { name: "Done editing edges" }).press("Enter");
  await page.reload();
  await expect(editEdges).toBeVisible();

  async function exportHash() {
    const pending = page.waitForEvent("download");
    await stage.press("Control+Enter");
    const download = await pending;
    return createHash("sha256").update(await readFile(await download.path())).digest("hex");
  }
  const light = await exportHash();
  const lightCanvas = await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  await appearance.selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(topLeft).toHaveValue("42");
  expect(await exportHash()).toBe(light);
  expect(await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())).toBe(lightCanvas);
  await page.screenshot({ path: resolve(folder, "editor-dark.png") });
  await page.setViewportSize({ width: 1050, height: 780 });
  await page.screenshot({ path: resolve(folder, "editor-dark-compact.png") });
  expect(errors).toEqual([]);
});
