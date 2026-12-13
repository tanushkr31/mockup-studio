import { expect, test } from "@playwright/test";
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTheme } from "./theme";

test.use({ channel: "msedge", viewport: { width: 1440, height: 900 } });

test("shared rename utility previews, cancels, recovers and preserves files", async ({ page }) => {
  const folder = await realpath(await mkdtemp(join(tmpdir(), "studio-rename-ui-")));
  const output = resolve("../../.impeccable/review/renames");
  await mkdir(output, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  try {
    for (let i = 0; i < 60; i++) await writeFile(join(folder,
      i === 0 ? "a-" + "long-source-name-".repeat(12) + ".png" : `art-${String(i).padStart(3, "0")}.png`), `original-${i}`);
    await page.goto(process.env.MOCKUP_SMOKE_URL!);
    await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Utilities", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Rename files", exact: true })).toBeVisible();
    await page.getByLabel("Folder path", { exact: true }).fill(folder);
    await page.getByLabel("Filename prefix", { exact: true }).fill("TRAVEL");
    await page.getByLabel("Filename prefix", { exact: true }).press("Tab");
    await expect(page.getByRole("button", { name: "Preview names", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "60 files to rename" })).toBeVisible();
    expect(await readFile(join(folder, "art-001.png"), "utf8")).toBe("original-1");
    for (const theme of ["light", "dark"] as const) {
      await setTheme(page, theme);
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await page.screenshot({ path: join(output, `${theme}-${width}.png`), fullPage: true });
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("link", { name: "Batch Studio", exact: true }).click();
    await page.getByText("Rename source files before importing", { exact: true }).click();
    await expect(page.getByLabel("Folder path", { exact: true })).toHaveValue(folder);
    await expect(page.getByRole("heading", { name: "60 files to rename" })).toBeVisible();
    await page.screenshot({ path: join(output, "batch-desktop.png"), fullPage: true });
    // Delay a real response to make the cancellation boundary deterministic.
    await page.route("**/api/renames/*/advance", async route => {
      const response = await route.fetch();
      await new Promise(resolve => setTimeout(resolve, 350));
      await route.fulfill({ response });
    });
    await page.getByRole("button", { name: "Rename 60 files", exact: true }).click();
    await page.getByRole("button", { name: "Cancel after current group" }).click();
    await expect(page.getByRole("button", { name: "Resume rename" })).toBeEnabled();
    await expect(page.getByText("25 of 60 renamed", { exact: false })).toBeVisible();
    await page.reload();
    await page.getByText("Rename source files before importing", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Resume rename" })).toBeEnabled();
    await page.getByRole("button", { name: "Resume rename" }).click();
    await page.getByRole("link", { name: "Utilities", exact: true }).click();
    await expect(page.getByText("60 of 60 renamed · Complete", { exact: true })).toBeVisible();
    expect((await readdir(folder)).every(name => /^TRAVEL\d{4}\.png$/.test(name))).toBe(true);
    expect(await readFile(join(folder, "TRAVEL0001.png"), "utf8")).toBe("original-0");
    await page.getByRole("button", { name: "Preview names", exact: true }).click();
    await expect(page.getByText("These files already match this prefix and sequence.")).toBeVisible();
    await page.screenshot({ path: join(output, "complete.png"), fullPage: true });
    await page.getByLabel("Filename prefix", { exact: true }).fill("bad/name");
    await page.getByRole("button", { name: "Preview names", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("invalid filename characters");
    await page.screenshot({ path: join(output, "invalid-prefix.png"), fullPage: true });
    await page.getByLabel("Folder path", { exact: true }).fill(join(folder, "missing"));
    await page.getByLabel("Filename prefix", { exact: true }).fill("X");
    await page.getByRole("button", { name: "Preview names", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Folder unavailable");
    const empty = join(folder, "empty");
    await mkdir(empty);
    await page.getByLabel("Folder path", { exact: true }).fill(empty);
    await page.getByRole("button", { name: "Preview names", exact: true }).click();
    await expect(page.getByText("This folder has no files to rename.")).toBeVisible();
    await page.screenshot({ path: join(output, "empty.png"), fullPage: true });
    expect(errors).toEqual([]);
  } finally { await rm(folder, { recursive: true, force: true }); }
});
