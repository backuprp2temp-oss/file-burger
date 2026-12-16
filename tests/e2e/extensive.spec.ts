/**
 * Extensive E2E & stress tests against the live production server.
 *
 * Covers:
 *  - Password-protected transfer (wrong password rejected, right password completes)
 *  - Multi-file transfer including 0-byte file + ZIP Download All
 *  - Pause & resume synchronization between sender and receiver
 *  - Receiver decline & sender cancel propagation
 *  - Multiple concurrent receivers (4 tabs) + kicking 1 receiver mid-transfer
 *  - HTTP polling fallback (when /ws is unavailable)
 *  - Large file (> 64 MiB) exercising IndexedDbSink
 */

import { test, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

test.use({
  launchOptions: {
    args: ["--disable-features=WebRtcHideLocalIpsWithMdns"],
  },
});

async function createSenderTransfer(
  page: import("@playwright/test").Page,
  files: Array<{ name: string; mimeType: string; buffer: Buffer }> | string[],
  password?: string,
): Promise<string> {
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', files);
  await expect(page).toHaveURL(/\/send$/);

  if (password) {
    await page.getByRole("switch", { name: /require password/i }).click();
    await page.getByLabel(/^password$/i).fill(password);
  }

  await page.getByRole("button", { name: /create transfer/i }).click();
  await page.waitForURL(/\/send\/[0-9A-Z]{12}$/i, { timeout: 30_000 });
  const shareUrl = await page.locator('code[aria-label^="Share link"]').textContent();
  expect(shareUrl).toBeTruthy();
  return shareUrl!;
}

test("password-protected transfer: wrong password fails, right password completes", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  const payload = Buffer.from("top-secret-burger-recipe-" + "S".repeat(256 * 1024), "utf8");
  const shareUrl = await createSenderTransfer(
    page,
    [{ name: "secret.txt", mimeType: "text/plain", buffer: payload }],
    "extra-fries-42",
  );

  const receiverPage = await context.newPage();
  await receiverPage.goto(shareUrl);

  await expect(receiverPage.getByLabel(/password required/i)).toBeVisible({ timeout: 20_000 });
  const acceptBtn = receiverPage.getByRole("button", { name: /accept transfer/i });
  await expect(acceptBtn).toBeDisabled();

  // Wrong password
  await receiverPage.getByLabel(/password required/i).fill("wrong-password");
  await receiverPage.getByRole("button", { name: /unlock/i }).click();
  await expect(receiverPage.getByText(/that password doesn't match/i)).toBeVisible();
  await expect(acceptBtn).toBeDisabled();

  // Correct password
  await receiverPage.getByLabel(/password required/i).fill("extra-fries-42");
  await receiverPage.getByRole("button", { name: /unlock/i }).click();
  await expect(receiverPage.getByText(/password verified/i)).toBeVisible({ timeout: 15_000 });
  await expect(acceptBtn).toBeEnabled();

  await acceptBtn.click();
  await expect(receiverPage.getByText(/burger served/i)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/burger served/i)).toBeVisible({ timeout: 30_000 });

  const downloadPromise = receiverPage.waitForEvent("download");
  await receiverPage.getByRole("button", { name: "Download", exact: true }).click();
  const download = await downloadPromise;
  const downloaded = await readFile((await download.path())!);
  expect(downloaded.equals(payload)).toBe(true);
});

test("multi-file transfer with zero-byte file and ZIP download", async ({ page, context }) => {
  test.setTimeout(120_000);
  const emptyBuf = Buffer.alloc(0);
  const txtBuf = Buffer.from("hello world\n".repeat(5000), "utf8");
  const binBuf = Buffer.alloc(1024 * 1024);
  for (let i = 0; i < binBuf.length; i += 1) binBuf[i] = (i * 13 + 5) & 0xff;

  const shareUrl = await createSenderTransfer(page, [
    { name: "empty.txt", mimeType: "text/plain", buffer: emptyBuf },
    { name: "notes.txt", mimeType: "text/plain", buffer: txtBuf },
    { name: "data.bin", mimeType: "application/octet-stream", buffer: binBuf },
  ]);

  const receiverPage = await context.newPage();
  await receiverPage.goto(shareUrl);
  await expect(receiverPage.getByText(/someone wants to send you 3 files/i)).toBeVisible({
    timeout: 20_000,
  });

  await receiverPage.getByRole("button", { name: /accept transfer/i }).click();
  await expect(receiverPage.getByText(/burger served/i)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/burger served/i)).toBeVisible({ timeout: 30_000 });

  // Download All (ZIP)
  const zipDownloadPromise = receiverPage.waitForEvent("download");
  await receiverPage.getByRole("button", { name: /download all \(zip\)/i }).click();
  const zipDownload = await zipDownloadPromise;
  expect(zipDownload.suggestedFilename()).toBe("file-burger-transfer.zip");
  const zipBytes = await readFile((await zipDownload.path())!);
  expect(zipBytes.subarray(0, 2).toString("utf8")).toBe("PK");
  expect(zipBytes.length).toBeGreaterThan(100);
});

