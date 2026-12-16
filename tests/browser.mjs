import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { preview } from "./preview.mjs";
import axe from "axe-core";

const report = { layouts: [], flows: [], violations: [], errors: [] };
const done = label => { report.flows.push(label); console.log("OK", label); };
const files = ["index", "videos", "archive", "research", "editor", "control-center-wreg", "404"];
const empty = { works: [] };
const getSnapshot = async name => JSON.parse((await readFile("content/" + name + ".js", "utf8")).split(" = ")[1].trim().slice(0, -1));
const repos = await getSnapshot("repos");
const videos = await getSnapshot("videos");

await preview(async (browser, baseURL) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1050 }, reducedMotion: "reduce", locale: "zh-CN" });
  let remote = false, data = empty;
  const routes = { github: repos, videos };
  const players = [];
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.hostname === "player.bilibili.com") {
      players.push(url.searchParams.get("bvid"));
      return route.fulfill({ contentType: "text/html", body: "<title>Embedded player test</title>" });
    }
    if (url.hostname !== "127.0.0.1") return route.abort();
    if (url.pathname === "/api/works") return route.fulfill({ json: data });
    if (url.pathname.startsWith("/api/admin")) return route.fulfill({ status: 401, json: { error: "拒绝访问" } });
    if (url.pathname.startsWith("/api/")) {
      const feed = routes[url.pathname.slice(5)];
      return remote && feed ? route.fulfill({ json: { ...feed, updatedAt: new Date().toISOString() } }) : route.fulfill({ status: 503, json: {} });
    }
    return route.continue();
  });
  const p = await context.newPage();
  p.setDefaultTimeout(4500);
  p.on("pageerror", e => report.errors.push(e.message));
  const loc = selector => p.locator(selector);
  const goto = async path => {
    const response = (await p.goto(path)) || await p.reload();
    assert.equal(response.status(), 200, path);
    await p.evaluate(() => document.fonts.ready);
  };
  const audit = async label => {
    await p.addScriptTag({ content: axe.source });
    const results = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }
    })).violations.map(v => ({ id: v.id, impact: v.impact, elements: v.nodes.slice(0, 3).map(n => n.target[0]), message: v.nodes[0].failureSummary })));
    if (results.length) report.violations.push({ label, results });
  };
  for (const name of files) {
    await goto("/" + name + ".html");
    for (const width of [1440, 1280, 1024, 820, 768, 691, 640, 430, 390, 360, 320]) {
      await p.setViewportSize({ width, height: width >= 820 ? 985 : 855 });
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      report.layouts.push({ name, width, overflow });
      if (overflow > 0) {
        const targets = await p.evaluate(() => [...document.querySelectorAll("body *")].filter(el => el.getBoundingClientRect().right > innerWidth + 2).map(el => el.id || el.className).slice(0, 4));
        console.log("Overflow", name, width, overflow, targets);
      }
      if ([1440, 390].includes(width) && files.indexOf(name) < 4) {
        await p.screenshot({ path: "output/playwright/" + name + "-" + width + ".png" });
        if (width === 1440) {
          await audit(name);
          await loc(".social button").first().click();
          await p.waitForTimeout(210);
          await audit(name + " (dark)");
          await loc(".social button").first().click();
          await p.waitForTimeout(210);
        }
      }
    }
  }
  done("Checked layout and accessibility");
  for (const blocked of ["/no-such-route", "/.env", "/.git/config", "/output/base-index.txt", "/netlify/functions/github.mjs", "/package.json", "/scripts/archive-examples.js"]) {
    assert.equal((await context.request.get(blocked)).status(), 404);
  }
  done("Unknown routes, source files, config and examples excluded");
  await p.setViewportSize({ width: 390, height: 844 });
  await goto("/");
  await loc(".menu svg").click();
  assert.ok(await loc(".nav").isVisible());
  await p.keyboard.press("Escape");
  assert.ok(!await loc(".nav").isVisible());
  await loc(".menu").click();
  await loc(".nav a").last().click();
  assert.ok(!await loc(".nav").isVisible());
  assert.ok(p.url().endsWith("#profile"));
  assert.equal(await loc(".profile-section").count(), 7);
  await loc(".profile-section summary").nth(1).click();
  assert.equal(await loc(".profile-section[open] h4").count(), 5);
  assert.equal(await loc(".profile-section[open] .related-links a").count(), 10);
  await loc(".tags summary").click();
  assert.equal(await loc("#profileTags span").count(), 10);
  await loc(".social button").first().click();
  await p.reload();
  assert.equal(await loc("html").getAttribute("data-theme"), "dark");
  await loc(".social button").first().click();
  done("Navigation, saved theme, profile disclosures and tags");

  await goto("/");
  assert.equal(await loc(".watch").count(), 3);
  assert.equal(await loc("#opensourceProjects .repo").count(), 3);
  assert.equal(await loc("iframe").count(), 0);
  assert.equal(players.length, 0);
  for (let i = 1; i <= 13; i++) {
    assert.equal(await loc("#workIndex").textContent(), String(i).padStart(2,"0") + " / 13");
    assert.ok(await loc("#machine").evaluate(async img => { await img.decode(); return img.naturalWidth; }));
    await loc("#nextWork").click();
  }
  await loc("#zoomWork").click();
  await p.keyboard.press("ArrowLeft");
  assert.equal(await loc("#lightbox .mono").textContent(), "13 / 13");
  await p.keyboard.press("Escape");
  assert.ok(!await loc("#lightbox").isVisible());
  done("All 13 renders, wrap, lightbox and keyboard");
  await loc("[data-mode=featured]").click();
  await loc(".watch").first().click();
  await loc("iframe").waitFor();
  assert.match(await loc("iframe").getAttribute("src"), /BV1k4TG6ZE7w/);
  await loc(".video-dialog [aria-label=下一条]").click();
  assert.equal(await loc("iframe").count(), 1);
  assert.match(await loc("iframe").getAttribute("src"), /BV1N5pj67EXD/);
  await loc(".video-dialog .close").click();
  await loc("iframe").waitFor({ state: "detached" });
  await goto("/videos#watch/BV1zoCkzjEV8");
  assert.match(await loc("iframe").getAttribute("src"), /autoplay=0/);
  await p.keyboard.press("Escape");
  await loc("iframe").waitFor({ state: "detached" });
  await loc("#videoSearch").fill("最后一趟");
  assert.equal(await loc(".watch").count(), 1);
  await loc("#videoSearch").fill("BV1k4TG6ZE7w");
  assert.equal(await loc(".watch").count(), 1);
  await loc("#videoSearch").fill("");
  await loc("#videoOrder").selectOption("old");
  assert.match(await loc(".original").first().getAttribute("href"), /BV1gs411T7VD/);
  await loc("#videoFilters button").nth(1).click();
  assert.equal(await loc(".watch").count(), 6);
  await loc("#videoFilters button").first().click();
  await loc("#loadVideos").click();
  assert.equal(await loc(".watch").count(), 24);
  done("Offline videos, player lifecycle, shared links, filters, search, sort, load more");

  await p.setViewportSize({ width: 1190, height: 800 });
  await goto("/research#projects");
  assert.equal(await loc("#opensourceProjects .repo").count(), repos.items.length);
  assert.ok(await loc("#pastProjects").isVisible());
  await loc("#projectSearch").fill("DWA");
  assert.equal(await loc("#opensourceProjects .repo").count(), 1);
  await loc("#opensourceProjects summary").click();
  assert.match(await loc("#opensourceProjects ul").textContent(), /激光雷达/);
  await loc("#projectSearch").fill("");
  await loc("#projectFilters button").nth(2).click();
  assert.ok(await loc("#opensourceProjects a").count() >= 1);
  await loc("#projectFilters button").first().click();
  await loc("#projectOrder").selectOption("stars");
  assert.equal(await loc(".repo-meta span[aria-label]").first().textContent(), String(Math.max(...repos.items.map(r => r.stars))));
  remote = true;
  const fresh = { ...repos.items[0], name: "new-public-project", id: 20270001, pushedAt: new Date().toISOString(), description: "<strong>Live update</strong>" };
  const renamed = { ...repos.items.find(r => r.name.startsWith("drone-")), name: "new-name" };
  routes.github = { items: [fresh, renamed] };
  await p.evaluate(() => localStorage.removeItem("wreg-public-github-v2"));
  await goto("/research.html");
  await loc("#repoStatus.fresh").waitFor();
  assert.equal(await loc("#opensourceProjects .repo").count(), 2);
  assert.match(await loc("#opensourceProjects").textContent(), /Live update/);
  assert.equal(await loc("#opensourceProjects strong").count(), 0);
  assert.match(await loc("#opensourceProjects").textContent(), /激光雷达/);
  await goto("/");
  assert.match(await loc(".repo h3").first().textContent(), /new-public-project/);
  remote = false;
  await goto("/research.html");
  assert.equal(await loc("#opensourceProjects .repo").count(), 2);
  done("GitHub search, sorting, new/renamed/unlisted repos and last-known-good fallback");
  data = { works: [
    { id: "A 1", title: "整流 <em>原型</em>", category: "整流器", tags: ["防堵"], stats: ["版本 1.20"], image: "/assets/images/web/rstl-51.webp", download: "/api/files/downloads/sample.zip" },
    { id: "B", title: "分盒", category: "分盒器", summary: "测试", download: "javascript:void(0)" }
  ] };
  await goto("/archive#/work/A%201");
  await loc("#detailView:visible").waitFor();
  assert.equal(await loc("#detailView em").count(), 0);
  assert.match(await loc(".detail h2").textContent(), /<em>/);
  assert.match(await loc(".detail [download]").getAttribute("href"), /sample\.zip/);
  await loc(".detail .more").click();
  await loc("#listView:visible").waitFor();
  assert.equal(await loc(".work-card").count(), 1);
  await loc(".category-button").first().click();
  await p.waitForFunction(() => document.querySelectorAll(".work-card").length === 2);
  await loc("#searchInput").fill("1.20");
  assert.equal(await loc(".work-card").count(), 1);
  await loc("#searchInput").fill("分盒");
  await loc(".work-card").first().click();
  await loc("#detailView:visible").waitFor();
  assert.equal(await loc("#detailView [download]").count(), 0);
  await goto("/archive#/work/missing");
  await loc("#detailView .empty").waitFor();
  data = empty;
  await goto("/archive.html");
  await loc("#related:visible").waitFor();
  assert.equal(await loc("#archiveVideos a").count(), 6);
  assert.equal(await loc(".work-card").count(), 0);
  done("Archive empty state, direct links, back, special characters, stats search and file URLs");

  await goto("/editor.html");
  await loc("#name").fill("本地预览");
  await loc("#intro").fill("本地简介");
  await loc("#saveButton").click();
  await goto("/");
  assert.equal(await loc(".wordmark").textContent(), "本地预览");
  assert.equal(await loc("#introBio").textContent(), "本地简介");
  await goto("/control-center-wreg.html");
  await loc("#usernameInput").fill("local-test");
  await loc("#tokenInput").fill("local-test");
  await loc("#loginButton").click();
  await p.waitForFunction(() => document.getElementById("loginMessage").textContent === "拒绝访问");
  assert.equal(await p.evaluate(() => sessionStorage.getItem("redstoneAdminToken")), null);
  assert.ok(!await loc("#adminPanel").isVisible());
  await p.route("**/api/admin/works", r => r.fulfill({ json: { works: [
    { id: "local", title: "演示 <em>作品</em>", category: "分盒器", tags: [], stats: [] }
  ] } }));
  await loc("#tokenInput").fill("temporary-local-value");
  await loc("#tokenInput").press("Enter");
  await loc("#adminPanel:visible").waitFor();
  assert.equal(await loc("#workList em").count(), 0);
  assert.equal(await loc("#title").inputValue(), "演示 <em>作品</em>");
  assert.equal(await loc("#tokenInput").inputValue(), "");
  assert.equal(await p.evaluate(() => localStorage.getItem("redstoneAdminToken")), null);
  await loc("#logoutButton").click();
  await loc("#loginPanel:visible").waitFor();
  assert.equal(await p.evaluate(() => sessionStorage.getItem("redstoneAdminToken")), null);
  done("Local draft preview, denied login, isolated console session and logout");
  await writeFile("output/playwright/report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ widths: report.layouts.length, ...{ violations: report.violations, errors: report.errors } }, null, 2));
  assert.equal(report.layouts.filter(l => l.overflow > 0).length, 0);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.violations, []);
});
