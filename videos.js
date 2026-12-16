(() => {
  const home = page === "index";
  const featured = content.minecraft.featured;
  let videos = [], selected = [], mode = home ? "recent" : "全部", limit = 12;
  const list = $("#videoList");
  const search = $("#videoSearch");
  const filters = $("#videoFilters");
  const more = $("#loadVideos");
  const order = $("#videoOrder");
  const tags = ["全部", "红石精选", "储电与物流", "红石机械", "动画与复原", "其他投稿"];
  function topic(v) {
    if (/动画|复原|红石音乐|光影秀/.test(v.title)) return tags[4];
    if (/储[电存]|物流|整流|分盒|分流|打包|合成|全物品|拆包|盒子|潜影盒|混凝土/.test(v.title)) return tags[2];
    if (/我的世界|红石|选层|熔炉|机关|minecraft|生电|炼药|树场|凋零|储物|打水机|隐藏|密码门|存档|地毯|活塞/i.test(v.title)) return tags[3];
    return tags[5];
  }
  function duration(s) {
    return (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + two(Math.floor(s / 60) % 60) + ":" + two(s % 60);
  }
  function card(v) {
    const item = make("article", "video-card");
    const watch = make("button", "watch");
    const name = featured.find(f => f.id === v.id)?.name || v.title;
    watch.title = v.title;
    watch.setAttribute("aria-label", "播放 " + duration(v.duration) + " " + name);
    const preview = make("div", "cover");
    const image = make("img");
    image.alt = "";
    image.width = 768;
    image.height = 432;
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    const local = v.cover && window.WREG_COVERS[v.id] === v.cover;
    const remote = /^https:\/\/i\d\.hdslb\.com\/bfs\//.test(v.cover);
    if (local) image.src = "assets/covers/" + v.id + ".webp";
    else if (remote) image.src = v.cover + "@672w_378h_1c.webp";
    else image.hidden = true;
    image.onerror = () => { image.hidden = true; };
    preview.append(icon("bili"), image, make("span", "duration mono", duration(v.duration)), icon("play"));
    const title = make("span", "video-title", name);
    watch.append(preview, title);
    watch.onclick = () => play(v);
    const meta = make("div", "v-meta");
    const views = v.views >= 10000 ? (v.views / 10000).toFixed(1) + " 万" : v.views.toLocaleString("zh-CN");
    const source = linkTo("https://www.bilibili.com/video/" + v.id + "/", "B 站", "original");
    source.append(icon("external"));
    source.setAttribute("aria-label", name + "，在 B 站打开");
    meta.append(icon("eye"), make("span", "", views + " 播放"), make("span", "", displayDate(v.published * 1000)), source);
    item.append(watch, meta);
    return item;
  }
  const picks = () => featured.map(f => videos.find(v => v.id === f.id)).filter(Boolean);
  function render() {
    if (home) {
      selected = (mode === "recent" ? videos : picks()).slice(0, 3);
      for (const b of $("#videoChoice").children) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    } else {
      const query = search.value.trim().toLowerCase();
      const chosen = mode === tags[1] ? picks() : videos.filter(v => mode === tags[0] || topic(v) === mode);
      selected = chosen.filter(v => [v.title, v.id, topic(v), featured.find(f => f.id === v.id)?.name,
        content.minecraft.milestones.find(m => m.id === v.id)?.title].join(" ").toLowerCase().includes(query));
      selected.sort((a, b) => order.value === "popular" ? b.views - a.views :
        order.value === "old" ? a.published - b.published : b.published - a.published);
      for (const b of filters.children) b.setAttribute("aria-pressed", String(b.textContent === mode));
      $("#videoCount").textContent = "共 " + selected.length + " 个视频";
      more.hidden = limit >= selected.length;
    }
    const shown = selected.slice(0, limit);
    list.replaceChildren(...shown.map(card));
    if (!shown.length) {
      const empty = make("div", "empty", "没有找到相关视频。");
      if (!home) {
        const clear = make("button", "more", "查看全部");
        clear.onclick = () => { search.value = ""; mode = tags[0]; reset(); };
        empty.append(clear);
      }
      list.append(empty);
    }
  }
  function reset() { limit = 12; render(); }
  if (home) {
    for (const b of $("#videoChoice").children) b.onclick = () => { mode = b.dataset.mode; render(); };
  } else {
    const params = new URLSearchParams(location.search);
    if (params.has("q")) search.value = params.get("q");
    if (tags.includes(params.get("category"))) mode = params.get("category");
    for (const label of tags) {
      const b = make("button", "", label);
      b.onclick = () => { mode = label; reset(); };
      filters.append(b);
    }
    search.oninput = order.onchange = reset;
    more.onclick = () => {
      const first = limit;
      limit += 12;
      render();
      list.children[first]?.querySelector(".watch").focus({ preventScroll: true });
    };
  }

  // One iframe per requested video. Removing it stops playback on close, even mid-load.
  const dlg = make("dialog", "video-dialog");
  dlg.setAttribute("aria-labelledby", "playing");
  const head = make("div", "dialog-head");
  const heading = make("strong");
  heading.id = "playing";
  head.append(heading, iconButton("关闭视频", "close", "icon-btn close"));
  const holder = make("div", "video-frame");
  const foot = make("div", "dialog-foot");
  const source = linkTo(biliURL, "去 B 站观看", "more");
  source.append(icon("external"));
  const copy = make("button", "more", "复制链接");
  const prev = iconButton("上一条", "left");
  const next = iconButton("下一条", "right");
  foot.append(source, copy, prev, next);
  dlg.append(head, holder, foot);
  document.body.append(dlg);
  initDialog(dlg);
  let current, copyTimer;
  function play(v, autoplay = true) {
    current = v;
    heading.textContent = v.title;
    source.href = "https://www.bilibili.com/video/" + v.id + "/";
    const iframe = make("iframe");
    iframe.title = v.title;
    iframe.allowFullscreen = true;
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.src = "https://player.bilibili.com/player.html?" + new URLSearchParams({
      bvid: v.id, autoplay: autoplay ? 1 : 0, danmaku: 0, poster: 1
    });
    holder.replaceChildren(iframe);
    copy.textContent = "复制链接";
    next.disabled = prev.disabled = selected.length < 2;
    if (!dlg.open) dlg.showModal();
    if (!home && location.protocol !== "file:") history.replaceState(null, "", "#watch/" + v.id);
  }
  function step(delta) {
    const i = selected.findIndex(v => v.id === current.id);
    play(selected[(Math.max(i, 0) + delta + selected.length) % selected.length]);
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  copy.onclick = async () => {
    const url = new URL("videos.html#watch/" + current.id, document.baseURI);
    try {
      await navigator.clipboard.writeText(location.protocol === "file:" ? source.href : url.href);
      copy.textContent = "已复制";
    } catch { copy.textContent = current.id; }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = "复制链接"; }, 2400);
  };
  dlg.addEventListener("close", () => {
    holder.replaceChildren();
    current = null;
    if (!home && location.protocol !== "file:" && location.hash.startsWith("#watch/")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  });
  function openShared() {
    if (home || !location.hash.startsWith("#watch/")) return;
    const video = videos.find(v => v.id === location.hash.slice(7));
    if (video && !dlg.open) play(video, false);
  }
  window.addEventListener("hashchange", openShared);
  syncFeed("videos", window.WREG_VIDEOS, (feed, status) => {
    const changed = JSON.stringify(videos) !== JSON.stringify(feed.items);
    videos = feed.items;
    if (changed) { render(); openShared(); }
    syncLabel($("#videoStatus"), feed, status);
  }, v => /^BV[a-zA-Z0-9]{10}$/.test(v?.id) && typeof v.title === "string" && Number.isFinite(v.views));
})();
