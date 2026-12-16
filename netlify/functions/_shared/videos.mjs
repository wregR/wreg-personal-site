const uid = 71156929;
const base = "https://api.bilibili.com/x/v2/medialist/resource/list";

// The public space can also list collaborations uploaded by someone else.
// Only publish metadata for wreg's own uploads. No cookies, video streams or descriptions.
export async function publicVideos(get = fetch, signal) {
  const items = new Map();
  const seen = new Set();
  let oid = "";
  for (let page = 0; page < 20; page++) {
    const url = new URL(base);
    url.search = new URLSearchParams({
      type: 1, biz_id: uid, otype: 2, ps: 50, direction: false, desc: true, sort_field: 1,
      tid: 0, oid, with_current: !oid
    });
    const response = await get(url, {
      signal, redirect: "error", headers: {
        "User-Agent": "Mozilla/5.0 (compatible; wreg-personal-site/1.0; +https://wreg-personal-site.netlify.app/)",
        Referer: "https://space.bilibili.com/" + uid + "/"
      }
    });
    if (!response.ok) throw Error("Bilibili " + response.status);
    const { code, data } = await response.json();
    if (code !== 0 || !Array.isArray(data?.media_list)) throw Error("Bilibili feed unavailable");
    const list = data.media_list;
    for (const v of list) {
      seen.add(v.id);
      if (v.upper?.mid !== uid || v.type !== 2 || v.rights?.pay || v.rights?.ugc_pay) continue;
      if (!/^BV[a-zA-Z0-9]{10}$/.test(v.bv_id) || !v.title || !v.pubtime) continue;
      const cover = v.cover?.replace(/^http:/, "https:");
      items.set(v.bv_id, {
        id: v.bv_id, title: v.title, duration: v.duration, published: v.pubtime,
        cover: /^https:\/\/i[0-9]\.hdslb\.com\/bfs\/[a-z0-9_./-]+$/i.test(cover) ? cover : "",
        views: v.cnt_info?.play ?? 0
      });
    }
    // Bilibili sometimes returns has_more=true on the last page.
    if (!data.has_more || (data.total_count > 0 && seen.size >= data.total_count) || list.length < 50) {
      if (!items.size || (data.total_count && seen.size < data.total_count)) throw Error("Incomplete feed");
      return { items: [...items.values()].sort((a, b) => b.published - a.published), updatedAt: new Date().toISOString() };
    }
    if (oid === String(list.at(-1).id)) break;
    oid = String(list.at(-1).id);
  }
  throw Error("Incomplete Bilibili pagination");
}
