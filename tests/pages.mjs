import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { preview } from "./preview.mjs";

const root = process.argv.includes("--checkout") ? "output/publish" : "output/pages";
const names = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(d => d.isFile()).map(d => (d.parentPath + "/" + d.name).replaceAll("\\", "/").slice(root.length + 1))
  .filter(name => !name.startsWith(".git/"));
const assets = new Set(names);
for (const name of names) {
  assert.match(name, /^(?:\.nojekyll|404\.html|(?:index|archive|research|videos)\.html|(?:home|pages)\.css|(?:app|site|videos|home|theme|projects|research)\.js|sitemap\.xml|content\/(?:site-content|archive|repos|covers|github|videos|video-feed)\.js|assets\/[\w./-]+\.(?:png|webp|svg))$/);
  if (!/\.(?:css|js|html|xml)$/.test(name)) continue;
  const text = await readFile(root + "/" + name, "utf8");
  assert.doesNotMatch(text, /REDSTONE_ADMIN|x-admin-token|control-center-wreg|NETLIFY_AUTH|PRIVATE_ADMIN|ghp_[A-Za-z0-9]+/i);
}
console.log(names.length, "reviewed public files");

const types = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", webp: "image/webp", png: "image/png" };
const base = "https://wregr.github.io/wreg-personal-site/";
const live = process.argv.includes("--live");
const online = process.argv.includes("--network") || live;
await preview(async browser => {
  const p = await browser.newPage({ baseURL: base, viewport: { width: 1376, height: 1032 }, reducedMotion: "reduce" });
  const errors = [];
  let requests = 0;
  if (!online) await p.clock.install();
  p.setDefaultTimeout(18000);
  p.on("pageerror", e => errors.push(e.message));
  p.on("response", r => {
    if (r.url().startsWith(base) && r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  await p.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.hostname === "api.github.com" && !online) {
      requests++;
      if (requests === 3) {
        return route.fulfill({ status: 403, headers: { "Access-Control-Allow-Origin": "*",
          "Access-Control-Expose-Headers": "x-ratelimit-remaining, x-ratelimit-reset",
          "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 3600) } });
      }
      return route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json: [
        { name: requests === 1 ? "new-public-site-test" : "automatically-updated", owner: { login: "wregR" }, id: 99111123, stargazers_count: 3,
          private: false, pushed_at: new Date().toISOString(), description: "project live" }
      ] });
    }
    if (url.hostname === "player.bilibili.com" && !online) return route.fulfill({ contentType: "text/html", body: "OK" });
    if (!url.href.startsWith(base)) {
      if (url.hostname === "wregr.github.io") errors.push("Outside project path: " + url.pathname);
      return online ? route.continue() : route.abort();
    }
    if (live) return route.continue();
    const file = url.pathname.slice(new URL(base).pathname.length) || "index.html";
    if (!assets.has(file)) { errors.push(file); return route.abort(); }
    return route.fulfill({ path: root + "/" + file, contentType: types[file.split(".").at(-1)] });
  });
  await p.goto(base);
  await p.locator("#repoStatus.fresh").waitFor();
  if (!online) assert.match(await p.locator(".repo h3").first().textContent(), /new-public-site-test/);
  assert.equal(await p.locator("iframe").count(), 0);
  await p.screenshot({ path: "output/playwright/" + (live ? "published" : "preview") + "-home.png" });
  await p.locator(".nav a[data-route=videos]").click();
  await p.locator(".watch").first().waitFor();
  assert.ok(await p.locator(".watch").count() > 3);
  await p.locator(".watch").first().click();
  assert.match(await p.locator("iframe").getAttribute("src"), /^https:\/\/player\.bilibili\.com\/player.html/);
  if (online) {
    const player = p.frameLocator("iframe").locator("video").first();
    await player.waitFor({ state: "attached" });
    await p.waitForFunction(() => !!document.querySelector("iframe"));
    let elapsed = 0;
    for (let i = 0; i < 15 && elapsed < 1; i++) {
      await p.waitForTimeout(800);
      elapsed = await player.evaluate(v => v.currentTime);
    }
    console.log("Bilibili playback", elapsed);
    await p.screenshot({ path: "output/playwright/pages-player.png" });
    assert.ok(elapsed > 0);
  }
  await p.locator(".video-dialog .close").click();
  await p.locator(".nav a[data-route=archive]").click();
  await p.locator("#related:visible").waitFor();
  assert.ok(await p.locator(".empty a, .work-card").count());
  await p.locator(".nav a[data-route=research]").click();
  await p.locator("#repoStatus.fresh").waitFor();
  console.log("GitHub", await p.locator("#projectCount").textContent());
  await p.locator(".nav a").last().click();
  await p.locator("#profile").waitFor();
  assert.ok(p.url().endsWith("#profile"));
  if (!online) {
    await p.locator("#repoStatus.fresh").waitFor();
    assert.equal(requests, 1, "one shared request across project and home pages");
    await p.clock.fastForward(301000);
    await p.locator(".repo h3").filter({ hasText: "automatically-updated" }).waitFor();
    assert.equal(requests, 2);
    await p.clock.fastForward(301000);
    await p.locator("#repoStatus").filter({ hasText: "暂用快照" }).waitFor();
    await p.clock.fastForward(601000);
    assert.match(await p.locator(".repo h3").first().textContent(), /automatically-updated/);
    assert.equal(requests, 3, "wait for access window after rate limit");
    console.log("Shared cache, automatic update, and rate-limit recovery window OK");
  }
  assert.deepEqual(errors, []);
  console.log("Static edition OK", { live, online });
});
