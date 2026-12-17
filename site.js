// Shared public-page helpers. Editor drafts from the original site keep working.
const $ = selector => document.querySelector(selector);
const page = document.body.dataset.page;
const staticHost = document.documentElement.dataset.host === "pages" || location.protocol === "file:";
function readContent() {
  const base = window.WREG_SITE_CONTENT;
  try {
    const saved = JSON.parse(localStorage.getItem("wreg-personal-site-content-v1"));
    if (saved?.site?.schemaVersion === 3 && saved.identity && saved.research && Array.isArray(saved.minecraft?.sections)) {
      return { ...base, ...saved, ...Object.fromEntries(["identity", "research", "minecraft"]
        .map(key => [key, { ...base[key], ...saved[key] }])) };
    }
  } catch { /* A blocked or corrupted local draft must not break the public site. */ }
  return base;
}
const content = readContent();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const two = n => String(n).padStart(2, "0");
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}
function safeURL(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, document.baseURI);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
    if (location.protocol === "file:" && url.protocol === "file:" && !value.includes(":")) return value;
  } catch { /* Invalid link in a local draft. */ }
  return "";
}
function linkTo(href, label, className) {
  const a = make("a", className, label);
  const url = safeURL(href);
  if (url) a.href = url;
  if (url && new URL(url, document.baseURI).origin !== location.origin) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  return a;
}
const symbols = {
  play: '<path d="M6 4v16l14-8z" fill="currentColor"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  box: '<path d="M3 4h18v5H3zM5 9v11h14V9m-9 4h4"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>', close: '<path d="m5 5 14 14M5 19 19 5"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  expand: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  bili: '<rect x="2" y="6" width="20" height="15" rx="4" stroke-width="2.3"/><path d="m7 2 4 4m6-4-4 4M8 12v3m8-3v3" stroke-width="2.4"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.57.1.79-.25.79-.55v-2.14c-3.21.69-3.89-1.36-3.89-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.03-.71.08-.69.08-.69 1.16.09 1.76 1.2 1.76 1.2 1.04 1.76 2.7 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.3-5.24-1.27-5.24-5.7 0-1.25.45-2.28 1.19-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.43-2.7 5.4-5.25 5.69.41.35.78 1.05.78 2.13v3.14c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .8"/>',
  moon: '<path d="M20.6 14.7A9 9 0 0 1 9.3 3.4a9 9 0 1 0 11.3 11.3Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.4 1.4M18.6 18.6 20 20M20 4l-1.4 1.4M5.4 18.6 4 20"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  link: '<path d="M10 7 13 4a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3m1 6 8-8"/>',
  eye: '<rect x="2" y="5" width="20" height="14" rx="3"/><path fill="currentColor" d="m10 9 5 3-5 3z"/>'
};
document.body.insertAdjacentHTML("afterbegin", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
  Object.entries(symbols).map(([key, shape]) => '<symbol viewBox="0 0 24 24" id="i-' + key + '">' + shape + '</symbol>').join("") + '</defs></svg>');
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("icon");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}
function iconButton(label, name, className = "icon-btn") {
  const button = make("button", className);
  button.setAttribute("aria-label", label);
  button.title = label;
  button.append(icon(name));
  return button;
}

