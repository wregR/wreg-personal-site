import assert from "node:assert/strict";
import { preview } from "./preview.mjs";

// Optional network smoke test. Uses an isolated profile and checks actual playback time.
await preview(async (browser, baseURL) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 860 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", r => {
    if (r.url().startsWith(baseURL + "api/") || r.url().startsWith("https://player.bilibili.com/player.html")) {
      console.log("HTTP", new URL(r.url()).pathname, r.status());
    }
  });
  const github = page.waitForResponse(r => r.url() === baseURL + "api/github");
  const videos = page.waitForResponse(r => r.url() === baseURL + "api/videos");
  await page.goto("/");
  await Promise.all([github, videos]);
  const count = () => page.evaluate(() => ["github", "videos"].map(name =>
    JSON.parse(localStorage.getItem("wreg-public-" + name + "-v2"))?.feed?.items?.length || 0));
  console.log("Live data", await count());
  await page.screenshot({ path: "output/playwright/live-home.png" });
  assert.equal(await page.locator("iframe").count(), 0);
  const firstID = await page.locator(".video-card a").first().getAttribute("href");
  await page.locator(".watch").first().click();
  const frame = page.frameLocator(".video-frame iframe");
  assert.ok((await page.locator(".video-frame iframe").getAttribute("src")).includes(firstID.split("/").at(-2)));
  try {
    await frame.locator("video").first().waitFor({ state: "attached", timeout: 25000 });
    const readState = () => frame.locator("video").first().evaluate(v => ({
      seconds: v.currentTime, paused: v.paused, ready: v.readyState, width: v.videoWidth
    }));
    let state = await readState();
    for (let attempt = 1; attempt <= 20 && state.seconds < 1; attempt++) {
      await page.waitForTimeout(700);
      state = await readState();
      if (attempt === 7 && state.paused && state.ready >= 2) await frame.locator("video").first().click({ timeout: 2500 }).catch(() => {});
    }
    console.log("Playback", state);
    assert.ok(state.seconds > 0 && state.width > 0);
  } finally {
    await page.screenshot({ path: "output/playwright/live-player.png" });
    await page.locator(".video-dialog .close").click();
    await page.locator("iframe").waitFor({ state: "detached" });
    console.log("Player closed", errors.slice(0, 3));
  }
  await page.goto("/videos");
  await page.locator("#videoStatus.fresh").waitFor({ timeout: 16000 }).catch(() => {});
  await page.getByRole("button", { name: "加载更多" }).click();
  const remote = page.locator(".cover img[src^='https://']").first();
  await remote.scrollIntoViewIfNeeded();
  await remote.evaluate(img => img.decode());
  console.log("Remote cover", await remote.evaluate(img => img.naturalWidth));
  const [projects, posts] = await count();
  console.log("GitHub", projects, "Bilibili", posts);
  assert.ok(projects && posts);
});
