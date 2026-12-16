(() => {
  const { minecraft, identity, site, works } = content;
  document.title = site.title;
  $('meta[name="description"]').content = site.description;
  $("#introBio").textContent = identity.intro;
  if (identity.name !== "wreg") $(".wordmark").textContent = identity.name;
  $(".job").textContent = identity.headline;
  $("#bioTitle").textContent = minecraft.title;
  $("#bioSummary").textContent = identity.summary || minecraft.positioning;
  for (const p of minecraft.introduction) $("#profileIntroduction").append(make("p", "", p));
  for (const point of minecraft.milestones) {
    const li = make("li");
    const url = "videos.html#watch/" + encodeURIComponent(point.id);
    const a = linkTo(url, point.title);
    a.append(icon("arrow"));
    li.append(make("span", "mono", point.year), a);
    $("#milestones").append(li);
  }
  for (const s of minecraft.sections) {
    const row = make("details", "profile-section");
    const summary = make("summary");
    summary.append(make("span", "mono", s.number), make("span", "", s.title), icon("down"));
    row.append(summary);
    for (const b of s.blocks) {
      const article = make("article");
      article.append(make("h4", "", b.title));
      for (const p of b.paragraphs || []) article.append(make("p", "", p));
      if (b.bullets?.length) {
        const list = make("ul");
        for (const item of b.bullets) list.append(make("li", "", item));
        article.append(list);
      }
      if (b.videos?.length) {
        const links = make("div", "related-links");
        for (const clip of b.videos) {
          const a = linkTo("videos.html#watch/" + encodeURIComponent(clip.id), clip.label, "more");
          a.prepend(icon("play"));
          links.append(a);
        }
        article.append(links);
      }
      row.append(article);
    }
    $("#profileSections").append(row);
  }
  for (const tag of minecraft.tags) $("#profileTags").append(make("span", "tag", tag));

  const viewer = $(".viewer");
  if (!works.length) { viewer.hidden = true; return; }
  const dlg = $("#lightbox");
  const img = $("#machine");
  const auto = $("#autoWork");
  const original = w => safeURL(w.image);
  const preview = w => /^assets\/images\/works\/(rstl|v1201)-\d+\.png$/.test(w.image)
    ? w.image.replace("/works/", "/web/").replace(".png", ".webp") : original(w);
  let index = 0;
  let timer;
  let playing = !reducedMotion.matches;
  let visible = true;
  function show(i) {
    index = (i + works.length) % works.length;
    const work = works[index];
    const label = work.id.toUpperCase();
    const title = work.title || "Minecraft 红石机械 · " + label;
    const progress = two(index + 1) + " / " + two(works.length);
    if (img.src !== new URL(preview(work), document.baseURI).href) {
      img.src = preview(work);
      if (!reducedMotion.matches) img.animate([{ opacity: 0.4 }, { opacity: 1 }], 320);
    }
    img.onerror = () => { img.onerror = null; img.src = original(work); };
    img.alt = title;
    const caption = $("#workLabel");
    caption.textContent = label;
    if (work.video) {
      const a = linkTo("videos.html#watch/" + encodeURIComponent(work.video), work.title, "work-related");
      a.prepend(icon("play"));
      caption.append(a);
    }
    $("#workIndex").textContent = progress;
    if (dlg.open) {
      $("#fullImage").src = original(work);
      $("#fullImage").alt = title;
      $("#workName").textContent = title;
      $("#lightbox .mono").textContent = progress;
    }
  }
  function schedule() {
    clearInterval(timer);
    const label = playing ? "暂停轮播" : "自动轮播";
    auto.title = label;
    auto.setAttribute("aria-label", label);
    auto.replaceChildren(icon(playing ? "pause" : "play"));
    if (playing && visible && !document.hidden && works.length > 1) {
      timer = setInterval(() => {
        if (!document.querySelector("dialog[open]") && !$(".drawing").matches(":hover, :focus-within")) show(index + 1);
      }, 8000);
    }
  }
  function step(delta) { playing = false; schedule(); show(index + delta); }
  $("#previousWork").onclick = $("#lightbox .prev").onclick = () => step(-1);
  $("#nextWork").onclick = $("#lightbox .next").onclick = () => step(1);
  auto.onclick = () => { playing = !playing; schedule(); };
  reducedMotion.addEventListener("change", () => { if (reducedMotion.matches) { playing = false; schedule(); } });
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(viewer);
  $("#zoomWork").onclick = () => { dlg.showModal(); show(index); };
  initDialog(dlg);
  dlg.addEventListener("close", () => { $("#fullImage").removeAttribute("src"); schedule(); });
  for (const target of [viewer, dlg]) {
    target.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }
  let start;
  const drawing = $("#drawing");
  drawing.addEventListener("pointerdown", e => { start = e; });
  drawing.addEventListener("pointercancel", () => { start = null; });
  drawing.addEventListener("pointerup", e => {
    if (!start || Math.abs(e.clientX - start.clientX) < 45) return;
    step(e.clientX < start.clientX ? 1 : -1);
    start = null;
    const block = event => event.stopPropagation();
    drawing.addEventListener("click", block, { capture: true, once: true });
    setTimeout(() => drawing.removeEventListener("click", block, true), 450);
  });
  show(0);
  schedule();
})();