const githubURL = safeURL(content.research.githubUrl) || "https://github.com/wregR";
const biliURL = safeURL(content.links.find(l => /space\.bilibili\.com/.test(l.url))?.url) || "https://space.bilibili.com/71156929";
const routes = [
  ["index", "首页"], ["videos", "视频作品"], ["archive", "红石档案馆"],
  ["research", "科研与开源"], ["index#profile", "关于我"]
];
function siteLayout() {
  const header = make("div", "shell header");
  const brand = linkTo("index.html", "", "brand");
  brand.innerHTML = '<img width="32" height="35" src="assets/mark.svg" alt="">wreg';
  const nav = make("nav", "nav");
  nav.setAttribute("aria-label", "主导航");
  nav.id = "nav";
  for (const [key, label] of routes) {
    const [name, anchor] = key.split("#");
    const a = linkTo((name === page && anchor ? "" : name + ".html") + (anchor ? "#" + anchor : ""), label);
    a.dataset.route = key;
    nav.append(a);
  }
  function setActive() {
    const active = page === "index" && location.hash === "#profile" ? "index#profile" : page;
    for (const a of nav.children) {
      if (a.dataset.route === active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
  }
  setActive();
  window.addEventListener("hashchange", setActive);
  const tools = make("div", "tools social");
  for (const [url, symbol, label] of [[biliURL, "bili", "B 站个人空间"], [githubURL, "github", "GitHub 主页"]]) {
    const a = linkTo(url, "", "icon-btn");
    a.setAttribute("aria-label", label);
    a.title = label;
    a.append(icon(symbol));
    tools.append(a);
  }
  const theme = iconButton("切换主题", "moon");
  function themeLabel() {
    const dark = document.documentElement.dataset.theme === "dark";
    theme.title = dark ? "切换到浅色模式" : "切换到深色模式";
    theme.setAttribute("aria-label", theme.title);
    theme.replaceChildren(icon(dark ? "sun" : "moon"));
    $('meta[name="theme-color"]').content = dark ? "#17181b" : "#f8f8f6";
  }
  themeLabel();
  theme.onclick = () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    themeLabel();
    try { localStorage.setItem("wreg-theme", root.dataset.theme); } catch {}
  };
  const menu = iconButton("主菜单", "menu", "icon-btn menu");
  menu.setAttribute("aria-controls", "nav");
  function toggleMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.replaceChildren(icon(open ? "close" : "menu"));
  }
  toggleMenu(false);
  menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
  nav.onclick = () => toggleMenu(false);
  document.addEventListener("click", e => {
    if (!e.composedPath().includes(header) && nav.classList.contains("open")) toggleMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && nav.classList.contains("open")) { toggleMenu(false); menu.focus(); }
  });
  tools.append(make("span", "divider"), theme, menu);
  header.append(brand, nav, tools);
  $("#siteHeader").replaceChildren(header);
  const footer = make("div", "shell footer");
  footer.append(make("span", "mono", "© " + new Date().getFullYear() + " wreg"));
  const links = make("div", "foot-links");
  for (const l of content.links) links.append(linkTo(l.url, l.label), icon("external"));
  footer.append(links, linkTo("#main", "回到顶部 ↑"));
  $("#siteFooter").append(footer);
  for (const a of document.querySelectorAll("[data-social]")) a.href = a.dataset.social === "bili" ? biliURL : githubURL;
}
siteLayout();

