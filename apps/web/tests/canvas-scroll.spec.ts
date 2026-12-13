import { expect, test } from "@playwright/test";

test.use({ channel: "msedge", viewport: { width: 1440, height: 900 } });

test("Alt wheel pans the canvas without changing placement or zoom", async ({ page }) => {
  await page.goto(process.env.MOCKUP_SMOKE_URL!);
  await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
  const sample = page.getByRole("button", { name: "Try a sample", exact: true });
  if (await sample.isVisible()) await sample.click();
  const stage = page.locator(".canvas-stage");
  const canvas = stage.locator("canvas").first();
  await expect(canvas).toBeVisible();
  await expect(page.getByText("Mockup preview", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Fit to canvas", exact: true }).click();
  const before = await canvas.screenshot();
  const scroll = (altKey: boolean, shiftKey = false, deltaMode = 0) => stage.evaluate((element, options) => {
    const event = new WheelEvent("wheel", { ...options, deltaY: 48, bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  }, { altKey, shiftKey, deltaMode });
  expect(await scroll(false)).toBe(false);
  expect(await scroll(true)).toBe(true);
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
  await page.getByRole("button", { name: "Fit to canvas", exact: true }).click();
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(true);
  expect(await scroll(true, true, 1)).toBe(true);
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
  await expect(page.locator(".zoom-readout")).toHaveText("100%");
  await page.screenshot({ path: "../../runtime/canvas-scroll-review/scroll.png" });
});
