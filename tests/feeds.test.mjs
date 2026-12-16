import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access, readdir } from "node:fs/promises";
import { publicRepositories } from "../content/github.mjs";
import { publicVideos } from "../netlify/functions/_shared/videos.mjs";
import { publicFeed } from "../netlify/functions/_shared/feed.mjs";
import { publicFiles, isAsset } from "../scripts/public-files.mjs";

const repo = id => ({ id, name: "r-" + id, private: false, owner: { login: "wregR" }, language: "JavaScript",
  pushed_at: "2026-10-01T00:00:00Z", stargazers_count: 1, topics: [], privateNote: "discard" });
const video = id => ({ id, bv_id: "BV" + String(id).padStart(10, "0"), title: "MC" + id,
  pubtime: id * 10000, cover: "http://i2.hdslb.com/bfs/archive/foo.jpg", duration: 45,
  upper: { mid: 71156929 }, type: 2, cnt_info: { play: id }, intro: "discard" });
const postPage = (media_list, total_count) => Response.json({ code: 0, data: { media_list, total_count, has_more: true } });
const makeList = (fn, length) => Array.from({ length }, (_, i) => fn(i + 1));

test("GitHub reads all pages, only public owner repos, deduplicates by stable id", async () => {
  let calls = 0;
  const { items } = await publicRepositories(async (url, init) => {
    assert.equal(url.origin + url.pathname, "https://api.github.com/users/wregR/repos");
    assert.equal(url.searchParams.get("page"), String(++calls));
    assert.equal(init.credentials, "omit");
    assert.ok(!("authorization" in init.headers));
    return Response.json(calls === 1 ? makeList(repo, 100) : [
      { ...repo(1), name: "renamed" }, { ...repo(101), private: true },
      { ...repo(102), owner: { login: "other" } }, { ...repo(103), name: "../wrong" }, repo(104)
    ]);
  });
  assert.equal(items.length, 101);
  assert.equal(items[0].name, "renamed");
  assert.ok(items.every(r => r.id <= 100 || r.id === 104));
  assert.ok(!JSON.stringify(items).includes("discard"));
});

test("GitHub HTTP or malformed responses do not overwrite cached public data", async () => {
  await assert.rejects(publicRepositories(async () => new Response("", { status: 403 })));
  await assert.rejects(publicRepositories(async () => Response.json({})));
  const result = await publicRepositories(async () => Response.json([]));
  assert.deepEqual(result.items, []);
});

test("GitHub rate limits respect the upstream reset date across requests", async () => {
  const reset = Math.floor(Date.now() / 1000) + 1600;
  let calls = 0;
  const handler = publicFeed(() => publicRepositories(async () => {
    calls++;
    return new Response("", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) } });
  }), 300);
  const request = new Request("https://example.test/api/github");
  const response = await handler(request);
  assert.equal(response.status, 503);
  assert.ok(Number(response.headers.get("retry-after")) >= 1599);
  await handler(request);
  assert.equal(calls, 1);
});

test("Bilibili follows oid, checks creator, rejects paid or malformed entries and strips extra fields", async () => {
  let calls = 0;
  const { items } = await publicVideos(async (url, init) => {
    assert.equal(url.hostname, "api.bilibili.com");
    assert.equal(url.searchParams.get("biz_id"), "71156929");
    assert.equal(url.searchParams.get("oid"), calls ? "50" : "");
    assert.equal(init.redirect, "error");
    calls++;
    return postPage(calls === 1 ? makeList(video, 50) : [
      { ...video(51), upper: { mid: 123 } }, { ...video(52), rights: { pay: 1 } },
      { ...video(53), bv_id: "invalid" }, { ...video(54), cover: "https://elsewhere.test/foo" }
    ], 54);
  });
  assert.equal(calls, 2);
  assert.equal(items.length, 51);
  assert.equal(items[0].cover, "");
  assert.equal(items[1].cover, "https://i2.hdslb.com/bfs/archive/foo.jpg");
  assert.ok(!JSON.stringify(items).includes("discard"));
});

test("Bilibili incomplete lists or upstream errors do not count as success", async () => {
  await assert.rejects(publicVideos(async () => postPage([video(1)], 20)));
  await assert.rejects(publicVideos(async () => Response.json({ code: -352 })));
  await assert.rejects(publicVideos(async () => new Response("", { status: 412 })));
});
test("Public feeds collapse concurrent requests, reject mutations, and do not cache error bodies", async () => {
  let calls = 0;
  const handler = publicFeed(async () => { calls++; return { items: [1] }; }, 300);
  const req = new Request("https://example.test/api/test");
  const [a, b] = await Promise.all([handler(req), handler(req)]);
  assert.equal(calls, 1);
  assert.match(a.headers.get("netlify-cdn-cache-control"), /s-maxage=300/);
  assert.deepEqual(await a.json(), await b.json());
  assert.equal((await handler(new Request(req, { method: "POST" }))).status, 405);
  const err = await publicFeed(async () => { throw Error("sensitive"); }, 10)(req);
  assert.equal(err.status, 503);
  assert.equal(err.headers.get("cache-control"), "no-store");
  assert.doesNotMatch(await err.text(), /sensitive/);
});

test("Original portfolio, local cover versions, timeline and archive are internally consistent", async () => {
  globalThis.window = {};
  for (const name of ["site-content", "repos", "videos", "covers"]) await import("../content/" + name + ".js");
  const { WREG_SITE_CONTENT: data, WREG_VIDEOS: videos, WREG_COVERS: covers, WREG_REPOS: repos } = window;
  assert.equal(data.works.length, 13);
  assert.equal(data.minecraft.sections.length, 7);
  assert.equal(data.minecraft.tags.length, 10);
  assert.equal(new Set(repos.items.map(r => r.id)).size, repos.items.length);
  assert.equal(new Set(videos.items.map(v => v.id)).size, videos.items.length);
  for (const work of data.works) {
    await access(work.image);
    await access("assets/images/web/" + work.id + ".webp");
  }
  const profileVideos = data.minecraft.sections.flatMap(section => section.blocks.flatMap(block => block.videos || []));
  for (const ref of [...data.minecraft.featured, ...data.minecraft.milestones, ...profileVideos]) {
    const item = videos.items.find(v => v.id === ref.id);
    assert.ok(item, ref.id);
    if (ref.year) assert.equal(ref.year, String(new Date(item.published * 1000).getFullYear()));
  }
  for (const id of Object.keys(covers)) await access("assets/covers/" + id + ".webp");
});

test("Public deploy has all routes and no tooling, backups, or secrets", async () => {
  const files = (await readdir("dist", { recursive: true, withFileTypes: true })).filter(f => f.isFile());
  for (const file of publicFiles) await access("dist/" + file);
  for (const f of files) assert.doesNotMatch(f.name, /(?:\.env|\.mts|\.zip|PRIVATE_|\.toml|\.md|package.*\.json|\.test\.)/);
  assert.ok(!isAsset("assets/../.env") && !isAsset("assets/../test.png"));
  const sitemap = await readFile("dist/sitemap.xml", "utf8");
  assert.doesNotMatch(sitemap, /control-center|editor/i);
  for (const name of ["index", "archive", "videos", "research"]) {
    const html = await readFile("dist/" + name + ".html", "utf8");
    assert.match(html, /canonical/);
    assert.doesNotMatch(html, /control-center|editor\.html/);
  }
});
