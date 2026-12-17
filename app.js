const categories = [
  "分类打包机",
  "混杂打包机",
  "矿车堆分类",
  "分盒器",
  "整流器",
  "矿车分流",
  "多物品分类",
  "大宗单品",
  "普通单品",
  "编码单品",
  "仓库成品",
  "编码器",
  "解码器",
  "编码处理",
  "盒流处理",
  "合成站",
  "自动合成"
];

let works = [];
let archiveVideos = window.WREG_VIDEOS.items;
const categoryNav = $("#categoryNav");
const gallery = $("#gallery");
const searchInput = $("#searchInput");
const detailView = $("#detailView");
let state = "loading";
let local = false;
const demo = location.hostname === "127.0.0.1" && new URLSearchParams(location.search).has("examples");
const related = {
  "分类打包机": "堆分打包", "混杂打包机": "混杂打包", "矿车堆分类": "堆分", "分盒器": "分盒",
  "整流器": "整流", "矿车分流": "分流", "多物品分类": "多物品", "仓库成品": "全物品",
  "盒流处理": "盒子", "合成站": "合成", "自动合成": "合成", "编码器": "进制", "解码器": "进制",
  "编码处理": "进制", "大宗单品": "全物品", "普通单品": "全物品", "编码单品": "全物品"
};
function getRoute() {
  try {
    const [, route = "", value = ""] = location.hash.match(/^#\/?([^/]*)(?:\/(.+))?$/) || [];
    return { route, value: decodeURIComponent(value) };
  } catch { return { route: "", value: "" }; }
}
function workMatches(work, category, query) {
  if (category !== "全部" && work.category !== category) return false;
  return [work.title, work.category, work.author, work.version, ...work.tags, work.summary, work.intro, ...work.stats]
    .join(" ").toLowerCase().includes(query.toLowerCase().trim());
}
function renderCategories(active) {
  const names = [...new Set(["全部", ...categories, ...works.map(w => w.category)])];
  categoryNav.replaceChildren(...names.map(name => {
    const b = make("button", "category-button");
    b.dataset.category = name;
    b.setAttribute("aria-pressed", String(name === active));
    const count = name === "全部" ? works.length : works.filter(w => w.category === name).length;
    b.append(make("span", "", name), make("small", "mono", state === "ready" ? count : "–"));
    return b;
  }));
}
function renderMachineVisual(work) {
  const frame = make("div", "machine-art");
  frame.append(icon("box"));
  if (safeURL(work.image)) {
    const img = make("img");
    img.alt = work.title;
    img.loading = "lazy";
    img.src = safeURL(work.image);
    img.onerror = () => img.remove();
    frame.append(img);
  }
  return frame;
}
function renderRelated(category, query) {
  const term = (query.trim() || related[category] || "").toLowerCase();
  const videos = archiveVideos;
  const matches = term ? videos.filter(v => (v.title + v.id).toLowerCase().includes(term)) :
    content.minecraft.featured.map(f => videos.find(v => v.id === f.id)).filter(Boolean);
  $("#related").hidden = !matches.length;
  $("#related a.more").href = term ? "videos.html?q=" + encodeURIComponent(term) : "videos.html";
  $("#archiveVideos").replaceChildren(...matches.slice(0, 6).map(v => {
    const a = linkTo("videos.html#watch/" + v.id, "", "archive-video");
    const img = make("img");
    loadVideoCover(img, v);
    const frame = make("div", "cover");
    frame.append(icon("bili"), img, icon("play"));
    a.append(frame, make("span", "video-title", content.minecraft.featured.find(f => f.id === v.id)?.name || v.title));
    return a;
  }));
}
function workCard(work) {
  const card = linkTo("#/work/" + encodeURIComponent(work.id), "", "work-card");
  const body = make("div", "card-body");
  for (const word of [work.category, ...work.tags.slice(0, 2)]) body.append(make("span", "tag", word));
  body.append(make("h3", "", work.title), make("p", "", work.summary));
  card.append(renderMachineVisual(work), body);
  return card;
}
function renderGallery() {
  const { route, value } = getRoute();
  const active = route === "category" ? value : "全部";
  const query = searchInput.value;
  const filtered = works.filter(work => workMatches(work, active, query));
  renderCategories(active);
  if (state === "loading") return;
  if (route === "work" && state === "ready") return renderDetail(value);
  $("#listView").hidden = false;
  detailView.hidden = true;
  $("#pageTitle").textContent = active === "全部" ? "全部红石作品" : active;
  $("#resultCount").textContent = state === "ready" ? (demo && local ? "本地示例 · " : "") + filtered.length + " 个档案" : "";
  if (filtered.length) gallery.replaceChildren(...filtered.map(workCard));
  else {
    const empty = make("div", "empty");
    if (state === "error") {
      empty.append(make("p", "", "暂时无法读取档案。"));
      const retry = make("button", "more", "重新加载");
      retry.onclick = loadRemoteWorks;
      empty.append(retry);
    } else if (query || works.length) {
      empty.append(make("p", "", "没有匹配的档案。"));
      const clear = make("button", "more", "清除筛选");
      clear.onclick = () => { searchInput.value = ""; location.hash = "#/"; renderGallery(); };
      empty.append(clear);
    } else {
      empty.append(icon("box"), make("p", "", "暂未收录可下载的档案。"));
      if (local) empty.append(linkTo("archive.html?examples=1", "预览本地示例", "more"));
    }
    if (staticHost) {
      const suffix = location.hash.startsWith("#/") ? location.hash : "";
      empty.append(linkTo("https://wreg-personal-site.netlify.app/archive.html" + suffix, "查看实时档案 ↗", "more"));
    }
    gallery.replaceChildren(empty);
  }
  renderRelated(active, query);
}
function renderDetail(id) {
  const work = works.find(item => item.id === id);
  $("#listView").hidden = $("#related").hidden = true;
  detailView.hidden = false;
  const back = linkTo("#/", "← 全部红石作品", "more");
  detailView.replaceChildren(back);
  if (!work) {
    detailView.append(make("p", "empty", "这份档案暂时不存在或已移除。"));
    return;
  }
  renderCategories(work.category);
  back.href = "#/category/" + encodeURIComponent(work.category);
  back.textContent = "← 返回 " + work.category;
  detailView.append(make("h2", "", work.title), renderMachineVisual(work));
  for (const tag of work.tags) detailView.append(make("span", "tag", tag));
  if (work.author) detailView.append(make("p", "", work.author));
  detailView.append(make("p", "", work.summary), make("p", "", work.intro));
  const stats = make("dl", "stats");
  for (const stat of work.stats) {
    const [key, ...value] = stat.split(" ");
    const pair = make("div");
    pair.append(make("dt", "", key), make("dd", "", value.join(" ")));
    stats.append(pair);
  }
  detailView.append(stats);
  if (safeURL(work.download)) {
    const a = linkTo(work.download, "下载作品文件", "button primary");
    a.download = "";
    detailView.append(a);
  } else detailView.append(make("p", "", "暂未提供下载文件。"));
}
async function loadRemoteWorks() {
  if (staticHost) {
    state = "ready";
    works = window.WREG_ARCHIVE?.works || [];
    renderGallery();
    return;
  }
  try {
    const response = await fetch("/api/works", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error("Archive offline");
    const data = await response.json();
    if (!Array.isArray(data.works)) throw Error("Invalid data");
    local = data.local === true;
    if (local && demo) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "scripts/archive-examples.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      data.works = window.WREG_EXAMPLES.map(w => ({ ...w, download: "" }));
    }
    works = data.works.map(w => ({ ...w, id: String(w.id), stats: w.stats || [], tags: w.tags || [] }));
    state = "ready";
  } catch { state = "error"; }
  renderGallery();
  if (getRoute().route === "work") $("#library").scrollIntoView();
}
categoryNav.addEventListener("click", event => {
  const name = event.target.closest(".category-button")?.dataset.category;
  if (name) location.hash = name === "全部" ? "#/" : "#/category/" + encodeURIComponent(name);
});
searchInput.addEventListener("input", () => {
  if (getRoute().route === "work") history.replaceState(null, "", "#/");
  renderGallery();
});
window.addEventListener("hashchange", () => {
  renderGallery();
  if (getRoute().route === "work" || $("#library").getBoundingClientRect().top < 0) $("#library").scrollIntoView();
});
renderGallery();
loadRemoteWorks();
syncVideos(feed => {
  if (archiveVideos === feed.items) return;
  archiveVideos = feed.items;
  const { route, value } = getRoute();
  if (route !== "work" && state !== "loading") renderRelated(route === "category" ? value : "全部", searchInput.value);
});
