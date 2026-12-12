import { expect, test } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp } from "node:fs/promises";
import { resolve } from "node:path";

test.use({ channel: "msedge" });

test("plain links, expired sessions and launcher links in the same tab reconnect", async ({ page }) => {
  const base = new URL(process.env.MOCKUP_SMOKE_URL!);
  base.hash = "system";
  let snapshots = 0;
  page.on("websocket", socket => socket.on("framereceived", () => { snapshots++; }));
  await page.addInitScript(() => sessionStorage.setItem("studio-capability", "expired-launch"));
  await page.goto(base.href);
  await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
  await expect(page.getByText("Open the current Studio link from start.ps1.", { exact: true })).toHaveCount(0);
  const current = await page.evaluate(() => sessionStorage.getItem("studio-capability"));
  expect(current).toBeTruthy();
  expect(current).not.toBe("expired-launch");
  await expect.poll(() => snapshots).toBeGreaterThan(0);
  // A fragment-only navigation does not normally reload the document.
  await page.goto(new URL("/#token=" + current, base).href);
  await expect(page).toHaveURL(/#editor$/);
  await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("studio-capability"));
  await page.reload();
  await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Batch Studio", exact: true }).click();
  await expect(page.getByText("Worker disconnected", { exact: false })).toHaveCount(0);
});

test("an existing tab renews its session after a real service restart", async ({ page }) => {
  test.setTimeout(60_000);
  const repo = resolve(process.cwd(), "../..");
  const root = await mkdtemp(resolve(repo, "runtime/session-restart-"));
  const origin = "http://127.0.0.1:8881";
  let token = "before-restart";
  let child: ReturnType<typeof spawn> | undefined;
  async function start() {
    child = spawn(resolve(repo, ".venv/Scripts/python.exe"), ["-m", "mockup_studio.launch"], {
      cwd: repo, windowsHide: true, stdio: "ignore",
      env: { ...process.env, PYTHONPATH: resolve(repo, "backend"), MOCKUP_DATA_ROOT: root,
        MOCKUP_TOKEN: token, MOCKUP_PORT: "8881" },
    });
    await expect.poll(async () => {
      if (child?.exitCode !== null) throw new Error("Session test server exited");
      return fetch(origin + "/api/health").then(r => r.ok).catch(() => false);
    }, { timeout: 15_000 }).toBe(true);
  }
  async function stop() {
    if (!child || child.exitCode !== null) return;
    const stopped = once(child, "exit");
    await fetch(origin + "/api/shutdown", {
      method: "POST", headers: { Origin: origin, Authorization: "Bearer " + token },
    });
    await stopped;
  }
  try {
    await start();
    await page.goto(origin + "/#token=" + token);
    await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
    await stop();
    token = "after-restart";
    await start();
    await page.reload();
    await expect(page.getByText("Local service ready", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem("studio-capability"))).toBe(token);
  } finally { await stop(); }
});