function initDialog(dialog) {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.addEventListener("click", e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
}

function loadVideoCover(image, video) {
  image.alt = "";
  image.loading = "lazy";
  image.referrerPolicy = "no-referrer";
  const url = video.cover;
  if (!/^https:\/\/i\d\.hdslb\.com\/bfs\/[\w./-]+$/i.test(url)) {
    image.hidden = true;
    return;
  }
  const local = window.WREG_COVERS[video.id] === url;
  const sources = [url + "@672w_378h_1c.webp", url];
  if (local) sources.unshift("assets/covers/" + video.id + ".webp");
  image.onerror = () => {
    if (sources.length) image.src = sources.shift();
    else image.hidden = true;
  };
  image.src = sources.shift();
}

function syncVideos(render) {
  const recent = document.documentElement.dataset.host === "pages" && location.protocol !== "file:"
    ? async cached => {
      const { recentVideos } = await import("./content/video-feed.mjs");
      return recentVideos(window.WREG_VIDEOS, cached);
    } : undefined;
  syncFeed("videos", window.WREG_VIDEOS, render, v =>
    /^BV[a-zA-Z0-9]{10}$/.test(v?.id) && typeof v.title === "string" && v.title.length > 0 &&
    Number.isSafeInteger(v.published) && (v.views === null || Number.isFinite(v.views)) &&
    (v.duration === null || Number.isFinite(v.duration)) && typeof v.cover === "string" &&
    (!v.cover || /^https:\/\/i\d\.hdslb\.com\/bfs\/[\w./-]+$/i.test(v.cover)), recent);
}

function syncFeed(name, bundled, render, valid, backup) {
  const key = "wreg-public-" + name + "-v2";
  const interval = name === "github" ? 300000 : staticHost ? 900000 : 3600000;
  const good = data => Array.isArray(data?.items) && data.items.every(valid) && Number.isFinite(Date.parse(data.updatedAt));
  let current = bundled;
  let resume = 0, pending = false, timer;
  if (staticHost && !backup) { render(current, "cached"); return; }

  // Share the last complete feed and any cooldown across pages and tabs.
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (good(saved?.feed) && Date.parse(saved.feed.updatedAt) >= Date.parse(current.updatedAt)) {
        current = saved.feed;
        resume = Math.max(resume, Number(saved.retryAt) || 0);
      }
    } catch {}
  }
  function persist() {
    try { localStorage.setItem(key, JSON.stringify({ feed: current, retryAt: resume })); } catch {}
  }
  function nextCheck() {
    const expires = current === bundled ? 0 : Date.parse(current.updatedAt) + interval;
    return Math.max(resume, expires);
  }
  function schedule() {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(refresh, Math.max(1000, nextCheck() - Date.now()));
  }
  async function requestFeed() {
    if (staticHost) return backup(current);
    try {
      const response = await fetch("/api/" + name, {
        cache: "no-cache", signal: AbortSignal.timeout(14000), headers: { Accept: "application/json" }
      });
      const retry = Number(response.headers.get("retry-after"));
      if (!response.ok) {
        const error = Error("Feed unavailable");
        if (retry) error.retryAt = Date.now() + retry * 1000;
        throw error;
      }
      const data = await response.json();
      if (!good(data)) throw Error("Invalid feed");
      return data;
    } catch (error) {
      if (error.retryAt || !backup) throw error;
      return backup();
    }
  }
  async function load() {
    restore();
    if (Date.now() < nextCheck()) {
      render(current, resume > Date.now() ? "offline" : "synced");
      return;
    }
    try {
      const data = await requestFeed();
      if (!good(data)) throw Error("Invalid feed");
      current = data;
      resume = 0;
      // A stale intermediary response shouldn't cause an immediate retry loop.
      if (Date.parse(current.updatedAt) + interval <= Date.now()) resume = Date.now() + interval;
      persist();
      render(current, resume ? "cached" : "synced");
    } catch (error) {
      resume = error.retryAt || Date.now() + (name === "videos" ? 300000 : 120000);
      persist();
      render(current, "offline");
    }
  }
  async function refresh() {
    if (pending || document.hidden) return;
    pending = true;
    try {
      if (navigator.locks) await navigator.locks.request(key, load);
      else await load();
    } finally {
      pending = false;
      schedule();
    }
  }
  restore();
  render(current, "cached");
  refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("online", refresh);
}
function syncLabel(el, feed, status) {
  if (!el) return;
  el.classList.toggle("fresh", status === "synced");
  const time = new Date(feed.updatedAt);
  el.title = "数据时间 " + time.toLocaleString("zh-CN");
  if (feed.source && status === "synced") {
    el.title = "最近检查 B 站公开投稿 " + time.toLocaleString("zh-CN") + "，订阅源可能有延迟";
    el.textContent = "投稿检查于 " + two(time.getHours()) + ":" + two(time.getMinutes());
    return;
  }
  el.textContent = status === "synced" ? "已同步 " + two(time.getHours()) + ":" + two(time.getMinutes()) :
    (status === "offline" ? "暂用快照 · " : "数据截至 ") + time.toLocaleDateString("zh-CN");
}
function displayDate(value) {
  const date = new Date(value);
  return date.getFullYear() + "." + two(date.getMonth() + 1) + "." + two(date.getDate());
}