test("pause and resume synchronizes sender and receiver", async ({ page, context }) => {
  test.setTimeout(120_000);
  const payload = Buffer.alloc(12 * 1024 * 1024, 0x41);
  const shareUrl = await createSenderTransfer(page, [
    { name: "pausable.bin", mimeType: "application/octet-stream", buffer: payload },
  ]);

  const receiverPage = await context.newPage();
  await receiverPage.goto(shareUrl);
  await receiverPage.getByRole("button", { name: /accept transfer/i }).click();

  await expect(receiverPage.getByRole("button", { name: /^pause$/i })).toBeVisible({
    timeout: 30_000,
  });
  await receiverPage.getByRole("button", { name: /^pause$/i }).click();
  await expect(receiverPage.getByRole("button", { name: /^resume$/i })).toBeVisible();
  // Sender should also see paused state and be able to resume
  await expect(page.getByRole("button", { name: /resume this receiver/i })).toBeVisible({
    timeout: 10_000,
  });
  await page.getByRole("button", { name: /resume this receiver/i }).click();

  await expect(receiverPage.getByText(/burger served/i)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/burger served/i)).toBeVisible({ timeout: 30_000 });
});

test("multiple concurrent receivers (4 tabs) with one kicked mid-transfer", async ({
  page,
  context,
}) => {
  test.setTimeout(180_000);
  const payload = Buffer.alloc(16 * 1024 * 1024);
  for (let i = 0; i < payload.length; i += 1) payload[i] = i & 0xff;
  const expectedHash = createHash("sha256").update(payload).digest("hex");

  const shareUrl = await createSenderTransfer(page, [
    { name: "multi-peer.bin", mimeType: "application/octet-stream", buffer: payload },
  ]);

  const receivers = await Promise.all([
    context.newPage(),
    context.newPage(),
    context.newPage(),
    context.newPage(),
  ]);

  for (const r of receivers) {
    await r.goto(shareUrl);
    await expect(r.getByRole("button", { name: /accept transfer/i })).toBeVisible({
      timeout: 30_000,
    });
  }

  await Promise.all(
    receivers.map((r) => r.getByRole("button", { name: /accept transfer/i }).click()),
  );

  // Wait until sender sees 4 receivers
  await expect(page.getByText(/4 receivers connected/i)).toBeVisible({ timeout: 30_000 });

  // Pause receiver 0 so it stays mid-transfer while we kick it from the sender
  await receivers[0]!.getByRole("button", { name: /^pause$/i }).click();
  await expect(receivers[0]!.getByRole("button", { name: /^resume$/i })).toBeVisible({
    timeout: 10_000,
  });

  // Kick the paused receiver (identified by its Resume button)
  const pausedRow = page.locator("li", {
    has: page.getByRole("button", { name: /resume this receiver/i }),
  });
  await pausedRow.getByRole("button", { name: /disconnect this receiver/i }).click();
  await expect(receivers[0]!.getByText(/transfer cancelled/i)).toBeVisible({ timeout: 20_000 });

  // Remaining 3 complete
  for (const r of receivers.slice(1)) {
    await expect(r.getByText(/burger served/i)).toBeVisible({ timeout: 90_000 });
  }
  await expect(page.getByText(/burger served/i)).toBeVisible({ timeout: 30_000 });

  // Verify hash on one of the completed receivers
  const downloadPromise = receivers[1]!.waitForEvent("download");
  await receivers[1]!.getByRole("button", { name: "Download", exact: true }).click();
  const download = await downloadPromise;
  const actualBytes = await readFile((await download.path())!);
  expect(createHash("sha256").update(actualBytes).digest("hex")).toBe(expectedHash);
});

