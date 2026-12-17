import assert from "node:assert/strict";
import test from "node:test";
import { mergeRecent, recentVideos } from "../content/video-feed.mjs";

const space = "https://space.bilibili.com/71156929";
const rss = "https://rss.wudifeixue.com/bilibili/user/video/71156929";
const epoch = Date.parse("2026-12-17T09:00:00Z");
const archive = { items: [
  { id: "BV1zoCkzjEV8", title: "原有", published: 1797134283, views: 357, duration: 144, cover: "" }
] };
const entry = (id = "BV1111111111") => ({
  url: "https://www.bilibili.com/video/" + id,
  title: "新增测试",
  date_published: "2026-12-17T02:30:00.000Z",
  content_html: '<iframe src="https://untrusted.invalid/embed"></iframe><img src="http://i2.hdslb.com/bfs/archive/test.jpg">',
  authors: [{ name: "wreg" }]
});
const document = (...items) => ({ version: "https://jsonfeed.org/version/1.1", home_page_url: space, items });
const backup = () => ({ status: "ok", feed: { url: rss, link: space }, items: [
  { link: entry().url, title: "新视频 &amp; 笔记", content: entry().content_html, pubDate: "2026-12-17 02:30:00" }
] });
test("New posts sort first, duplicate BV IDs stay unique and original metadata survives", () => {
  const previous = { ...entry(archive.items[0].id), date_published: "2026-12-13T03:58:03Z" };
  const result = mergeRecent(document(entry(), entry(), previous), "jsonfeed", archive, archive, epoch);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].id, "BV1111111111");
  assert.equal(result.items[0].cover, "https://i2.hdslb.com/bfs/archive/test.jpg");
  assert.equal(result.items[0].duration, null);
  assert.equal(result.items[0].views, null);
  assert.ok(!JSON.stringify(result).includes("untrusted"));
  assert.deepEqual(result.items[1], archive.items[0]);
  const later = { ...entry("BV2222222222"), date_published: "2026-12-17T03:00:00Z" };
  const next = mergeRecent(document(later), "jsonfeed", archive, result, epoch);
  assert.deepEqual(next.items.map(v => v.id), ["BV2222222222", "BV1111111111", "BV1zoCkzjEV8"]);
});
test("RSSHub, RSS to JSON, and UTC publication dates agree", () => {
  const live = mergeRecent(document(entry()), "jsonfeed", archive, archive, epoch);
  const second = mergeRecent(backup(), "rss2json", archive, archive, epoch);
  assert.equal(second.items[0].published, live.items[0].published);
  assert.equal(second.items[0].title, "新视频 & 笔记");
  assert.equal(second.items[0].cover, live.items[0].cover);
});
test("Foreign accounts, old collaborations, future dates and injected links are not new uploads", () => {
  const data = document(
    { ...entry(), content_html: '<img src="https://i0.hdslb.com.invalid/malicious.png">' },
    { ...entry("BV2222222222"), authors: [{ name: "another" }] },
    { ...entry("BV3333333333"), date_published: "2025-08-01T03:00:00Z" },
    { ...entry("BV4444444444"), date_published: "2030-01-01T00:00:00Z" },
    { ...entry(), url: "https://www.bilibili.com.invalid/video/BV5555555555" },
    { ...entry(), url: "javascript:alert(1)" }
  );
  const result = mergeRecent(data, "jsonfeed", archive, archive, epoch);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].cover, "");
  assert.throws(() => mergeRecent({ ...data, home_page_url: space + "1" }, "jsonfeed", archive, archive, epoch));
  assert.throws(() => mergeRecent(document(), "jsonfeed", archive, archive, epoch));
  assert.throws(() => mergeRecent({ ...backup(), feed: { url: rss + "1", link: space } }, "rss2json", archive, archive, epoch));
});
test("Primary failure falls back without cookies or referrer; two failures are reported", async () => {
  const calls = [];
  const result = await recentVideos(archive, archive, async (url, init) => {
    calls.push(new URL(url).hostname);
    assert.equal(init.credentials, "omit");
    assert.equal(init.referrerPolicy, "no-referrer");
    assert.equal(init.redirect, "error");
    return calls.length === 1 ? new Response("offline", { status: 503 }) : Response.json(backup());
  });
  assert.deepEqual(calls, ["proxy.cors.dev", "api.rss2json.com"]);
  assert.equal(result.source, "rss2json");
  await assert.rejects(recentVideos(archive, archive, async () => Response.json({})));
});
