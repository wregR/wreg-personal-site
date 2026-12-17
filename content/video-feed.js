// The static site fetches the public feed as data. Never insert RSS markup or links into the page.
const space = "https://space.bilibili.com/71156929";
const source = "https://rss.wudifeixue.com/bilibili/user/video/71156929";
const feeds = [
  { url: "https://proxy.cors.dev/" + source + "?format=json", kind: "jsonfeed" },
  { url: "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(source), kind: "rss2json" }
];
const bv = /^https:\/\/www\.bilibili\.com\/video\/(BV[A-Za-z0-9]{10})\/?(?:[?#].*)?$/;
const coverPattern = /<img\b[^>]*?\bsrc=["'](?:https?:)?(\/\/i\d\.hdslb\.com\/bfs\/archive\/[\w.-]+\.(?:jpg|jpeg|webp|png|avif))["']/gi;

function decodeTitle(str) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
  return str.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => entities[name]);
}

function normalize(entry, kind, now) {
  const backup = kind === "rss2json";
  const link = backup ? entry?.link : entry?.url;
  const id = bv.exec(link)?.[1];
  if (!id || typeof entry.title !== "string" || !entry.title.trim()) return;
  const author = (backup ? entry.author : entry.authors?.[0]?.name)?.trim();
  if (author && author.toLowerCase() !== "wreg") return;
  const iso = backup ? String(entry.pubDate).replace(" ", "T") + "Z" : entry.date_published;
  const published = Math.floor(Date.parse(iso) / 1000);
  if (!Number.isSafeInteger(published) || published <= 0 || published > now / 1000 + 300) return;
  const html = String(backup ? entry.content : entry.content_html);
  const image = [...html.matchAll(coverPattern)].at(-1)?.[1];
  const title = (backup ? decodeTitle(entry.title) : entry.title).trim().slice(0, 240);
  return { id, title, published, cover: image ? "https:" + image : "", duration: null, views: null };
}

export function mergeRecent(data, kind, bundled, cached, now = Date.now()) {
  const home = kind === "rss2json" ? data?.feed?.link : data?.home_page_url;
  const feedOK = kind === "rss2json"
    ? data?.status === "ok" && data.feed?.url === source
    : kind === "jsonfeed" && /^https:\/\/jsonfeed\.org\/version\/1(?:\.1)?$/.test(data?.version);
  if (!feedOK || (home !== space && home !== space + "/") || !Array.isArray(data.items) || !data.items.length || data.items.length > 100) {
    throw Error("Unexpected video feed");
  }
  // A recent-only feed cannot tell us that an older upload was removed. Keep the
  // full, owner-checked catalogue plus later additions already seen by this browser.
  const items = new Map(bundled.items.map(item => [item.id, item]));
  const cutoff = Math.max(0, ...bundled.items.map(item => item.published));
  for (const item of cached.items) {
    if (item.published > cutoff && !items.has(item.id)) items.set(item.id, item);
  }
  let newest = 0;
  for (const raw of data.items) {
    const item = normalize(raw, kind, now);
    if (!item) continue;
    newest = Math.max(newest, item.published);
    if (item.published <= cutoff || items.get(item.id)?.duration) continue;
    items.set(item.id, item);
  }
  if (!newest || newest < cutoff) throw Error("No recent uploads in feed");
  return {
    items: [...items.values()].sort((a, b) => b.published - a.published),
    updatedAt: new Date(now).toISOString(),
    source: kind
  };
}

export async function recentVideos(bundled, cached = bundled, get = fetch) {
  let lastError;
  for (const { url, kind } of feeds) {
    try {
      const response = await get(url, {
        credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw Error("Feed HTTP " + response.status);
      if (!/application\/(?:feed\+)?json/i.test(response.headers.get("content-type"))) throw Error("Unexpected feed type");
      const text = await response.text();
      if (text.length > 1500000) throw Error("Unexpected feed size");
      return mergeRecent(JSON.parse(text), kind, bundled, cached);
    } catch (error) { lastError = error; }
  }
  throw lastError;
}
