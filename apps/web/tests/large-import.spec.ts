import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

test.use({ channel: "msedge" });

test("single and folder imports accept files above 24 MiB", async ({ page }) => {
  test.setTimeout(60000);
  const image = await readFile(resolve(process.cwd(), "../../fixtures/sample-poster.png"));
  // A valid PNG with trailing bytes exercises the byte cap without a huge browser bitmap.
  const single = Buffer.concat([image, Buffer.alloc(25 * 1024 * 1024)]);
  const folderImage = Buffer.concat([single, Buffer.from("folder")]);
  const folder = await mkdtemp(resolve(tmpdir(), "studio-large-import-"));
  await writeFile(resolve(folder, "large-folder.png"), folderImage);
  await page.goto(process.env.MOCKUP_SMOKE_URL!);
  await page.getByRole("link", { name: "Assets", exact: true }).click();

  for (const entry of [
    { button: "Import image", name: "large-single.png", data: single },
    { button: "Import folder", name: "large-folder.png", data: folderImage },
  ]) {
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: entry.button, exact: true }).click();
    const uploaded = page.waitForResponse(response =>
      new URL(response.url()).pathname === "/api/assets" && response.request().method() === "POST");
    const picker = await chooser;
    await picker.setFiles(entry.button === "Import folder" ? folder : {
      name: entry.name, mimeType: "image/png", buffer: entry.data,
    });
    const response = await uploaded;
    expect(response.status()).toBe(200);
    await expect(page.getByText(entry.name, { exact: true })).toBeVisible();
    // Large request bodies can evict the upload response from Chromium's inspector cache.
    const token = await page.evaluate(() => sessionStorage.getItem("studio-capability"));
    const library = await page.request.get(response.url(), {
      headers: { Authorization: "Bearer " + token },
    });
    expect(await library.json()).toEqual(expect.arrayContaining([expect.objectContaining({
      bytes: entry.data.length, id: createHash("sha256").update(entry.data).digest("hex"),
    })]));
  }
});
