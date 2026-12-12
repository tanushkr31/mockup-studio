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
  const box = (await page.locator(".canvas-stage canvas").first().boundingBox())!;
  const width = Math.min(box.width - 32, (box.height - 32) * 1.5);
  const height = width / 1.5;
  const moved = wall.slots[1];
  const x = box.x + (box.width - width) / 2 + width * .5;
  const y = box.y + (box.height - height) / 2 + height * .395;
  await expect(page.getByText("Wall geometry is valid.")).toBeVisible();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + height * .055, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await savedWall()).slots[1].yMm).toBeGreaterThan(moved.yMm + 85);
  expect((await savedWall()).slots[0]).toEqual(wall.slots[0]);
  await page.getByRole("button", { name: "Undo" }).click();
  expect((await savedWall()).slots).toEqual(wall.slots);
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
  await page.getByRole("combobox", { name: "Group artwork" }).press("Space");
  await expect(page.locator("select:open")).toHaveCount(1);
  await page.screenshot({ path: resolve(folder, "dropdown-dark.png") });
  await page.keyboard.press("Escape");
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

  await page.getByRole("button", { name: "Clear artwork", exact: true }).press("Enter");
  expect((await savedWall()).slots[1]).toEqual({ ...assigned.slots[1], artworkId: null });
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByText("Slot position, size and frame", { exact: true }).press("Enter");
  await number("Rotation (°)", "15");
  await page.getByRole("combobox", { name: "Frame finish" }).selectOption("oak");
  await page.getByRole("combobox", { name: "Artwork fit" }).selectOption("cover");
  await page.getByRole("button", { name: "Reset slot settings" }).click();
  expect((await savedWall()).slots[1]).toEqual(assigned.slots[1]);

  await page.getByText("Change layout", { exact: true }).click();
  await page.getByRole("combobox", { name: "Wall preset" }).selectOption("triptych");
  await page.getByRole("button", { name: "Apply preset" }).click();
  const triptych = await savedWall();
  await page.getByRole("button", { name: "Clear group artwork" }).click();
  expect((await savedWall()).splitGroups[0].artworkId).toBeNull();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Clear this panel" }).click();
  wall = await savedWall();
  expect(wall.slots[0]).toEqual({ ...triptych.slots[0], groupId: null, artworkId: null });
  expect(wall.slots.slice(1)).toEqual(triptych.slots.slice(1));
  await page.getByRole("button", { name: "Undo" }).click();

  const remove = page.getByRole("button", { name: "Remove slot", exact: true });
  const slotPicker = page.getByRole("combobox", { name: "Slot", exact: true });
  await slotPicker.press("Delete");
  expect((await savedWall()).slots).toHaveLength(3);
  await expect(page.locator(".canvas-panel canvas").first()).toBeVisible();
  await page.locator(".canvas-stage").press("Delete");
  expect((await savedWall()).slots).toEqual(triptych.slots.slice(1));
  await expect(slotPicker).toBeFocused();
  await remove.press("Enter");
  wall = await savedWall();
  expect(wall.slots).toEqual([{ ...triptych.slots[2], groupId: null, artworkId: triptych.splitGroups[0].artworkId }]);
  expect(wall.splitGroups).toEqual([]);
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  await remove.press("Enter");
  const empty = await savedWall();
  expect(empty).toEqual({ ...wall, slots: [] });
  const add = page.getByRole("button", { name: "Add slots" });
  await expect(add).toBeFocused();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeDisabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(remove).toBeVisible();
  await page.keyboard.press("Control+y");
  await savedWall();
  await page.reload();
  await expect(page.getByText("No slots on this wall. Add a slot to place artwork.")).toBeVisible();
  await expect(page.locator(".canvas-panel canvas").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeDisabled();
  await page.getByRole("link", { name: "Assets", exact: true }).click();
  await expect(page.getByRole("button", { name: "Use for selected slot" })).toHaveCount(0);
  await page.getByRole("link", { name: "Layout Designer", exact: true }).click();
  await page.getByRole("combobox", { name: "Appearance" }).selectOption("light");
  await expect(page.locator(".canvas-panel canvas").first()).toBeVisible();
  await page.screenshot({ path: resolve(folder, "empty-wall-narrow.png"), fullPage: true });
  await add.press("Enter");
  wall = await savedWall();
  expect(wall.slots).toHaveLength(1);
  expect(wall.slots[0].artworkId).toBeNull();
  expect(wall.corners).toEqual(empty.corners);
  const artworkPicker = page.getByRole("combobox", { name: "Slot artwork" });
  await artworkPicker.press("Space");
  await expect(artworkPicker).toHaveCSS("appearance", "base-select");
  await expect(page.locator("select:open")).toHaveCount(1);
  await page.screenshot({ path: resolve(folder, "dropdown-light-narrow.png") });
  await page.keyboard.press("Escape");
  await expect(artworkPicker).toBeFocused();
  await expect(artworkPicker).toHaveValue("");
  await artworkPicker.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(artworkPicker).toHaveValue(triptych.splitGroups[0].artworkId!);
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeEnabled();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".canvas-panel canvas").first()).toBeVisible();
  await page.screenshot({ path: resolve(folder, "slot-actions-light.png") });

  const exitWall = page.getByRole("button", { name: "Switch to single poster" });
  await expect(exitWall).toBeInViewport();
  await expect(page.getByText("Change layout", { exact: true }).locator("..")).not.toHaveAttribute("open");
  await exitWall.focus();
  expect(await exitWall.evaluate((button) => getComputedStyle(button).outlineWidth)).toBe("2px");
  await exitWall.press("Enter");
  await expect(page.getByRole("heading", { name: "Placement", exact: true })).toBeFocused();
  await expect(page.getByRole("group", { name: "Corner positions" })).toBeVisible();
  await expect(exitWall).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(exitWall).toBeInViewport();
  expect((await savedWall()).slots).toHaveLength(1);
  expect(errors).toEqual([]);
});