test("HTTP polling fallback completes full transfer when WebSocket is blocked", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const context = await browser.newContext();
  // Block WebSocket upgrade by intercepting? Playwright route doesn't intercept WS before upgrade
  // unless using page.routeWebSocket (Playwright 1.48+). Use addInitScript to simulate WS failure!
  await context.addInitScript(() => {
    const OrigWebSocket = window.WebSocket;
    window.WebSocket = function (url: string | URL, protocols?: string | string[]) {
      if (String(url).includes("/ws")) {
        throw new Error("Simulated WS blocked");
      }
      return new OrigWebSocket(url, protocols);
    } as unknown as typeof WebSocket;
  });

  const senderPage = await context.newPage();
  const payload = Buffer.from("http-fallback-" + "H".repeat(256 * 1024), "utf8");
  const shareUrl = await createSenderTransfer(senderPage, [
    { name: "http-fallback.txt", mimeType: "text/plain", buffer: payload },
  ]);

  const receiverPage = await context.newPage();
  await receiverPage.goto(shareUrl);
  await receiverPage.getByRole("button", { name: /accept transfer/i }).click();

  await expect(receiverPage.getByText(/burger served/i)).toBeVisible({ timeout: 60_000 });
  await expect(senderPage.getByText(/burger served/i)).toBeVisible({ timeout: 30_000 });
  await context.close();
});

test("large file (>64 MiB) + trailing file triggers IndexedDbSink and completes cleanly", async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(180_000);
  // 66 MiB exceeds TRANSFER.memorySinkLimit (64 MiB) -> uses IndexedDbSink
  const size = 66 * 1024 * 1024;
  const payload = Buffer.alloc(size);
  for (let i = 0; i < size; i += 4096) {
    payload[i] = (i >> 12) & 0xff;
  }
  const trailing = Buffer.from("trailing-file-after-idb-" + "T".repeat(32_768), "utf8");
  const expectedHash = createHash("sha256").update(payload).digest("hex");
  const expectedTrailingHash = createHash("sha256").update(trailing).digest("hex");
  const largePath = testInfo.outputPath("large-66mb.bin");
  const trailingPath = testInfo.outputPath("trailing.txt");
  await writeFile(largePath, payload);
  await writeFile(trailingPath, trailing);

  const shareUrl = await createSenderTransfer(page, [largePath, trailingPath]);

  const receiverPage = await context.newPage();
  await receiverPage.goto(shareUrl);
  await receiverPage.getByRole("button", { name: /accept transfer/i }).click();

  await expect(receiverPage.getByText(/burger served/i)).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(/burger served/i)).toBeVisible({ timeout: 30_000 });

  const download1Promise = receiverPage.waitForEvent("download");
  await receiverPage.getByRole("button", { name: /download large-66mb\.bin/i }).click();
  const download1 = await download1Promise;
  const actualBytes1 = await readFile((await download1.path())!);
  expect(createHash("sha256").update(actualBytes1).digest("hex")).toBe(expectedHash);

  const download2Promise = receiverPage.waitForEvent("download");
  await receiverPage.getByRole("button", { name: /download trailing\.txt/i }).click();
  const download2 = await download2Promise;
  const actualBytes2 = await readFile((await download2.path())!);
  expect(createHash("sha256").update(actualBytes2).digest("hex")).toBe(expectedTrailingHash);
});

test("receiver decline and sender cancel work cleanly", async ({ page, context }) => {
  test.setTimeout(120_000);
  const payload = Buffer.alloc(1024 * 1024, 0x55);
  const shareUrl = await createSenderTransfer(page, [
    { name: "declinable.bin", mimeType: "application/octet-stream", buffer: payload },
  ]);

  // First receiver declines
  const r1 = await context.newPage();
  await r1.goto(shareUrl);
  await r1.getByRole("button", { name: /decline/i }).click();
  await expect(r1.getByText(/transfer declined/i)).toBeVisible({ timeout: 10_000 });

  // Sender cancels the transfer
  await page.getByRole("button", { name: /cancel transfer/i }).click();
  await expect(page.getByText(/transfer revoked/i)).toBeVisible({ timeout: 10_000 });

  // New receiver opening the cancelled link sees clear error
  const r2 = await context.newPage();
  await r2.goto(shareUrl);
  await expect(r2.getByText(/exist|expired|revoked|not found/i).first()).toBeVisible({
    timeout: 15_000,
  });
});
