import { expect, test } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Layout } from "../src/contracts/layout";

test.use({ channel: "msedge", viewport: { width: 1440, height: 900 } });

test("wall layouts stay editable, exportable, and saved through preset and geometry changes", async ({ page }) => {
  const url = process.env.MOCKUP_SMOKE_URL;
  if (!url) throw new Error("Supply MOCKUP_SMOKE_URL from the test launcher.");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const folder = resolve(process.cwd(), "../../runtime/wall-review");
  await mkdir(folder, { recursive: true });
  await page.goto(url);
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  await page.getByText("Multi-slot wall layout", { exact: true }).click();
  await page.getByRole("button", { name: "Start wall layout" }).click();

  async function savedWall() {
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    const draft = await page.evaluate(async () => {
      const token = sessionStorage.getItem("studio-capability");
      return (await fetch("/api/draft", { headers: { Authorization: "Bearer " + token } })).json();
    }) as Layout;
    expect(draft.wall).toBeTruthy();
    return draft.wall!;
  }
  async function number(label: string, value: string) {
    const field = page.getByRole("spinbutton", { name: label, exact: true });
    await field.fill(value);
    await field.press("Enter");
  }
  async function exportBytes() {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export PNG" }).click();
    return readFile(await (await pending).path());
  }

  let wall = await savedWall();
  expect(wall.slots[2].xMm + wall.slots[2].artworkWidthMm - wall.slots[0].xMm).toBe(951);
  await expect(page.getByText("Wall geometry is valid.")).toBeVisible();
  await page.getByText("Wall calibration and spacing", { exact: true }).click();
  await number("Top left X percent", "18");
  await page.getByRole("checkbox", { name: "Measurements and corners verified" }).check();
  await expect(page.getByText("Calibrated wall", { exact: true })).toBeVisible();
  await page.getByText("Wall calibration and spacing", { exact: true }).click();
  await page.getByText("Change layout", { exact: true }).click();
  await page.getByRole("combobox", { name: "Wall preset" }).selectOption("mixed");
  await page.getByRole("button", { name: "Apply preset" }).click();
  expect((await savedWall()).slots).toHaveLength(5);
  await expect(page.getByText("Wall geometry is valid.")).toBeVisible();
  await page.getByRole("combobox", { name: "Wall preset" }).selectOption("triptych");
  await page.getByRole("button", { name: "Apply preset" }).click();
  await page.getByText("Change layout", { exact: true }).click();

  await page.getByRole("combobox", { name: "Gap policy" }).selectOption("no-image-loss");
  wall = await savedWall();
  expect(wall.splitGroups[0].gapPolicy).toBe("no-image-loss");
  expect(wall.corners[0].x).toBe(.18);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("combobox", { name: "Gap policy" })).toHaveValue("skip-gaps");
  await page.getByRole("button", { name: "Redo" }).click();
  await savedWall();
  await page.route("**/api/render?preview=true", (route) => route.fulfill({
    status: 429, json: { message: "Another mockup is rendering." },
  }), { times: 1 });
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Gap policy" })).toHaveValue("no-image-loss");
  await expect(page.getByText("Calibrated wall", { exact: true })).toBeVisible();
  await expect(page.locator(".canvas-panel canvas").first()).toBeVisible();

  const appearance = page.getByRole("combobox", { name: "Appearance" });
  await appearance.selectOption("light");
  const light = await exportBytes();
  await page.screenshot({ path: resolve(folder, "triptych-light.png") });
  await appearance.selectOption("dark");
  expect(await exportBytes()).toEqual(light);
  await page.screenshot({ path: resolve(folder, "triptych-dark.png") });
  await page.getByText("Slot position, size and frame", { exact: true }).press("Enter");
  await number("Rotation (°)", "15");
  await expect(page.getByText(/needs level, equal-height apertures/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeDisabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  await page.getByText("Obstacles (0)", { exact: true }).click();
  await page.getByRole("button", { name: "Add obstacle" }).click();
  await number("Obstacle X (mm)", "400");
  await number("Obstacle Y (mm)", "350");
  await expect(page.getByText(/intersects Obstacle 1/).first()).toBeVisible();
  await page.getByRole("button", { name: "Remove obstacle" }).click();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();

  await page.setViewportSize({ width: 390, height: 850 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("spinbutton", { name: "Width (mm)", exact: true }).focus();
  expect(await page.getByRole("spinbutton", { name: "Width (mm)", exact: true }).evaluate(
    (input) => getComputedStyle(input).outlineWidth)).toBe("2px");
  await expect(page.getByText("Updating preview…", { exact: true })).toBeHidden();
  await page.screenshot({ path: resolve(folder, "triptych-narrow.png"), fullPage: true });

  await page.getByText("Change layout", { exact: true }).click();
  await page.getByRole("combobox", { name: "Wall preset" }).selectOption("custom");
  await page.getByRole("button", { name: "Apply preset" }).click();
  await page.getByRole("button", { name: "Set landscape" }).click();
  await number("Width (mm)", "455");
  await number("X (mm)", "303");
  await page.getByRole("button", { name: "Snap to 10 mm grid" }).click();
  await expect(page.getByRole("spinbutton", { name: "X (mm)", exact: true })).toHaveValue("300");
  await page.getByRole("button", { name: "Align", exact: true }).click();
  await expect(page.getByRole("spinbutton", { name: "X (mm)", exact: true })).toHaveValue("572.5");
  await page.getByRole("spinbutton", { name: "Quantity" }).fill("2");
  await page.getByRole("button", { name: "Add slots" }).click();
  wall = await savedWall();
  expect(wall.slots.map(({ artworkWidthMm, artworkHeightMm }) => [artworkWidthMm, artworkHeightMm]))
    .toEqual([[455, 300], [455, 300], [455, 300]]);
  await page.getByRole("link", { name: "Assets", exact: true }).click();
  await page.getByRole("listitem").filter({ hasText: "sample-room.png" })
    .getByRole("button", { name: "Use for selected slot" }).click();
  const assigned = await savedWall();
  expect(assigned.slots[1].artworkId).not.toBe(wall.slots[1].artworkId);
  expect(assigned.slots[0].artworkId).toBe(wall.slots[0].artworkId);
  expect(assigned.slots[2].artworkId).toBe(wall.slots[2].artworkId);
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  expect(errors).toEqual([]);
});
