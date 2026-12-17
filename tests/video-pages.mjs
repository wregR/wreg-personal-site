import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { preview } from "./preview.mjs";

// Replay publication without ever posting a test video. The public site and user's
// data are untouched; remove the newest three from the isolated page's copy only.
const base = "https://wregr.github.io/wreg-personal-site/";
const root = process.argv.includes("--checkout") ? "output/publish" : "output/pages";
const live = process.argv.includes("--live");
const network = live || process.argv.includes("--network");
const fallback = process.argv.includes("--backup");
const mobile = process.argv.includes("--mobile");
const bundle = JSON.parse((await readFile(root + "/content/videos.js", "utf8")).split(" = ")[1].trim().slice(0, -1));
const missing = bundle.items.slice(0, 3);
const old = { ...bundle, items: bundle.items.slice(3) };
const first = missing[0];
const key = "wreg-public-videos-v2";
const mime = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", webp: "image/webp", png: "image/png" };
const asEntry = v => ({ url: "https://www.bilibili.com/video/" + v.id, title: v.title,
  date_published: new Date(v.published * 1000).toISOString(), content_html: '<img src="' + v.cover + '">' });
const testPost = { ...first, title: "新增投稿 · 自动同步检查", id: "BV1231231231", published: first.published + 60 };
const source = "https://rss.wudifeixue.com/bilibili/user/video/71156929";
const space = "https://space.bilibili.com/71156929";

await preview(async browser => {
  const page = await browser.newPage({ baseURL: base, reducedMotion: "reduce", hasTouch: mobile, isMobile: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 910 } });
  const requests = [], errors = [];
  let stage = "recent";
  if (!network) await page.clock.install();
  page.setDefaultTimeout(network ? 30000 : 6500);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice(new URL(base).pathname.length) || "index.html";
    if (url.href.startsWith(base)) {
      if (path === "content/videos.js") return route.fulfill({ contentType: mime.js, body: "window.WREG_VIDEOS = " + JSON.stringify(old) + ";" });
      if (path === "content/covers.js") return route.fulfill({ contentType: mime.js, body: "window.WREG_COVERS = {};" });
      if (live) return route.continue();
      return route.fulfill({ path: root + "/" + path, contentType: mime[path.split(".").at(-1)] });
    }
    if (["proxy.cors.dev", "api.rss2json.com"].includes(url.hostname)) {
      requests.push(url.hostname);
      assert.equal(request.headers().cookie, undefined);
      assert.equal(request.headers().referer, undefined);
      if (stage === "failure" || (url.hostname === "proxy.cors.dev" && (fallback || stage === "fallback"))) return route.abort();
      if (network) return route.continue();
      const entries = [...(stage === "recent" ? [] : [testPost]), ...missing].map(asEntry);
      const json = url.hostname === "proxy.cors.dev" ?
        { version: "https://jsonfeed.org/version/1.1", home_page_url: space, items: entries } :
        { status: "ok", feed: { url: source, link: space }, items: entries.map(v => ({
          link: v.url, title: v.title, content: v.content_html, pubDate: v.date_published.slice(0, 19).replace("T", " ")
        })) };
      return route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json });
    }
    if (url.hostname === "player.bilibili.com") return route.fulfill({ contentType: mime.html, body: "embed" });
    if (network && url.hostname.endsWith(".hdslb.com")) return route.continue();
    return route.abort();
  });
  const waitFor = async id => {
    await page.waitForFunction(([key, id]) => JSON.parse(localStorage.getItem(key))?.feed?.items?.some(v => v.id === id), [key, id]);
    return page.evaluate(key => JSON.parse(localStorage.getItem(key)).feed, key);
  };
  await page.goto(base);
  const feed = await waitFor(first.id);
  if (fallback) assert.equal(feed.source, "rss2json");
  assert.equal(new Set(feed.items.map(v => v.id)).size, feed.items.length);
  assert.ok(feed.items.length >= bundle.items.length);
  for (const v of missing) {
    const found = feed.items.find(item => item.id === v.id);
    assert.equal(found.published, v.published);
    assert.equal(found.title, v.title);
    assert.equal(found.cover, v.cover);
  }
  const top = page.locator(".watch").first();
  assert.equal(await top.getAttribute("title"), feed.items[0].title);
  assert.equal(await top.locator(".duration").count(), 0);
  assert.doesNotMatch(await page.locator(".v-meta").first().textContent(), /NaN|0 播放|undefined/);
  if (network) {
    await page.waitForFunction(() => {
      const covers = [...document.querySelectorAll(".watch img")];
      return covers.length === 3 && covers.every(img => img.complete && img.naturalWidth > 0);
    });
    await page.screenshot({ path: "output/playwright/sync-" + (live ? "public" : "preview") + (mobile ? "-mobile" : "") + ".png" });
  }
  const count = requests.length;
  await page.goto(base + "videos.html#watch/" + first.id);
  await page.locator("dialog[open] iframe").waitFor({ state: "attached" });
  assert.match(await page.locator("iframe").getAttribute("src"), new RegExp(first.id));
  await page.locator("dialog .close").click();
  await page.locator("#videoStatus.fresh").waitFor();
  await page.locator("#videoSearch").fill(first.id);
  assert.equal(await page.locator(".watch").count(), 1);
  await page.locator("#videoSearch").fill("");
  await page.goto(base + "archive.html");
  await page.locator("#searchInput").fill(first.id);
  assert.equal(await page.locator("#archiveVideos a").count(), 1);
  assert.equal(count, requests.length, "shared cache across three pages");
  console.log({ live, network, mobile, requests, before: old.items.length, after: feed.items.length, via: feed.source });
  if (!network) {
    await page.goto(base + "videos.html");
    stage = "fallback";
    await page.clock.fastForward(901000);
    assert.equal((await waitFor(testPost.id)).source, "rss2json");
    assert.equal(await top.getAttribute("title"), testPost.title);
    stage = "failure";
    await page.clock.fastForward(901000);
    await page.locator("#videoStatus").filter({ hasText: "暂用快照" }).waitFor();
    await page.reload();
    assert.equal(await top.getAttribute("title"), testPost.title);
    assert.equal(requests.length, count + 4);
    console.log("15-minute refresh, fallback, and cache across offline reload verified");
  }
  assert.deepEqual(errors, []);
});
